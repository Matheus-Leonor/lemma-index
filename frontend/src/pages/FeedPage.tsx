import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import Sidebar from '../components/Sidebar'
import FeedCard from '../components/FeedCard'
import PinnedPanel from '../components/PinnedPanel'
import type { Card } from '../types'

const API = 'http://localhost:3001/api'
const PINNED_KEY = 'fabrica_pinned'
const PAGE_SIZE = 15

interface Props {
  onOpenCard: (card: Card) => void
  sidebarCollapsed: boolean
}

function interleaveSources(cards: Card[]): Card[] {
  const buckets: Record<string, Card[]> = {}
  for (const c of cards) {
    (buckets[c.source] ??= []).push(c)
  }
  const queues = Object.values(buckets)
  const result: Card[] = []
  let i = 0
  while (result.length < cards.length) {
    let added = false
    for (const q of queues) {
      if (i < q.length) { result.push(q[i]); added = true }
    }
    if (!added) break
    i++
  }
  return result
}

export default function FeedPage({ onOpenCard, sidebarCollapsed }: Props) {
  const [cards, setCards] = useState<Card[]>([])
  const [filter, setFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [collecting, setCollecting] = useState(false)
  const [progress, setProgress] = useState('')
  const [provider, setProvider] = useState('claude')
  const [providers, setProviders] = useState<string[]>([])
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [pinned, setPinned] = useState<Card[]>(() => {
    try { return JSON.parse(localStorage.getItem(PINNED_KEY) ?? '[]') } catch { return [] }
  })

  const fetchCards = useCallback(async () => {
    const params = filter !== 'all' ? `?source=${filter}` : ''
    const res = await fetch(`${API}/cards${params}`)
    const data: Card[] = await res.json()
    setCards(data)
    return data
  }, [filter])

  useEffect(() => { fetchCards() }, [fetchCards])

  useEffect(() => {
    fetch(`${API}/settings/provider`)
      .then(r => r.json())
      .then(d => { setProvider(d.provider); setProviders(d.available) })
  }, [])

  // Auto-collect ao carregar, como um feed (cooldown de 10 min)
  useEffect(() => {
    const COOLDOWN = 10 * 60 * 1000
    const last = Number(localStorage.getItem('last_collect') ?? 0)
    if (Date.now() - last > COOLDOWN) {
      localStorage.setItem('last_collect', String(Date.now()))
      fetch(`${API}/collect`, { method: 'POST' })
        .then(r => r.json())
        .then(data => {
          const total = Object.values(data.inserted as Record<string, number>).reduce((a, b) => a + b, 0)
          if (total > 0) {
            fetchCards()
            setProgress(`${total} novos — processando com IA...`)
            startPolling()
          }
        })
        .catch(() => {})
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Polling enquanto há cards pendentes de processamento
  function startPolling() {
    if (pollingRef.current) return
    pollingRef.current = setInterval(async () => {
      const data = await fetchCards()
      const pending = data.filter(c => !c.processed).length
      if (pending === 0) {
        clearInterval(pollingRef.current!)
        pollingRef.current = null
        setProgress('')
      } else {
        setProgress(`Processando ${data.filter(c => c.processed).length}/${data.length} cards...`)
      }
    }, 4000)
  }

  useEffect(() => () => { if (pollingRef.current) clearInterval(pollingRef.current) }, [])

  // lazy load
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) setVisibleCount(v => v + PAGE_SIZE)
    }, { threshold: 0.1 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  async function handleCollect() {
    setCollecting(true)
    setProgress('')
    try {
      const res = await fetch(`${API}/collect`, { method: 'POST' })
      const data = await res.json()
      const total = Object.values(data.inserted as Record<string, number>).reduce((a, b) => a + b, 0)
      await fetchCards()
      if (total > 0) {
        setProgress(`${total} novos cards coletados — processando com IA...`)
        startPolling()
      } else {
        setProgress('Tudo atualizado')
        setTimeout(() => setProgress(''), 3000)
      }
    } catch (e: any) {
      setProgress(`Erro: ${e.message}`)
    } finally {
      setCollecting(false)
    }
  }

  async function handleChangeProvider(p: string) {
    await fetch(`${API}/settings/provider`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: p }),
    })
    setProvider(p)
  }

  function togglePin(card: Card) {
    setPinned(prev => {
      const next = prev.find(c => c.id === card.id)
        ? prev.filter(c => c.id !== card.id)
        : [card, ...prev]
      localStorage.setItem(PINNED_KEY, JSON.stringify(next))
      return next
    })
  }

  const allTags = useMemo(() => {
    const freq: Record<string, number> = {}
    cards.forEach(c => c.tags?.forEach(t => { freq[t] = (freq[t] ?? 0) + 1 }))
    return Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([tag]) => tag)
  }, [cards])

  const orderedCards = useMemo(() => {
    let list = tagFilter ? cards.filter(c => c.tags?.includes(tagFilter)) : cards
    list = [...list].sort((a, b) => (a.processed === b.processed ? 0 : a.processed ? -1 : 1))
    if (filter === 'all' && !tagFilter) list = interleaveSources(list)
    return list
  }, [cards, filter, tagFilter])

  const pending = cards.filter(c => !c.processed).length
  const pinnedIds = new Set(pinned.map(c => c.id))
  const shownCards = orderedCards.slice(0, visibleCount)

  return (
    <div className="layout">
      <Sidebar
        cards={cards}
        filter={filter}
        onFilter={(f) => { setFilter(f); setTagFilter(null) }}
        onOpenCard={onOpenCard}
        onCollect={handleCollect}
        collecting={collecting}
        pending={pending}
        provider={provider}
        providers={providers}
        onChangeProvider={handleChangeProvider}
        collapsed={sidebarCollapsed}
      />

      <main className="feed-column">
        {progress && <div className="feed-progress">{progress}</div>}

        {allTags.length > 0 && (
          <div className="tag-bar">
            <button
              className={`tag-bar-item ${tagFilter === null ? 'active' : ''}`}
              onClick={() => setTagFilter(null)}
            >
              Todos
            </button>
            {allTags.map(tag => (
              <button
                key={tag}
                className={`tag-bar-item ${tagFilter === tag ? 'active' : ''}`}
                onClick={() => setTagFilter(prev => prev === tag ? null : tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {orderedCards.length === 0 ? (
          <div className="feed-empty">
            <span>Nenhum card ainda.</span>
            <span>Clique em Coletar para começar.</span>
          </div>
        ) : (
          <div className="feed-list">
            {shownCards.map(card => (
              <FeedCard
                key={card.id}
                card={card}
                onOpen={onOpenCard}
                onPin={togglePin}
                pinned={pinnedIds.has(card.id)}
              />
            ))}
            {visibleCount < orderedCards.length && (
              <div ref={sentinelRef} className="feed-sentinel" />
            )}
          </div>
        )}
      </main>

      {pinned.length > 0 && (
        <PinnedPanel
          pinned={pinned}
          onOpen={onOpenCard}
          onUnpin={togglePin}
        />
      )}
    </div>
  )
}

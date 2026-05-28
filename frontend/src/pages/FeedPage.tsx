import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import Sidebar from '../components/Sidebar'
import FeedCard from '../components/FeedCard'
import PinnedPanel from '../components/PinnedPanel'
import OverviewCard from '../components/OverviewCard'
import { CATEGORIES, cardToCategories } from '../categories'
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
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)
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
  const [overview, setOverview] = useState<{ text: string; generated_at: string } | null>(null)
  const [generatingOverview, setGeneratingOverview] = useState(false)

  const fetchOverview = useCallback(async () => {
    const res = await fetch(`${API}/overview`)
    const data = await res.json()
    setOverview(data)
  }, [])

  const fetchCards = useCallback(async () => {
    const params = filter !== 'all' ? `?source=${filter}` : ''
    const res = await fetch(`${API}/cards${params}`)
    const data: Card[] = await res.json()
    setCards(data)
    return data
  }, [filter])

  useEffect(() => { fetchCards() }, [fetchCards])
  useEffect(() => { fetchOverview() }, [fetchOverview])

  useEffect(() => {
    fetch(`${API}/settings/provider`)
      .then(r => r.json())
      .then(d => { setProvider(d.provider); setProviders(d.available) })
  }, [])

  useEffect(() => {
    const COOLDOWN = 10 * 60 * 1000
    const last = Number(localStorage.getItem('last_collect') ?? 0)
    if (Date.now() - last > COOLDOWN) {
      localStorage.setItem('last_collect', String(Date.now()))
      fetch(`${API}/collect`, { method: 'POST' })
        .then(r => r.json())
        .then(data => {
          const total = Object.values(data.inserted as Record<string, number>).reduce((a, b) => a + b, 0)
          if (total > 0) { fetchCards(); setProgress(`${total} novos — processando...`); startPolling() }
        })
        .catch(() => {})
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function startPolling() {
    if (pollingRef.current) return
    pollingRef.current = setInterval(async () => {
      const data = await fetchCards()
      const pending = data.filter(c => !c.processed).length
      if (pending === 0) {
        clearInterval(pollingRef.current!); pollingRef.current = null; setProgress('')
        fetchOverview()
      } else {
        setProgress(`Processando ${data.filter(c => c.processed).length}/${data.length}...`)
      }
    }, 4000)
  }

  useEffect(() => () => { if (pollingRef.current) clearInterval(pollingRef.current) }, [])

  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      entries => { if (entries[0].isIntersecting) setVisibleCount(v => v + PAGE_SIZE) },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  async function handleCollect() {
    setCollecting(true); setProgress('')
    try {
      const res = await fetch(`${API}/collect`, { method: 'POST' })
      const data = await res.json()
      const total = Object.values(data.inserted as Record<string, number>).reduce((a, b) => a + b, 0)
      await fetchCards()
      if (total > 0) { setProgress(`${total} novos — processando...`); startPolling() }
      else { setProgress('Tudo atualizado'); setTimeout(() => setProgress(''), 3000) }
    } catch (e: any) { setProgress(`Erro: ${e.message}`) }
    finally { setCollecting(false) }
  }

  async function handleChangeProvider(p: string) {
    await fetch(`${API}/settings/provider`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: p }),
    })
    setProvider(p)
  }

  async function handleGenerateOverview() {
    setGeneratingOverview(true)
    try {
      const res = await fetch(`${API}/overview/generate`, { method: 'POST' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setProgress(`Erro ao gerar panorama: ${err.error ?? res.status}`)
        setTimeout(() => setProgress(''), 5000)
        return
      }
      const data = await res.json()
      setOverview(data)
    } catch (e: any) {
      setProgress(`Erro ao gerar panorama: ${e.message}`)
      setTimeout(() => setProgress(''), 5000)
    } finally {
      setGeneratingOverview(false)
    }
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

  const activeCategories = useMemo(() => {
    const present = new Set<string>()
    cards.filter(c => c.processed).forEach(c => cardToCategories(c.tags).forEach(cat => present.add(cat)))
    return CATEGORIES.filter(c => present.has(c.id))
  }, [cards])

  const orderedCards = useMemo(() => {
    let list = categoryFilter
      ? cards.filter(c => cardToCategories(c.tags).includes(categoryFilter))
      : cards
    list = [...list].sort((a, b) => (a.processed === b.processed ? 0 : a.processed ? -1 : 1))
    if (filter === 'all' && !categoryFilter) list = interleaveSources(list)
    return list
  }, [cards, filter, categoryFilter])

  const pending = cards.filter(c => !c.processed).length
  const pinnedIds = new Set(pinned.map(c => c.id))

  return (
    <div className="layout">
      <Sidebar
        cards={cards} filter={filter}
        onFilter={(f) => { setFilter(f); setCategoryFilter(null) }}
        onOpenCard={onOpenCard} onCollect={handleCollect} collecting={collecting}
        pending={pending} provider={provider} providers={providers}
        onChangeProvider={handleChangeProvider} collapsed={sidebarCollapsed}
      />

      <main className="feed-column">
        {progress && <div className="feed-progress">{progress}</div>}

        {overview
          ? <OverviewCard text={overview.text} generatedAt={overview.generated_at} onRegenerate={handleGenerateOverview} regenerating={generatingOverview} />
          : cards.filter(c => c.processed).length > 0 && (
            <button className="overview-generate-btn" onClick={handleGenerateOverview} disabled={generatingOverview}>
              <span className="mi mi-sm">auto_awesome</span>
              {generatingOverview ? 'Gerando panorama...' : 'Gerar panorama do dia'}
            </button>
          )
        }

        {activeCategories.length > 0 && (
          <div className="tag-bar">
            <button className={`tag-bar-item ${categoryFilter === null ? 'active' : ''}`} onClick={() => setCategoryFilter(null)}>
              Todos
            </button>
            {activeCategories.map(cat => (
              <button
                key={cat.id}
                className={`tag-bar-item ${categoryFilter === cat.id ? 'active' : ''}`}
                onClick={() => setCategoryFilter(prev => prev === cat.id ? null : cat.id)}
              >
                {cat.label}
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
            {orderedCards.slice(0, visibleCount).map(card => (
              <FeedCard key={card.id} card={card} onOpen={onOpenCard} onPin={togglePin} pinned={pinnedIds.has(card.id)} />
            ))}
            {visibleCount < orderedCards.length && <div ref={sentinelRef} className="feed-sentinel" />}
          </div>
        )}
      </main>

      <PinnedPanel pinned={pinned} onOpen={onOpenCard} onUnpin={togglePin} />
    </div>
  )
}

import ReactMarkdown from 'react-markdown'
import type { Card } from '../types'

interface Props {
  card: Card
  onOpen: (card: Card) => void
  onPin: (card: Card) => void
  pinned: boolean
}

const SOURCE_LABEL: Record<string, { label: string; color: string }> = {
  hackernews: { label: 'Hacker News', color: 'var(--hn)' },
  github: { label: 'GitHub Trending', color: 'var(--github)' },
  akita: { label: 'AkitaOnRails', color: 'var(--akita)' },
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  return `${Math.floor(h / 24)}d`
}

export default function FeedCard({ card, onOpen, onPin, pinned }: Props) {
  const src = SOURCE_LABEL[card.source] ?? { label: card.source, color: 'var(--text-muted)' }
  const content = card.narration || card.summary || ''
  const tags = card.tags ?? []

  return (
    <article className="feed-card">
      <div className="feed-card-meta">
        <span className="feed-card-source" style={{ color: src.color }}>
          <span className="mi" style={{ fontSize: 8 }}>fiber_manual_record</span> {src.label}
        </span>
        <span className="feed-card-time">{timeAgo(card.collected_at)}</span>
      </div>

      <h3 className="feed-card-title" onClick={() => onOpen(card)}>
        {card.title}
      </h3>

      {content && (
        <div className="feed-card-narration md">
          <ReactMarkdown>{content.slice(0, 600)}</ReactMarkdown>
        </div>
      )}

      {card.spark && (
        <div className="feed-card-spark">
          <span className="mi mi-sm">insights</span>
          <span>{card.spark.slice(0, 200)}{card.spark.length > 200 ? '…' : ''}</span>
        </div>
      )}

      {!card.processed && (
        <div className="feed-card-pending">aguardando narração da IA...</div>
      )}

      <div className="feed-card-footer">
        {tags.length > 0 && (
          <div className="feed-card-tags">
            {tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
          </div>
        )}
        <div className="feed-card-actions">
          <a href={card.url} target="_blank" rel="noreferrer" className="card-action-btn">
            <span className="mi mi-sm">open_in_new</span> Abrir
          </a>
          <button className="card-action-btn" onClick={() => onOpen(card)}>
            <span className="mi mi-sm">chat</span> Discutir
          </button>
          <button className={`card-action-btn ${pinned ? 'pinned' : ''}`} onClick={() => onPin(card)}>
            <span className="mi mi-sm">{pinned ? 'push_pin' : 'push_pin'}</span>
            {pinned ? 'Fixado' : 'Fixar'}
          </button>
        </div>
      </div>
    </article>
  )
}

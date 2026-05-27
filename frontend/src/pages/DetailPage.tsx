import ReactMarkdown from 'react-markdown'
import type { Card } from '../types'

interface Props {
  card: Card
  onBack: () => void
}

const SOURCE_LABEL: Record<string, { label: string; color: string }> = {
  hackernews: { label: 'Hacker News', color: 'var(--hn)' },
  github: { label: 'GitHub Trending', color: 'var(--github)' },
  akita: { label: 'AkitaOnRails', color: 'var(--akita)' },
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m} min atrás`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h atrás`
  return `${Math.floor(h / 24)}d atrás`
}

export default function DetailPage({ card, onBack }: Props) {
  const src = SOURCE_LABEL[card.source] ?? { label: card.source, color: 'var(--text-muted)' }
  const content = card.narration || card.summary || card.raw

  return (
    <div className="detail-layout">
      <div className="detail-content">
        <div className="detail-topbar">
          <button className="detail-back" onClick={onBack}>
            <span className="mi mi-sm">arrow_back</span> Voltar
          </button>
          <a href={card.url} target="_blank" rel="noreferrer" className="detail-source-link">
            <span className="mi mi-sm">open_in_new</span> Abrir original
          </a>
        </div>

        <article className="detail-article">
          <div className="detail-meta">
            <span style={{ color: src.color }}>
              <span className="mi" style={{ fontSize: 8 }}>fiber_manual_record</span> {src.label}
            </span>
            <span className="detail-time">{timeAgo(card.collected_at)}</span>
          </div>

          <h1 className="detail-title">{card.title}</h1>

          {card.tags && card.tags.length > 0 && (
            <div className="detail-tags">
              {card.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
            </div>
          )}

          {!card.processed && (
            <div className="detail-pending">
              <span className="mi mi-sm">autorenew</span> Análise sendo gerada pela IA...
            </div>
          )}

          <div className="detail-body md">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>

          {card.spark && (
            <div className="detail-benchmark">
              <div className="detail-benchmark-header">
                <span className="mi mi-sm">insights</span>
                <span className="detail-benchmark-label">Benchmark</span>
              </div>
              <div className="detail-benchmark-text md">
                <ReactMarkdown>{card.spark}</ReactMarkdown>
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  )
}

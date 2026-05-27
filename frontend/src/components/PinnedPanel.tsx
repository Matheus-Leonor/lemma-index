import type { Card } from '../types'

interface Props {
  pinned: Card[]
  onOpen: (card: Card) => void
  onUnpin: (card: Card) => void
}

const SOURCE_COLOR: Record<string, string> = {
  hackernews: 'var(--hn)',
  github: 'var(--github)',
  akita: 'var(--akita)',
}

export default function PinnedPanel({ pinned, onOpen, onUnpin }: Props) {
  return (
    <aside className="pinned-panel">
      <div className="pinned-header">
        <span className="pinned-title">
          <span className="mi mi-sm">push_pin</span> Fixados
        </span>
        {pinned.length > 0 && <span className="pinned-count">{pinned.length}</span>}
      </div>

      {pinned.length === 0 ? (
        <div className="pinned-empty">
          <p>Nenhum item fixado.</p>
          <p>Clique em Fixar em qualquer card.</p>
        </div>
      ) : (
        <div className="pinned-list">
          {pinned.map(card => (
            <div key={card.id} className="pinned-card">
              <span className="mi" style={{ fontSize: 8, color: SOURCE_COLOR[card.source] ?? 'var(--text-muted)', marginTop: 4, flexShrink: 0 }}>
                fiber_manual_record
              </span>
              <div className="pinned-card-content">
                <button className="pinned-card-title" onClick={() => onOpen(card)}>
                  {card.title}
                </button>
              </div>
              <button className="pinned-card-remove" onClick={() => onUnpin(card)}>
                <span className="mi mi-sm">close</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </aside>
  )
}

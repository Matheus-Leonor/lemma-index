import type { Card } from '../types'

interface Props {
  cards: Card[]
  filter: string
  onFilter: (f: string) => void
  onOpenCard: (card: Card) => void
  onCollect: () => void
  collecting: boolean
  provider: string
  providers: string[]
  onChangeProvider: (p: string) => void
  pending: number
  collapsed: boolean
}

const SOURCES = [
  { id: 'all', label: 'Todos', icon: 'apps' },
  { id: 'hackernews', label: 'Hacker News', icon: 'fiber_manual_record', color: 'var(--hn)' },
  { id: 'github', label: 'GitHub Trending', icon: 'fiber_manual_record', color: 'var(--github)' },
  { id: 'akita', label: 'AkitaOnRails', icon: 'fiber_manual_record', color: 'var(--akita)' },
]

export default function Sidebar({ cards, filter, onFilter, onOpenCard, onCollect, collecting, provider, providers, onChangeProvider, pending, collapsed }: Props) {
  const countFor = (src: string) => src === 'all' ? cards.length : cards.filter(c => c.source === src).length
  const recent = cards.filter(c => c.processed).slice(0, 8)

  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
      <div className="sidebar-actions">
        <button className="sidebar-btn primary" onClick={onCollect} disabled={collecting} title={collecting ? 'Coletando...' : 'Coletar'}>
          <span className="mi mi-sm">{collecting ? 'sync' : 'refresh'}</span>
          <span className="sidebar-btn-label">{collecting ? 'Coletando...' : 'Coletar'}</span>
        </button>
        {pending > 0 && !collecting && (
          <div className="sidebar-processing-hint" title={`${pending} aguardando IA`}>
            <span className="mi mi-sm" style={{ color: 'var(--accent-fg)' }}>autorenew</span>
            <span className="sidebar-btn-label">{pending} na fila</span>
          </div>
        )}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">Fontes</div>
        {SOURCES.map(s => (
          <button
            key={s.id}
            className={`sidebar-item ${filter === s.id ? 'active' : ''}`}
            onClick={() => onFilter(s.id)}
            title={collapsed ? s.label : undefined}
          >
            <span className="mi mi-sm" style={{ color: s.color, fontSize: s.id === 'all' ? 14 : 10 }}>
              {s.icon}
            </span>
            <span className="sidebar-item-label">{s.label}</span>
            <span className="sidebar-badge">{countFor(s.id)}</span>
          </button>
        ))}
      </div>

      {recent.length > 0 && !collapsed && (
        <div className="sidebar-section">
          <div className="sidebar-section-label">Recentes</div>
          {recent.map(card => (
            <button key={card.id} className="sidebar-item sidebar-item-small" onClick={() => onOpenCard(card)}>
              <span className="sidebar-item-title">{card.title}</span>
            </button>
          ))}
        </div>
      )}

      <div className="sidebar-footer">
        <div className="sidebar-section-label">Modelo</div>
        <select className="sidebar-select" value={provider} onChange={e => onChangeProvider(e.target.value)}>
          {providers.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
    </aside>
  )
}

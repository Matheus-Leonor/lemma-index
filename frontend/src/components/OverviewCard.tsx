import { useState } from 'react'

interface Props {
  text: string
  generatedAt: string
  onRegenerate: () => void
  regenerating: boolean
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m}m atrás`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h atrás`
  return `${Math.floor(h / 24)}d atrás`
}

export default function OverviewCard({ text, generatedAt, onRegenerate, regenerating }: Props) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className={`overview-card ${collapsed ? 'collapsed' : ''}`}>
      <button className="overview-header" onClick={() => setCollapsed(c => !c)}>
        <div className="overview-header-left">
          <span className="mi mi-sm">auto_awesome</span>
          <span className="overview-title">Panorama do dia</span>
          <span className="overview-time">{timeAgo(generatedAt)}</span>
        </div>
        <span className="mi mi-sm overview-chevron">{collapsed ? 'expand_more' : 'expand_less'}</span>
      </button>
      {!collapsed && (
        <>
          <p className="overview-text">{text}</p>
          <div className="overview-footer">
            <button className="overview-regen-btn" onClick={e => { e.stopPropagation(); onRegenerate() }} disabled={regenerating}>
              <span className="mi mi-sm">refresh</span>
              {regenerating ? 'Gerando...' : 'Regenerar'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

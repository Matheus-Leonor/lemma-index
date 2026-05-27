interface Props {
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
}

export default function Header({ theme, onToggleTheme, sidebarCollapsed, onToggleSidebar }: Props) {
  return (
    <header className="app-header">
      <div className="app-header-left">
        <button className="header-icon-btn" onClick={onToggleSidebar} title={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}>
          <span className="mi">{sidebarCollapsed ? 'menu' : 'menu_open'}</span>
        </button>
        <span className="header-logo">
          <span className="mi mi-lg">bolt</span>
          <span className="header-title">Fábrica de Ideias</span>
        </span>
      </div>
      <div className="app-header-right">
        <button className="header-icon-btn" onClick={onToggleTheme} title="Alternar tema">
          <span className="mi">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
        </button>
      </div>
    </header>
  )
}

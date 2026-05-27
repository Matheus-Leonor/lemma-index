import { useState, useEffect } from 'react'
import Header from './components/Header'
import FeedPage from './pages/FeedPage'
import DetailPage from './pages/DetailPage'
import type { Card, View } from './types'
import './App.css'

export default function App() {
  const [view, setView] = useState<View>({ page: 'feed' })
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    (localStorage.getItem('theme') as 'dark' | 'light') ?? 'dark'
  )
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  function toggleTheme() {
    setTheme(t => t === 'dark' ? 'light' : 'dark')
  }

  return (
    <div className="app-root">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed(v => !v)}
      />
      <div className="app-body">
        {view.page === 'detail' ? (
          <DetailPage card={view.card} onBack={() => setView({ page: 'feed' })} />
        ) : (
          <FeedPage
            onOpenCard={(card: Card) => setView({ page: 'detail', card })}
            sidebarCollapsed={sidebarCollapsed}
          />
        )}
      </div>
    </div>
  )
}

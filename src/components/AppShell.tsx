import { useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  Compass,
  Leaf,
  Map,
  Menu,
  Moon,
  Navigation,
  Route,
  Sun,
  X,
} from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAppContext } from '../contexts/AppContext'
import { useTranslation } from '../hooks/useTranslation'

const navigation = [
  { to: '/', label: 'plan' as const, icon: Map, end: true },
  { to: '/routes', label: 'routes' as const, icon: Route, end: false },
  { to: '/analysis', label: 'analysis' as const, icon: Activity, end: false },
  { to: '/navigation', label: 'navigation' as const, icon: Navigation, end: false },
]

const pageLabels: Record<string, 'plan' | 'routes' | 'analysis' | 'navigation'> = {
  '/': 'plan',
  '/routes': 'routes',
  '/analysis': 'analysis',
  '/navigation': 'navigation',
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const { preferences, resolvedTheme, updatePreferences } = useAppContext()
  const t = useTranslation()
  const currentLabel = t(pageLabels[location.pathname] ?? 'plan')
  const isDark = resolvedTheme === 'dark'

  function toggleTheme() {
    updatePreferences({ theme: isDark ? 'light' : 'dark' })
  }

  return (
    <div
      className={`app-shell${preferences.highContrast ? ' high-contrast' : ''}${preferences.reducedMotion ? ' reduced-motion' : ''}`}
      data-theme={resolvedTheme}
    >
      {menuOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`sidebar${menuOpen ? ' sidebar-open' : ''}`}>
        <NavLink to="/" className="brand-lockup" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><Leaf size={21} strokeWidth={2.2} /></span>
          <span className="brand-copy">
            <strong>clearroute</strong>
            <small>ENVIRONMENTAL INTELLIGENCE</small>
          </span>
          <button
            type="button"
            className="mobile-close icon-button"
            aria-label="Close menu"
            onClick={(event) => {
              event.preventDefault()
              setMenuOpen(false)
            }}
          >
            <X size={20} />
          </button>
        </NavLink>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={19} strokeWidth={1.85} />
              <span>{t(label)}</span>
              {label === 'plan' && <span className="nav-shortcut">01</span>}
              {label === 'routes' && <span className="nav-shortcut">02</span>}
              {label === 'analysis' && <span className="nav-shortcut">03</span>}
              {label === 'navigation' && <span className="nav-shortcut">04</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-promo">
            <span className="promo-icon"><Compass size={17} /></span>
            <strong>Better routes, lighter impact.</strong>
            <p>Make every journey a little more conscious.</p>
            <span className="promo-leaves" aria-hidden="true"><Leaf size={60} /></span>
          </div>
          <div className="profile-row">
            <span className="profile-avatar">CR</span>
            <span className="profile-copy"><strong>Guest traveler</strong><small>Demo workspace</small></span>
            <ArrowUpRight size={15} className="profile-arrow" />
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu icon-button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
            <div className="breadcrumb">
              <span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{currentLabel}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <span className="demo-pill"><span />{t('demo')}</span>
            <button
              type="button"
              className="theme-toggle icon-button"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
              title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <span className="topbar-avatar" aria-label="Guest account">CR</span>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>ClearRoute AI <span className="footer-dot">·</span> Demo environment</span>
          <span>Environmental context for more mindful journeys</span>
        </footer>
      </div>
    </div>
  )
}

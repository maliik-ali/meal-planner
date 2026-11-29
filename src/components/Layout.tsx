import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { cx } from '../lib/format'

const TABS = [
  { to: '/', label: 'Today', match: (path: string) => path === '/' },
  { to: '/week', label: 'Week', match: (path: string) => path.startsWith('/week') },
  { to: '/recipes', label: 'Cook', match: (path: string) => path.startsWith('/recipes') },
  { to: '/summary', label: 'Score', match: (path: string) => path.startsWith('/summary') },
  { to: '/family', label: 'Family', match: (path: string) => path.startsWith('/family') },
]

export function Layout() {
  const location = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname, location.search])
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-cream">
      <main className="pb-[calc(5.4rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <nav
        aria-label="Primary"
        className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-line bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-5">
          {TABS.map((tab) => {
            const active = tab.match(location.pathname)
            return (
              <li key={tab.to}>
                <NavLink
                  to={tab.to}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold',
                    active ? 'text-leaf' : 'text-muted',
                  )}
                >
                  <TabIcon name={tab.label} />
                  {tab.label}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

function TabIcon({ name }: { name: string }) {
  const common = 'h-6 w-6'
  if (name === 'Today') {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
        <circle cx="12" cy="12" r="4" fill="currentColor" />
        <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    )
  }
  if (name === 'Week') {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
        <rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8 3.5V7M16 3.5V7M4 10h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }
  if (name === 'Cook') {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
        <path d="M6 11h12v2.5a6 6 0 0 1-12 0V11Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M9 11V8.5a3 3 0 0 1 6 0V11M8 7.5h.01M12 6.5h.01M16 7.5h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }
  if (name === 'Score') {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
        <path d="M5 19V10M10 19V5M15 19v-6M20 19V8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={common} aria-hidden="true">
      <circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="16" cy="10" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.8 19c.6-2.6 2.6-4 5.2-4s4.6 1.4 5.2 4M14 15.2c1.6-.3 3.2.3 4.2 1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

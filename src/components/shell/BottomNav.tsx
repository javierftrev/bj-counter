import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'

interface Tab {
  readonly to: string
  readonly label: string
  readonly icon: ReactNode
}

const ICON_PROPS = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const TABS: readonly Tab[] = [
  {
    to: '/practice',
    label: 'Entrenar',
    icon: (
      <svg {...ICON_PROPS} aria-hidden="true">
        <rect x="7.5" y="4" width="11" height="15" rx="2" transform="rotate(8 13 11.5)" />
        <rect x="4" y="5.5" width="11" height="15" rx="2" transform="rotate(-6 9.5 13)" />
        <path d="M9 12.2l1.2 2.1h-2.4l1.2-2.1z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    to: '/deviations',
    label: 'Índices',
    icon: (
      <svg {...ICON_PROPS} aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" />
      </svg>
    ),
  },
  {
    to: '/ramp',
    label: 'Betting',
    icon: (
      <svg {...ICON_PROPS} aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3.6" />
        <path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.6 6.6l2 2M15.4 15.4l2 2M17.4 6.6l-2 2M8.6 15.4l-2 2" />
      </svg>
    ),
  },
  {
    to: '/sessions',
    label: 'Sesiones',
    icon: (
      <svg {...ICON_PROPS} aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 7.5V12l3 2" />
      </svg>
    ),
  },
  {
    to: '/settings',
    label: 'Ajustes',
    icon: (
      <svg {...ICON_PROPS} aria-hidden="true">
        <path d="M5 8h14M5 16h14" />
        <circle cx="9.5" cy="8" r="2.2" fill="var(--bg-primary)" />
        <circle cx="14.5" cy="16" r="2.2" fill="var(--bg-primary)" />
      </svg>
    ),
  },
]

export function BottomNav() {
  return (
    <nav
      // Fondo SÓLIDO: el translúcido dejaba sangrar el contenido (chart) por
      // debajo del nav.
      className="fixed bottom-0 left-0 right-0 z-20 grid grid-cols-5 border-t border-border bg-bg pb-[env(safe-area-inset-bottom)]"
      aria-label="Navegación principal"
    >
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex min-h-[52px] flex-col items-center justify-center gap-0.5 py-1.5 transition-colors ${
              isActive ? 'text-accent' : 'text-muted'
            }`
          }
        >
          {tab.icon}
          <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

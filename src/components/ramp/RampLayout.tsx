import { NavLink, Outlet } from 'react-router-dom'

const TABS: ReadonlyArray<readonly [string, string, boolean]> = [
  ['/ramp', 'Setup', true],
  ['/ramp/spreads', 'Spreads', false],
  ['/ramp/trip', 'Trip', false],
  ['/ramp/variance', 'Varianza', false],
]

/**
 * Contenedor del Pro Betting: sub-navegación por pestañas con el estado en la
 * URL (deep-linkeable) y el contenido en el Outlet.
 */
export function RampLayout() {
  return (
    <section className="flex flex-col gap-3 px-3 pb-12" aria-label="Pro Betting">
      <header className="pt-3">
        <h1 className="text-xl font-bold">Pro Betting</h1>
      </header>

      <nav aria-label="Secciones de Pro Betting" className="flex gap-1 overflow-x-auto">
        {TABS.map(([to, label, end]) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-accent text-bg'
                  : 'border border-border bg-surface text-muted active:scale-95'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </section>
  )
}

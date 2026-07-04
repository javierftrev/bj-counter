export function TopBar() {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-bg/90 px-4 py-3 backdrop-blur">
      <div className="flex items-center gap-2">
        <svg width="18" height="18" viewBox="0 0 64 64" aria-hidden="true">
          <rect width="64" height="64" rx="14" fill="var(--accent)" opacity="0.15" />
          <g transform="translate(32 33) scale(0.20)">
            <path
              d="M0,-104 C-34,-52 -88,-20 -88,28 C-88,62 -62,86 -32,86 C-20,86 -9,82 0,74 C-4,104 -14,122 -30,134 L30,134 C14,122 4,104 0,74 C9,82 20,86 32,86 C62,86 88,62 88,28 C88,-20 34,-52 0,-104 Z"
              fill="var(--accent)"
            />
          </g>
        </svg>
        <span className="text-base font-bold tracking-tight">bj-counter</span>
      </div>
      <span className="rounded-lg bg-accent/10 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-accent">
        Training
      </span>
    </header>
  )
}

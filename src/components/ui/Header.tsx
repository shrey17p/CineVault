import { Moon, Sun } from 'lucide-react'

interface HeaderProps {
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  const isDark = theme === 'dark'

  return (
    <header className="site-header pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between px-4 pb-3.5 pt-[calc(0.875rem+env(safe-area-inset-top))] sm:px-8 sm:pb-5 sm:pt-[calc(1.25rem+env(safe-area-inset-top))]">
      <div className="pointer-events-auto flex flex-col">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-[15px] font-bold tracking-[0.12em] uppercase ${
              isDark ? 'text-white' : 'text-black'
            }`}
          >
            CINE
          </span>
          <span
            className={`text-[15px] font-light tracking-[0.12em] uppercase ${
              isDark ? 'text-white/80' : 'text-black'
            }`}
          >
            VAULT
          </span>
        </div>
        <span
          className={`-mt-0.5 text-[8px] font-normal tracking-[0.2em] uppercase ${
            isDark ? 'text-neutral-400' : 'text-neutral-400'
          }`}
        >
          Est. 2026
        </span>
      </div>

      <div className="header-nav pointer-events-auto flex items-center gap-5">
        <div className="hidden items-center gap-6 sm:flex">
          <div className="flex items-baseline gap-1.5 opacity-60 transition-opacity hover:opacity-100 cursor-default">
            <span className="text-[9px] text-neutral-400">01</span>
            <span
              className={`text-[11px] font-medium tracking-[0.08em] ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              BROWSE
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 opacity-60 transition-opacity hover:opacity-100 cursor-default">
            <span className="text-[9px] text-neutral-400">02</span>
            <span
              className={`text-[11px] font-medium tracking-[0.08em] ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              WATCH
            </span>
          </div>
          <div className={`h-3 w-px ${isDark ? 'bg-white/20' : 'bg-black/15'}`} />
          <span
            className={`text-[11px] tracking-[0.05em] ${
              isDark ? 'text-white/45' : 'text-black/40'
            }`}
          >
            &quot;CINEMA ARCHIVE&quot;
          </span>
        </div>

        <button
          onClick={onToggleTheme}
          className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-xl transition ${
            isDark
              ? 'border-white/15 bg-white/10 text-amber-300 hover:bg-white/20'
              : 'border-black/10 bg-white/70 text-neutral-800 hover:bg-white shadow-xs'
          }`}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  )
}

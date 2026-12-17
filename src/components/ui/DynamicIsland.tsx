import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Calendar,
  Film,
  Flame,
  Globe,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Tags,
  X,
} from 'lucide-react'
import type { MovieItem } from '../../types/movie'
import { OstVisualizer } from './OstVisualizer'

export type YearFilterMode = 'ALL' | '2020s' | '2010s' | '2000s' | '1990s' | 'Classic' | number
export type ReleaseFilterMode =
  | 'all'
  | 'latest'
  | 'upcoming'
  | 'with-trailer'
  | 'hollywood'
  | 'bollywood'

const islandTransition = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 30,
  mass: 1,
}

interface DynamicIslandProps {
  theme: 'light' | 'dark'
  totalCount: number
  filteredCount: number
  search: string
  onSearchChange: (val: string) => void
  onOnlineSearch: (query: string) => Promise<void>
  isOnlineSearching: boolean
  onLoadLatest: () => Promise<void>
  isLoadingLatest: boolean
  onlineStatus: string | null
  yearFilter: YearFilterMode
  onYearFilterChange: (y: YearFilterMode) => void
  availableYears: number[]
  genreFilter: string
  onGenreFilterChange: (g: string) => void
  availableGenres: string[]
  releaseFilter: ReleaseFilterMode
  onReleaseFilterChange: (mode: ReleaseFilterMode) => void
  isZoomedIn: boolean
  onZoomIn: () => void
  onZoomOut: () => void
  activeMovie: MovieItem | null
  onClearActive: () => void
  onOpenTrailer: (movie: MovieItem) => void
  playingMovie: MovieItem | null
  isOstPlaying: boolean
  isOstBuffering: boolean
  onPlayToggle: (movie: MovieItem) => void
}

type DrawerTab = 'none' | 'search' | 'years' | 'genres' | 'releases'

const RELEASE_OPTIONS: { id: ReleaseFilterMode; label: string }[] = [
  { id: 'all', label: 'All Releases' },
  { id: 'latest', label: 'Latest Releases' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'with-trailer', label: 'Trailers Available' },
  { id: 'hollywood', label: 'Hollywood' },
  { id: 'bollywood', label: 'Bollywood / India' },
]

export function DynamicIsland({
  theme,
  totalCount,
  filteredCount,
  search,
  onSearchChange,
  onOnlineSearch,
  isOnlineSearching,
  onLoadLatest,
  isLoadingLatest,
  onlineStatus,
  yearFilter,
  onYearFilterChange,
  availableYears,
  genreFilter,
  onGenreFilterChange,
  availableGenres,
  releaseFilter,
  onReleaseFilterChange,
  isZoomedIn,
  onZoomIn,
  onZoomOut,
  activeMovie,
  onClearActive,
  onOpenTrailer,
  playingMovie,
  isOstPlaying,
  isOstBuffering,
  onPlayToggle,
}: DynamicIslandProps) {
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('none')
  const isDark = theme === 'dark'

  const toggleTab = (tab: DrawerTab) => {
    setDrawerTab((prev) => (prev === tab ? 'none' : tab))
  }

  const hasActiveFilter =
    search.trim().length > 0 ||
    yearFilter !== 'ALL' ||
    genreFilter !== 'ALL' ||
    releaseFilter !== 'all'

  const clearAllFilters = () => {
    onSearchChange('')
    onYearFilterChange('ALL')
    onGenreFilterChange('ALL')
    onReleaseFilterChange('all')
  }

  const isActiveCurrent = Boolean(activeMovie && playingMovie?.id === activeMovie.id)
  const isActivePlaying = Boolean(isActiveCurrent && isOstPlaying)
  const isActiveBuffering = Boolean(isActiveCurrent && isOstBuffering)

  const decades: { id: YearFilterMode; label: string }[] = [
    { id: 'ALL', label: `All Years (${totalCount})` },
    { id: '2020s', label: '2020s' },
    { id: '2010s', label: '2010s' },
  ]

  const releaseLabel =
    RELEASE_OPTIONS.find((o) => o.id === releaseFilter)?.label || 'Releases'

  const chipInactive = isDark
    ? 'bg-white/10 text-neutral-300 hover:bg-white/18 hover:text-white'
    : 'bg-black/6 text-neutral-700 hover:bg-black/12'
  const chipActive = isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center px-2.5 sm:bottom-[calc(1.75rem+env(safe-area-inset-bottom))] sm:px-3">
      {/* Browse Drawers */}
      <AnimatePresence>
        {!activeMovie && drawerTab !== 'none' && (
          <motion.div
            key={drawerTab}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={islandTransition}
            className={`custom-scrollbar pointer-events-auto mb-3 max-h-[calc(100vh-7rem)] w-full max-w-2xl overflow-y-auto rounded-3xl border p-3.5 backdrop-blur-2xl sm:p-4 ${
              isDark
                ? 'border-white/15 bg-neutral-900/80 text-white shadow-[0_16px_48px_rgba(0,0,0,0.55)]'
                : 'border-white/50 bg-white/80 text-neutral-900 shadow-[0_12px_40px_rgba(0,0,0,0.14)]'
            }`}
          >
            {drawerTab === 'search' && (
              <div className="space-y-2.5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (search.trim()) void onOnlineSearch(search)
                  }}
                  className="flex min-w-0 items-center gap-2 sm:gap-2.5"
                >
                  <Search
                    className={`h-4 w-4 shrink-0 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}
                  />
                  <input
                    type="text"
                    autoFocus
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Filter or fetch ANY Hollywood/Bollywood film (e.g. Jawan, Dune, Stree 2)..."
                    className={`w-full min-w-0 bg-transparent text-sm outline-none ${
                      isDark
                        ? 'text-white placeholder-neutral-500'
                        : 'text-neutral-900 placeholder-neutral-400'
                    }`}
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      className={`rounded-full p-1 ${
                        isDark
                          ? 'text-neutral-400 hover:bg-white/10 hover:text-white'
                          : 'text-neutral-500 hover:bg-black/8 hover:text-black'
                      }`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!search.trim() || isOnlineSearching}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${
                      isDark
                        ? 'bg-white text-neutral-950 hover:bg-neutral-200'
                        : 'bg-neutral-950 text-white hover:bg-neutral-800'
                    }`}
                  >
                    {isOnlineSearching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Globe className="h-3.5 w-3.5" />
                    )}
                    <span>Fetch Online</span>
                  </button>
                </form>
                {onlineStatus && (
                  <p className={`text-[11px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                    {onlineStatus}
                  </p>
                )}
              </div>
            )}

            {drawerTab === 'years' && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-neutral-400' : 'text-neutral-500'
                    }`}
                  >
                    Filter by Release Year ({filteredCount}/{totalCount})
                  </span>
                  {yearFilter !== 'ALL' && (
                    <button
                      onClick={() => onYearFilterChange('ALL')}
                      className={`text-xs font-semibold hover:underline ${
                        isDark ? 'text-neutral-200' : 'text-neutral-800'
                      }`}
                    >
                      Show All
                    </button>
                  )}
                </div>
                <div className="custom-scrollbar flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
                  {decades.map((d) => (
                    <button
                      key={String(d.id)}
                      onClick={() =>
                        onYearFilterChange(yearFilter === d.id ? 'ALL' : d.id)
                      }
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        yearFilter === d.id ? chipActive : chipInactive
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                  {availableYears.map((yr) => (
                    <button
                      key={yr}
                      onClick={() => onYearFilterChange(yearFilter === yr ? 'ALL' : yr)}
                      className={`rounded-full px-2.5 py-1 font-mono-tech text-xs font-medium transition ${
                        yearFilter === yr ? chipActive : chipInactive
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {drawerTab === 'genres' && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-neutral-400' : 'text-neutral-500'
                    }`}
                  >
                    Filter by Genre ({filteredCount}/{totalCount})
                  </span>
                  {genreFilter !== 'ALL' && (
                    <button
                      onClick={() => onGenreFilterChange('ALL')}
                      className={`text-xs font-semibold hover:underline ${
                        isDark ? 'text-neutral-200' : 'text-neutral-800'
                      }`}
                    >
                      Show All
                    </button>
                  )}
                </div>
                <div className="custom-scrollbar flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
                  <button
                    onClick={() => onGenreFilterChange('ALL')}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      genreFilter === 'ALL' ? chipActive : chipInactive
                    }`}
                  >
                    All Genres
                  </button>
                  {availableGenres.map((g) => (
                    <button
                      key={g}
                      onClick={() => onGenreFilterChange(genreFilter === g ? 'ALL' : g)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        genreFilter === g ? chipActive : chipInactive
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {drawerTab === 'releases' && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span
                    className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-amber-400' : 'text-amber-700'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Latest, Upcoming &amp; Region Filter ({filteredCount}/{totalCount})
                  </span>
                  {releaseFilter !== 'all' && (
                    <button
                      onClick={() => onReleaseFilterChange('all')}
                      className={`text-xs font-semibold hover:underline ${
                        isDark ? 'text-neutral-300' : 'text-neutral-700'
                      }`}
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {RELEASE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() =>
                        onReleaseFilterChange(
                          releaseFilter === opt.id ? 'all' : opt.id
                        )
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        releaseFilter === opt.id ? chipActive : chipInactive
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Glassy Dynamic Island Pill */}
      <motion.div
        layout
        transition={islandTransition}
        style={{
          background: isDark
            ? 'linear-gradient(135deg, rgba(22, 22, 32, 0.78) 0%, rgba(12, 12, 18, 0.72) 50%, rgba(26, 22, 38, 0.78) 100%)'
            : 'linear-gradient(135deg, rgba(255, 240, 235, 0.55) 0%, rgba(255, 255, 255, 0.45) 50%, rgba(245, 235, 255, 0.55) 100%)',
          backdropFilter: 'blur(40px) saturate(200%)',
          WebkitBackdropFilter: 'blur(40px) saturate(200%)',
          borderRadius: '32px',
          border: isDark
            ? '1px solid rgba(255, 255, 255, 0.14)'
            : '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: isDark
            ? '0 12px 40px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.16)'
            : '0 8px 32px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.65)',
          padding: '6px',
          height: '56px',
        }}
        className="pointer-events-auto flex max-w-[calc(100vw-20px)] items-center overflow-hidden"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {activeMovie ? (
            <motion.div
              key="active-mode"
              initial={{ opacity: 0, scale: 0.92, filter: 'blur(4px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.92, filter: 'blur(4px)' }}
              transition={islandTransition}
              className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto [&>*]:shrink-0"
            >
              <button
                onClick={() => onOpenTrailer(activeMovie)}
                className={`flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition whitespace-nowrap sm:px-5 ${
                  isDark
                    ? 'bg-white text-neutral-950 hover:bg-neutral-200'
                    : 'bg-neutral-950 text-white hover:bg-neutral-800'
                }`}
              >
                <Film className="h-4 w-4 text-amber-500" />
                <span>Play Trailer</span>
              </button>

              <button
                onClick={() => onPlayToggle(activeMovie)}
                className={`flex h-11 items-center gap-2 rounded-full px-3 text-xs font-semibold shadow-sm transition whitespace-nowrap sm:px-4 ${
                  isDark
                    ? 'bg-white/12 text-white hover:bg-white/20'
                    : 'bg-white/80 text-neutral-900 hover:bg-white'
                }`}
              >
                {isActiveBuffering ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : isActivePlaying ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>
                  {isActiveBuffering
                    ? 'Loading OST...'
                    : isActivePlaying
                    ? 'Pause OST'
                    : 'Play OST'}
                </span>
                <OstVisualizer
                  isPlaying={isActivePlaying}
                  accentColor={activeMovie.accentColor}
                  bars={6}
                  height={14}
                />
              </button>

              <button
                onClick={onClearActive}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                  isDark
                    ? 'text-neutral-300 hover:bg-white/12 hover:text-white'
                    : 'text-neutral-700 hover:bg-black/8'
                }`}
                title="Back to grid"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="browse-mode"
              initial={{ opacity: 0, scale: 0.92, filter: 'blur(4px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.92, filter: 'blur(4px)' }}
              transition={islandTransition}
              className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto [&>*]:shrink-0 sm:gap-1"
            >
              <button
                onClick={isZoomedIn ? onZoomOut : onZoomIn}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                  isDark
                    ? 'text-white hover:bg-white/10'
                    : 'text-neutral-900 hover:bg-black/6'
                }`}
                aria-label={isZoomedIn ? 'Zoom Out' : 'Zoom In'}
                title={isZoomedIn ? 'Zoom Out' : 'Zoom In'}
              >
                {isZoomedIn ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </button>

              <div className={`mx-1 h-6 w-px ${isDark ? 'bg-white/15' : 'bg-black/10'}`} />

              <button
                onClick={() => {
                  setDrawerTab('none')
                  clearAllFilters()
                }}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  !hasActiveFilter && drawerTab === 'none'
                    ? isDark
                      ? 'bg-white/16 text-white shadow-sm'
                      : 'bg-white/75 text-neutral-950 shadow-sm'
                    : isDark
                    ? 'text-neutral-400 hover:text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                All ({filteredCount})
              </button>

              <button
                onClick={() => toggleTab('releases')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  drawerTab === 'releases' || releaseFilter !== 'all'
                    ? 'bg-amber-400 text-neutral-950 shadow-sm'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-neutral-700 hover:text-neutral-950'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>{releaseFilter === 'all' ? 'Releases' : releaseLabel}</span>
              </button>

              <button
                onClick={() => toggleTab('years')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  drawerTab === 'years' || yearFilter !== 'ALL'
                    ? isDark
                      ? 'bg-white/16 text-white shadow-sm'
                      : 'bg-white/75 text-neutral-950 shadow-sm'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>{yearFilter === 'ALL' ? 'Year' : String(yearFilter)}</span>
              </button>

              <button
                onClick={() => toggleTab('genres')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  drawerTab === 'genres' || genreFilter !== 'ALL'
                    ? isDark
                      ? 'bg-white/16 text-white shadow-sm'
                      : 'bg-white/75 text-neutral-950 shadow-sm'
                    : isDark
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Tags className="h-3.5 w-3.5" />
                <span>{genreFilter === 'ALL' ? 'Genre' : genreFilter}</span>
              </button>

              <button
                onClick={() => void onLoadLatest()}
                disabled={isLoadingLatest}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition disabled:opacity-50 whitespace-nowrap ${
                  isDark
                    ? 'bg-white/12 text-white hover:bg-white/20'
                    : 'bg-black/8 text-neutral-900 hover:bg-black/14'
                }`}
                title="Load next batch of latest & upcoming releases"
              >
                {isLoadingLatest ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">Load More</span>
              </button>

              <button
                onClick={() => toggleTab('search')}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                  drawerTab === 'search' || search
                    ? isDark
                      ? 'bg-white/16 text-white shadow-sm'
                      : 'bg-white/75 text-neutral-950 shadow-sm'
                    : isDark
                    ? 'text-neutral-300 hover:bg-white/10'
                    : 'text-neutral-700 hover:bg-black/6'
                }`}
                title="Search & fetch any movie online"
              >
                <Search className="h-4 w-4" />
              </button>

              {hasActiveFilter && (
                <button
                  onClick={clearAllFilters}
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    isDark
                      ? 'bg-white/15 text-white hover:bg-white/25'
                      : 'bg-black/10 text-neutral-800 hover:bg-black/20'
                  }`}
                  title="Clear filters"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {playingMovie && (
                <>
                  <div className={`mx-1 h-6 w-px ${isDark ? 'bg-white/15' : 'bg-black/10'}`} />
                  <button
                    onClick={() => onPlayToggle(playingMovie)}
                    className={`flex h-10 items-center gap-2 rounded-full px-3 text-xs font-medium ${
                      isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'
                    }`}
                    title={`${playingMovie.youtubeOstTitle || playingMovie.ost.title}`}
                  >
                    {isOstBuffering ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : isOstPlaying ? (
                      <Pause className="h-3 w-3" />
                    ) : (
                      <Play className="h-3 w-3" />
                    )}
                    <span className="hidden max-w-[100px] truncate sm:inline">
                      {playingMovie.youtubeOstTitle || playingMovie.ost.title}
                    </span>
                    <OstVisualizer
                      isPlaying={isOstPlaying}
                      accentColor={isDark ? '#d97706' : '#facc15'}
                      bars={5}
                      height={12}
                    />
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

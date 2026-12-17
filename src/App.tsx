import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import { AnimatePresence } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import * as THREE from 'three'
import type { MovieItem } from './types/movie'
import { CONFIG, DEFAULT_CONFIG } from './components/grid/gridConfig'
import { calculateGridDimensions, rigState } from './components/grid/gridState'
import { Rig } from './components/grid/Rig'
import { TopologyBackground } from './components/three/TopologyBackground'
import { GridCanvas } from './components/grid/GridCanvas'
import { MiniMap } from './components/ui/MiniMap'
import { Header } from './components/ui/Header'
import { DarkMeshBackground } from './components/ui/DarkMeshBackground'
import { DynamicIsland } from './components/ui/DynamicIsland'
import type { ReleaseFilterMode, YearFilterMode } from './components/ui/DynamicIsland'
import { FocusedMovieOverlay } from './components/ui/FocusedMovieOverlay'
import { TrailerModal } from './components/ui/TrailerModal'
import { ytOstPlayer } from './utils/ytOstPlayer'
import {
  fetchBollywoodMovies,
  fetchLatestMoviesFeed,
  fetchMovieFromOnlineDb,
  fetchMoviesByGenre,
} from './utils/onlineMovieDb'

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('cinevault-theme')
      if (saved === 'dark' || saved === 'light') return saved
    }
    return 'dark'
  })
  const isDark = theme === 'dark'

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      window.localStorage.setItem('cinevault-theme', next)
      document.documentElement.dataset.theme = next
      return next
    })
  }, [])

  const [movies, setMovies] = useState<MovieItem[]>([])
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [yearFilter, setYearFilter] = useState<YearFilterMode>('ALL')
  const [genreFilter, setGenreFilter] = useState<string>('ALL')
  const [releaseFilter, setReleaseFilter] = useState<ReleaseFilterMode>('all')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [trailerMovie, setTrailerMovie] = useState<MovieItem | null>(null)
  const [currentZoom, setCurrentZoom] = useState(rigState.zoom)

  const [isOnlineSearching, setIsOnlineSearching] = useState(false)
  const [isLoadingLatest, setIsLoadingLatest] = useState(false)
  const [onlineStatus, setOnlineStatus] = useState<string | null>(null)
  const nextPageRef = useRef(3)
  const lastAutoLoadDistRef = useRef(0)
  const isLoadingMoreRef = useRef(false)

  const [ostState, setOstState] = useState(() => ytOstPlayer.getState())

  useEffect(() => {
    let cancelled = false
    void fetchLatestMoviesFeed().then((items) => {
      if (cancelled) return
      setMovies(items)
      setIsInitialLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return ytOstPlayer.subscribe(() => {
      setOstState(ytOstPlayer.getState())
    })
  }, [])

  const handleLoadMore = useCallback(async (silent = false) => {
    if (isLoadingMoreRef.current) return
    isLoadingMoreRef.current = true
    setIsLoadingLatest(true)
    const pageToLoad = nextPageRef.current
    if (!silent) {
      setOnlineStatus(`Loading more releases (pages ${pageToLoad}–${pageToLoad + 1})...`)
    }
    const batch = await fetchLatestMoviesFeed(pageToLoad)
    nextPageRef.current = pageToLoad + 2
    isLoadingMoreRef.current = false
    setIsLoadingLatest(false)

    if (batch.length === 0) {
      if (!silent) setOnlineStatus('No additional releases found right now.')
      return
    }

    let addedCount = 0
    setMovies((prev) => {
      const existingTitles = new Set(prev.map((m) => m.title.toLowerCase()))
      const fresh = batch.filter((m) => !existingTitles.has(m.title.toLowerCase()))
      addedCount = fresh.length
      if (fresh.length === 0) return prev
      const combined = [...prev, ...fresh]
      if (combined.length <= 200) return combined

      const keepIds = new Set(
        [activeId, trailerMovie?.id, ytOstPlayer.getState().currentMovie?.id].filter(Boolean)
      )
      const excess = combined.length - 200
      const evicted = combined.slice(0, excess).filter((m) => keepIds.has(m.id))
      const tail = combined.slice(excess + evicted.length)
      return [...evicted, ...tail]
    })

    if (!silent) {
      setOnlineStatus(
        addedCount > 0
          ? `Loaded ${addedCount} more releases into the sphere!`
          : 'Skipped duplicates — click Load More again for the next batch.'
      )
    }
  }, [activeId, trailerMovie?.id])

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentZoom(rigState.zoom)
      if (!rigState.activeId && !isInitialLoading && !isLoadingMoreRef.current) {
        const dist = Math.hypot(rigState.current.x, rigState.current.y)
        if (dist - lastAutoLoadDistRef.current >= 24) {
          lastAutoLoadDistRef.current = dist
          void handleLoadMore(true)
        }
      }
    }, 50)
    return () => clearInterval(interval)
  }, [isInitialLoading, handleLoadMore])

  useEffect(() => {
    const updateResponsiveZoom = () => {
      const width = window.innerWidth
      let newZoomOut = DEFAULT_CONFIG.zoomOut
      if (width < 480) newZoomOut = 23
      else if (width < 768) newZoomOut = 18.5
      CONFIG.zoomOut = newZoomOut
      if (rigState.zoom > CONFIG.zoomIn + 2) {
        rigState.zoom = newZoomOut
        setCurrentZoom(newZoomOut)
      }
    }
    updateResponsiveZoom()
    window.addEventListener('resize', updateResponsiveZoom)
    return () => window.removeEventListener('resize', updateResponsiveZoom)
  }, [])

  const isZoomedIn = currentZoom <= CONFIG.zoomIn + 0.5

  const availableYears = useMemo(() => {
    const set = new Set<number>()
    movies.forEach((m) => set.add(m.year))
    return Array.from(set).sort((a, b) => b - a)
  }, [movies])

  const availableGenres = useMemo(() => {
    const set = new Set<string>()
    movies.forEach((m) => m.genres.forEach((g) => set.add(g)))
    return Array.from(set).sort()
  }, [movies])

  const matchedMovies = useMemo(() => {
    const q = search.trim().toLowerCase()
    return movies.filter((m) => {
      if (yearFilter === '2020s' && m.year < 2020) return false
      if (yearFilter === '2010s' && (m.year < 2010 || m.year >= 2020)) return false
      if (yearFilter === '2000s' && (m.year < 2000 || m.year >= 2010)) return false
      if (yearFilter === '1990s' && (m.year < 1990 || m.year >= 2000)) return false
      if (yearFilter === 'Classic' && m.year >= 1990) return false
      if (typeof yearFilter === 'number' && m.year !== yearFilter) return false

      if (genreFilter !== 'ALL' && !m.genres.includes(genreFilter)) return false

      if (releaseFilter === 'latest' && m.releaseStatus !== 'latest') return false
      if (releaseFilter === 'upcoming' && m.releaseStatus !== 'upcoming') return false
      if (releaseFilter === 'with-trailer' && (!m.youtubeTrailerIds || m.youtubeTrailerIds.length === 0)) {
        return false
      }
      if (releaseFilter === 'hollywood' && m.region !== 'hollywood') return false
      if (releaseFilter === 'bollywood' && m.region !== 'bollywood') return false

      if (q) {
        const hay = `${m.title} ${m.director} ${m.cast.join(' ')} ${m.genres.join(' ')} ${m.year}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [movies, search, yearFilter, genreFilter, releaseFilter])

  useEffect(() => {
    if (genreFilter === 'ALL') return
    const currentMatches = movies.filter((m) => m.genres.includes(genreFilter)).length
    if (currentMatches >= 55) return

    let cancelled = false
    void fetchMoviesByGenre(genreFilter, 75).then((fetched) => {
      if (cancelled || fetched.length === 0) return
      setMovies((prev) => {
        const existingTitles = new Set(prev.map((m) => m.title.toLowerCase()))
        const fresh = fetched.filter((m) => !existingTitles.has(m.title.toLowerCase()))
        if (fresh.length === 0) return prev
        const combined = [...prev, ...fresh]
        if (combined.length <= 200) return combined

        // Keep at least the selected genre movies + active items within the 200 cap
        const prioritized = combined.filter(
          (m) => m.genres.includes(genreFilter) || m.id === activeId || m.id === trailerMovie?.id
        )
        const others = combined.filter(
          (m) => !m.genres.includes(genreFilter) && m.id !== activeId && m.id !== trailerMovie?.id
        )
        const keepOthersCount = Math.max(0, 200 - prioritized.length)
        return [...others.slice(others.length - keepOthersCount), ...prioritized].slice(-200)
      })
    })

    return () => {
      cancelled = true
    }
  }, [genreFilter, movies, activeId, trailerMovie?.id])

  useEffect(() => {
    if (releaseFilter !== 'bollywood') return
    const currentBollywood = movies.filter((m) => m.region === 'bollywood').length
    if (currentBollywood >= 50) return

    let cancelled = false
    void fetchBollywoodMovies(65).then((fetched) => {
      if (cancelled || fetched.length === 0) return
      setMovies((prev) => {
        const existingTitles = new Set(prev.map((m) => m.title.toLowerCase()))
        const fresh = fetched.filter((m) => !existingTitles.has(m.title.toLowerCase()))
        if (fresh.length === 0) return prev
        const combined = [...prev, ...fresh]
        if (combined.length <= 200) return combined

        const prioritized = combined.filter(
          (m) => m.region === 'bollywood' || m.id === activeId || m.id === trailerMovie?.id
        )
        const others = combined.filter(
          (m) => m.region !== 'bollywood' && m.id !== activeId && m.id !== trailerMovie?.id
        )
        const keepOthersCount = Math.max(0, 200 - prioritized.length)
        return [...others.slice(others.length - keepOthersCount), ...prioritized].slice(-200)
      })
    })

    return () => {
      cancelled = true
    }
  }, [releaseFilter, movies, activeId, trailerMovie?.id])

  const matchedIds = useMemo(
    () => new Set(matchedMovies.map((m) => m.id)),
    [matchedMovies]
  )

  const activeDims = useMemo(
    () => calculateGridDimensions(matchedMovies.length),
    [matchedMovies.length]
  )

  const activeMovie = useMemo(
    () => (activeId ? movies.find((m) => m.id === activeId) ?? null : null),
    [activeId, movies]
  )

  useEffect(() => {
    if (!activeMovie || (activeMovie.youtubeOstIds && activeMovie.youtubeOstIds.length > 0)) {
      return
    }
    let cancelled = false
    void ytOstPlayer.resolveOst(activeMovie).then((resolved) => {
      if (cancelled || resolved.ids.length === 0) return
      setMovies((prev) =>
        prev.map((m) =>
          m.id === activeMovie.id
            ? { ...m, youtubeOstIds: resolved.ids, youtubeOstTitle: resolved.title }
            : m
        )
      )
    })
    return () => {
      cancelled = true
    }
  }, [activeMovie])

  const activeIndex = useMemo(
    () => (activeId ? matchedMovies.findIndex((m) => m.id === activeId) : -1),
    [activeId, matchedMovies]
  )

  const handleOnlineSearch = async (query: string) => {
    setIsOnlineSearching(true)
    setOnlineStatus(`Searching Wikipedia, KinoCheck & YouTube for "${query}"...`)
    const fetched = await fetchMovieFromOnlineDb(query)
    setIsOnlineSearching(false)

    if (!fetched) {
      setOnlineStatus(`Could not find "${query}" in online movie database.`)
      return
    }

    setMovies((prev) => {
      const exists = prev.find(
        (m) => m.id === fetched.id || m.title.toLowerCase() === fetched.title.toLowerCase()
      )
      if (exists) return prev
      return [fetched, ...prev]
    })
    setSearch(fetched.title)
    setYearFilter('ALL')
    setGenreFilter('ALL')
    setReleaseFilter('all')
    rigState.activeId = null
    rigState.target.set(0, 0, 0)
    setActiveId(null)
    setOnlineStatus(
      `Loaded "${fetched.title}" (${fetched.year}) with poster, trailer & YouTube OST!`
    )
  }

  const handleOpenTrailer = (movie: MovieItem) => {
    ytOstPlayer.pause()
    setTrailerMovie(movie)
  }

  const handleStepMovie = useCallback(
    (delta: -1 | 1) => {
      if (matchedMovies.length <= 1 || activeIndex < 0) return
      const nextIdx = (activeIndex + delta + matchedMovies.length) % matchedMovies.length
      const nextMovie = matchedMovies[nextIdx]
      if (!nextMovie) return

      const spacing = CONFIG.itemSize + CONFIG.gap
      const cols = Math.min(CONFIG.gridCols, Math.max(1, matchedMovies.length))
      const col = nextIdx % cols
      const row = Math.floor(nextIdx / cols)
      const baseX = col * spacing - activeDims.width / 2 + spacing / 2
      const baseY = -(row * spacing) + activeDims.height / 2 - spacing / 2

      const canWrap = activeDims.width > 22 && activeDims.height > 14
      const wrapCoord = (val: number, span: number) => {
        const half = span / 2
        return ((((val + half) % span) + span) % span) - half
      }
      const rawX = baseX + rigState.current.x
      const rawY = baseY + rigState.current.y
      const currentX = canWrap ? wrapCoord(rawX, activeDims.width) : rawX
      const currentY = canWrap ? wrapCoord(rawY, activeDims.height) : rawY

      const isDesktop = window.innerWidth >= 768
      const leftOffset = isDesktop ? 2.0 : 0
      // +Y is up in the scene: keep the focused cover in the upper area on phones
      // so it isn't hidden behind the details sheet.
      const topOffset = isDesktop ? 0 : 1.8
      rigState.target.set(
        rigState.current.x - currentX - leftOffset,
        rigState.current.y - currentY + topOffset,
        0
      )
      rigState.activeId = nextMovie.id
      rigState.zoom = CONFIG.zoomIn
      setActiveId(nextMovie.id)
    },
    [matchedMovies, activeIndex, activeDims]
  )

  return (
    <div
      className={`relative h-full w-full overflow-hidden transition-colors duration-300 ${
        isDark ? 'bg-[#07070c]' : 'bg-[#f0f0f0]'
      }`}
    >
      {isDark && <DarkMeshBackground />}

      <Header theme={theme} onToggleTheme={toggleTheme} />

      {isInitialLoading && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <Loader2
            className={`h-7 w-7 animate-spin ${isDark ? 'text-white' : 'text-neutral-800'}`}
          />
          <p
            className={`font-display text-lg font-semibold ${
              isDark ? 'text-white' : 'text-neutral-800'
            }`}
          >
            Loading Latest &amp; Upcoming Releases...
          </p>
          <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
            Fetching Hollywood &amp; Bollywood titles + trailers from KinoCheck &amp; Apple TV
          </p>
        </div>
      )}

      {!isInitialLoading && matchedMovies.length === 0 && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center p-6 text-center">
          <p
            className={`font-display text-xl font-semibold ${
              isDark ? 'text-white' : 'text-neutral-800'
            }`}
          >
            No movies match your filters
          </p>
          <p className={`mt-1 text-sm ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
            Click &quot;Fetch Online&quot; in search to pull any film live from Wikipedia + KinoCheck + YouTube!
          </p>
        </div>
      )}

      {/* Main 3D Grid Canvas */}
      <Canvas
        camera={{ position: [0, 0, DEFAULT_CONFIG.zoomOut], fov: 45 }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: THREE.NoToneMapping,
        }}
        onPointerMissed={() => {
          if (rigState.activeId !== null) {
            rigState.activeId = null
            setActiveId(null)
          }
        }}
      >
        <ambientLight intensity={isDark ? 0.95 : 0.85} />
        <directionalLight position={[8, 12, 14]} intensity={1.7} color="#ffffff" />
        <directionalLight position={[-10, -6, 10]} intensity={0.6} color="#dbeafe" />
        <Environment preset="city" />

        <Rig
          gridW={activeDims.width}
          gridH={activeDims.height}
          onSelectChange={setActiveId}
        />

        {!isDark && (
          <TopologyBackground
            isZoomedIn={isZoomedIn}
            color={CONFIG.bgColor}
            opacity={CONFIG.bgOpacity}
            speed={CONFIG.bgSpeed}
            scale={CONFIG.bgScale}
            lineThickness={CONFIG.bgLineThickness}
          />
        )}

        <fog
          attach="fog"
          args={[isDark ? '#07070c' : '#f0f0f0', CONFIG.fogNear, CONFIG.fogFar]}
        />

        <Suspense fallback={null}>
          <GridCanvas
            allMovies={movies}
            matchedIds={matchedIds}
            onSelectChange={setActiveId}
          />
        </Suspense>
      </Canvas>

      {/* Direct Left-Zoomed 3D Case + Radial Blurred Backdrop + Frameless Right Details */}
      <AnimatePresence>
        {activeMovie && (
          <FocusedMovieOverlay
            movie={activeMovie}
            theme={theme}
            onPrev={matchedMovies.length > 1 ? () => handleStepMovie(-1) : undefined}
            onNext={matchedMovies.length > 1 ? () => handleStepMovie(1) : undefined}
            onClose={() => {
              rigState.activeId = null
              rigState.zoom = CONFIG.zoomOut
              setActiveId(null)
              setCurrentZoom(CONFIG.zoomOut)
            }}
            onOpenTrailer={handleOpenTrailer}
            isCurrentOst={ostState.currentMovie?.id === activeMovie.id}
            isOstPlaying={ostState.isPlaying}
            isOstBuffering={ostState.isBuffering}
            ostMode={ostState.mode}
            currentTime={ostState.currentTime}
            duration={ostState.duration}
            volume={ostState.volume}
            onPlayToggle={(m) => ytOstPlayer.toggle(m)}
            onSeekTo={(sec) => ytOstPlayer.seekTo(sec)}
            onVolumeChange={(v) => ytOstPlayer.setVolume(v)}
          />
        )}
      </AnimatePresence>

      {/* Blurred Background Trailer Modal */}
      <AnimatePresence>
        {trailerMovie && (
          <TrailerModal
            movie={trailerMovie}
            onClose={() => setTrailerMovie(null)}
          />
        )}
      </AnimatePresence>

      {!activeMovie && !trailerMovie && (
        <MiniMap
          gridDims={activeDims}
          totalItems={matchedMovies.length}
          activeIndex={activeIndex}
          isZoomedIn={isZoomedIn}
        />
      )}

      <DynamicIsland
        theme={theme}
        totalCount={movies.length}
        filteredCount={matchedMovies.length}
        search={search}
        onSearchChange={(v) => {
          setSearch(v)
          setOnlineStatus(null)
          rigState.activeId = null
          rigState.target.set(0, 0, 0)
          setActiveId(null)
        }}
        onOnlineSearch={handleOnlineSearch}
        isOnlineSearching={isOnlineSearching}
        onLoadLatest={() => handleLoadMore(false)}
        isLoadingLatest={isLoadingLatest}
        onlineStatus={onlineStatus}
        yearFilter={yearFilter}
        onYearFilterChange={(y) => {
          setYearFilter(y)
          rigState.activeId = null
          rigState.target.set(0, 0, 0)
          setActiveId(null)
        }}
        availableYears={availableYears}
        genreFilter={genreFilter}
        onGenreFilterChange={(g) => {
          setGenreFilter(g)
          rigState.activeId = null
          rigState.target.set(0, 0, 0)
          setActiveId(null)
        }}
        availableGenres={availableGenres}
        releaseFilter={releaseFilter}
        onReleaseFilterChange={(m) => {
          setReleaseFilter(m)
          rigState.activeId = null
          rigState.target.set(0, 0, 0)
          setActiveId(null)
        }}
        isZoomedIn={isZoomedIn}
        onZoomIn={() => {
          rigState.zoom = CONFIG.zoomIn
          setCurrentZoom(CONFIG.zoomIn)
        }}
        onZoomOut={() => {
          rigState.zoom = CONFIG.zoomOut
          rigState.activeId = null
          setActiveId(null)
          setCurrentZoom(CONFIG.zoomOut)
        }}
        activeMovie={activeMovie}
        onClearActive={() => {
          rigState.activeId = null
          rigState.zoom = CONFIG.zoomOut
          setActiveId(null)
          setCurrentZoom(CONFIG.zoomOut)
        }}
        onOpenTrailer={handleOpenTrailer}
        playingMovie={ostState.currentMovie}
        isOstPlaying={ostState.isPlaying}
        isOstBuffering={ostState.isBuffering}
        onPlayToggle={(m) => ytOstPlayer.toggle(m)}
      />
    </div>
  )
}

export default App

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ExternalLink, Film, Loader2, RefreshCw, X } from 'lucide-react'
import type { MovieItem } from '../../types/movie'
import { useVideoAmbientScenes } from '../../utils/posterPalette'

interface TrailerModalProps {
  movie: MovieItem
  onClose: () => void
}

export function TrailerModal({ movie, onClose }: TrailerModalProps) {
  const [fetchedResult, setFetchedResult] = useState<{ movieId: string; ids: string[] } | null>(null)
  const [candidateSelection, setCandidateSelection] = useState<{ movieId: string; idx: number }>({
    movieId: movie.id,
    idx: 0,
  })
  const [sceneIdx, setSceneIdx] = useState(0)
  const [isVideoPlaying, setIsVideoPlaying] = useState(true)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const hasPresetIds = Boolean(movie.youtubeTrailerIds?.length)
  const trailerIds = hasPresetIds
    ? movie.youtubeTrailerIds!
    : fetchedResult?.movieId === movie.id
    ? fetchedResult.ids
    : []
  const loading = !hasPresetIds && fetchedResult?.movieId !== movie.id
  const candidateIdx = candidateSelection.movieId === movie.id ? candidateSelection.idx : 0
  const activeId = trailerIds[candidateIdx]

  const scenes = useVideoAmbientScenes(movie, activeId)
  const currentScene = scenes[sceneIdx % scenes.length] || scenes[0]

  useEffect(() => {
    if (movie.youtubeTrailerIds?.length) return

    let cancelled = false
    fetch(`/api/yt-movie?q=${encodeURIComponent(`${movie.title} ${movie.year}`)}&type=trailer`)
      .then((r) => (r.ok ? r.json() : { ids: [] }))
      .then((data) => {
        if (!cancelled) {
          setFetchedResult({
            movieId: movie.id,
            ids: Array.isArray(data.ids) ? data.ids : [],
          })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedResult({ movieId: movie.id, ids: [] })
        }
      })

    return () => {
      cancelled = true
    }
  }, [movie])

  useEffect(() => {
    if (!activeId) return

    const onMessage = (event: MessageEvent) => {
      if (typeof event.data !== 'string' || !event.origin.includes('youtube.com')) return
      try {
        const payload = JSON.parse(event.data) as {
          event?: string
          info?: { playerState?: number; currentTime?: number; duration?: number }
        }
        const info = payload.info
        if (!info) return

        if (typeof info.playerState === 'number') {
          setIsVideoPlaying(info.playerState === 1 || info.playerState === 3)
        }
        if (
          typeof info.currentTime === 'number' &&
          typeof info.duration === 'number' &&
          info.duration > 0 &&
          scenes.length > 1
        ) {
          const progress = Math.max(0, Math.min(0.999, info.currentTime / info.duration))
          const mappedIdx = Math.floor(progress * scenes.length)
          setSceneIdx(mappedIdx)
        }
      } catch {
        // ignore non-JSON YouTube messages
      }
    }

    window.addEventListener('message', onMessage)
    const fallbackInterval = window.setInterval(() => {
      if (isVideoPlaying && scenes.length > 1) {
        setSceneIdx((prev) => (prev + 1) % scenes.length)
      }
    }, 3800)

    return () => {
      window.removeEventListener('message', onMessage)
      clearInterval(fallbackInterval)
    }
  }, [activeId, isVideoPlaying, scenes.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${movie.title} ${movie.year} official trailer`
  )}`

  const { primary, secondary, ambient } = currentScene.palette

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-black/78 p-3 sm:p-8 backdrop-blur-3xl"
    >
      {/* Reactive Video-Color Ambient Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence mode="sync">
          {currentScene.imageUrl && (
            <motion.img
              key={currentScene.imageUrl}
              src={currentScene.imageUrl}
              alt=""
              aria-hidden="true"
              initial={{ opacity: 0, scale: 1.22 }}
              animate={{
                opacity: isVideoPlaying ? 0.44 : 0.26,
                scale: isVideoPlaying ? [1.26, 1.34, 1.26] : 1.24,
              }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 1.4, ease: 'easeInOut' },
                scale: { duration: 8, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
              }}
              className="absolute inset-0 h-full w-full object-cover blur-[100px] saturate-[2.4]"
            />
          )}
        </AnimatePresence>

        {/* Scene-reactive color orbs that morph as video colors change */}
        <motion.div
          animate={{
            backgroundColor: primary,
            x: isVideoPlaying ? ['-10%', '12%', '-6%'] : '0%',
            y: isVideoPlaying ? ['-8%', '10%', '-6%'] : '0%',
            scale: isVideoPlaying ? [1, 1.24, 0.96] : 1,
            opacity: isVideoPlaying ? 0.58 : 0.34,
          }}
          transition={{
            backgroundColor: { duration: 1.6, ease: 'easeInOut' },
            x: { duration: 9, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            y: { duration: 11, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            scale: { duration: 7, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            opacity: { duration: 0.8 },
          }}
          className="absolute left-[10%] top-[12%] h-[44vw] w-[44vw] max-h-[560px] max-w-[560px] rounded-full blur-[120px]"
        />
        <motion.div
          animate={{
            backgroundColor: secondary,
            x: isVideoPlaying ? ['12%', '-10%', '8%'] : '0%',
            y: isVideoPlaying ? ['10%', '-8%', '8%'] : '0%',
            scale: isVideoPlaying ? [1.06, 0.9, 1.2] : 1,
            opacity: isVideoPlaying ? 0.52 : 0.3,
          }}
          transition={{
            backgroundColor: { duration: 1.6, ease: 'easeInOut' },
            x: { duration: 10, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            y: { duration: 8.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            scale: { duration: 8, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            opacity: { duration: 0.8 },
          }}
          className="absolute bottom-[10%] right-[10%] h-[42vw] w-[42vw] max-h-[540px] max-w-[540px] rounded-full blur-[120px]"
        />
        <motion.div
          animate={{
            backgroundColor: ambient,
            scale: isVideoPlaying ? [0.95, 1.16, 1] : 1,
            opacity: isVideoPlaying ? 0.42 : 0.24,
          }}
          transition={{
            backgroundColor: { duration: 1.6, ease: 'easeInOut' },
            scale: { duration: 6.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            opacity: { duration: 0.8 },
          }}
          className="absolute left-1/2 top-1/2 h-[42vw] w-[64vw] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[130px]"
        />

        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 46%, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.62) 100%)',
          }}
        />
      </div>

      {/* Pure Borderless 16:9 Video Player (No Top Bar) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl"
        style={{ maxWidth: 'min(56rem, calc((100dvh - 10rem) * 16 / 9))' }}
      >
        {/* Reactive screen-edge ambient bleed */}
        <motion.div
          aria-hidden="true"
          animate={{
            opacity: isVideoPlaying ? [0.58, 0.85, 0.62] : 0.35,
            scale: isVideoPlaying ? [0.98, 1.03, 0.99] : 0.98,
            background: `linear-gradient(135deg, ${primary}cc 0%, ${ambient}aa 50%, ${secondary}cc 100%)`,
          }}
          transition={{
            background: { duration: 1.6, ease: 'easeInOut' },
            opacity: { duration: 4.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            scale: { duration: 5.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
          }}
          className="pointer-events-none absolute -inset-7 -z-10 rounded-[2.5rem] blur-3xl"
        />

        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-[0_32px_110px_rgba(0,0,0,0.88)] sm:rounded-3xl">
          {loading ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-neutral-300">
              <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
              <span>Finding official trailer on YouTube...</span>
            </div>
          ) : activeId ? (
            <iframe
              ref={iframeRef}
              key={activeId}
              src={`https://www.youtube.com/embed/${activeId}?autoplay=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(
                window.location.origin
              )}`}
              title={`${movie.title} Official Trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={() => {
                iframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ event: 'listening' }),
                  '*'
                )
              }}
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-neutral-300">
              <p className="text-sm">No embedded trailer ID available for this title.</p>
              <a
                href={ytSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-500"
              >
                Watch Trailer on YouTube
              </a>
            </div>
          )}
        </div>
      </motion.div>

      {/* Floating Glass Control Pill Under the Player */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30, delay: 0.05 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            'linear-gradient(135deg, rgba(28, 28, 34, 0.62) 0%, rgba(12, 12, 16, 0.48) 55%, rgba(24, 24, 30, 0.56) 100%)',
          backdropFilter: 'blur(32px) saturate(190%)',
          WebkitBackdropFilter: 'blur(32px) saturate(190%)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          boxShadow:
            '0 18px 48px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.26)',
        }}
        className="mt-3 flex max-w-[calc(100vw-24px)] flex-wrap items-center justify-center gap-1.5 rounded-3xl px-3 py-2 text-white sm:mt-4 sm:gap-2 sm:rounded-full sm:px-4"
      >
        <div className="flex items-center gap-2 pl-1 pr-2">
          <Film className="h-4 w-4 shrink-0 text-amber-400" />
          <span className="max-w-[200px] truncate font-display text-xs font-bold sm:max-w-[320px] sm:text-sm">
            {movie.title} ({movie.year})
          </span>
        </div>

        <div className="h-4 w-px bg-white/15" />

        {trailerIds.length > 1 && (
          <button
            onClick={() =>
              setCandidateSelection({
                movieId: movie.id,
                idx: (candidateIdx + 1) % trailerIds.length,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-neutral-100 transition hover:bg-white/20"
          >
            <RefreshCw className="h-3 w-3" />
            <span>
              Mirror {candidateIdx + 1}/{trailerIds.length}
            </span>
          </button>
        )}

        <a
          href={activeId ? `https://www.youtube.com/watch?v=${activeId}` : ytSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-neutral-100 transition hover:bg-white/20"
        >
          <span>YouTube</span>
          <ExternalLink className="h-3 w-3" />
        </a>

        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/12 text-neutral-200 transition hover:bg-white/25 hover:text-white"
          aria-label="Close trailer"
          title="Close trailer"
        >
          <X className="h-4 w-4" />
        </button>
      </motion.div>
    </motion.div>
  )
}

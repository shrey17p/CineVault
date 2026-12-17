import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Film,
  Loader2,
  Music,
  Pause,
  Play,
  Trophy,
  Tv,
  Volume2,
} from 'lucide-react'
import type { MovieItem } from '../../types/movie'
import { OstVisualizer } from './OstVisualizer'

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s < 10 ? '0' : ''}${s}`
}

function getFormatLabel(format: MovieItem['mediaFormat']): string {
  switch (format) {
    case 'uhd-4k':
      return '4K UHD Blu-ray'
    case 'bluray':
      return 'Blu-ray Disc'
    case 'criterion':
      return 'Criterion Collection'
    case 'steelbook':
      return 'Collector Steelbook'
    case 'vhs':
      return 'VHS Tape'
    case 'dvd':
    default:
      return 'DVD Video'
  }
}

interface FocusedMovieOverlayProps {
  movie: MovieItem
  theme: 'light' | 'dark'
  onPrev?: () => void
  onNext?: () => void
  onClose: () => void
  onOpenTrailer: (movie: MovieItem) => void
  isCurrentOst: boolean
  isOstPlaying: boolean
  isOstBuffering: boolean
  ostMode: 'youtube' | 'synth'
  currentTime: number
  duration: number
  volume: number
  onPlayToggle: (movie: MovieItem) => void
  onSeekTo: (seconds: number) => void
  onVolumeChange: (v: number) => void
}

export function FocusedMovieOverlay({
  movie,
  theme,
  onPrev,
  onNext,
  onClose,
  onOpenTrailer,
  isCurrentOst,
  isOstPlaying,
  isOstBuffering,
  ostMode,
  currentTime,
  duration,
  volume,
  onPlayToggle,
  onSeekTo,
  onVolumeChange,
}: FocusedMovieOverlayProps) {
  const isDark = theme === 'dark'
  const [expandedDescId, setExpandedDescId] = useState<string | null>(null)
  const [expandedAwardsId, setExpandedAwardsId] = useState<string | null>(null)

  const isDescExpanded = expandedDescId === movie.id
  const isAwardsExpanded = expandedAwardsId === movie.id
  const hasLongDesc = movie.description.length > 200

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') onPrev?.()
      else if (e.key === 'ArrowRight') onNext?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onPrev, onNext])

  const ytOstUrl = movie.youtubeOstIds?.[0]
    ? `https://www.youtube.com/watch?v=${movie.youtubeOstIds[0]}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${movie.title} original soundtrack OST`
      )}`

  const justWatchUrl = `https://www.justwatch.com/us/search?q=${encodeURIComponent(movie.title)}`

  const activePlaying = isCurrentOst && isOstPlaying
  const activeBuffering = isCurrentOst && isOstBuffering

  const awards = movie.awards || []
  const visibleAwards = isAwardsExpanded ? awards : awards.slice(0, 3)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="pointer-events-none fixed inset-0 z-30"
    >
      {/* Radial blurred backdrop: leaves the left-zoomed 3D movie case razor sharp, keeps right text crisp */}
      <div
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          backdropFilter: 'blur(34px) saturate(145%)',
          WebkitBackdropFilter: 'blur(34px) saturate(145%)',
          background: isDark
            ? `linear-gradient(90deg, rgba(8, 8, 14, 0.35) 0%, rgba(10, 10, 18, 0.72) 45%, rgba(10, 10, 18, 0.84) 100%), radial-gradient(circle at 75% 45%, ${movie.accentColor}20 0%, transparent 65%)`
            : `linear-gradient(90deg, rgba(226, 228, 234, 0.34) 0%, rgba(228, 230, 236, 0.62) 45%, rgba(232, 234, 240, 0.72) 100%), radial-gradient(circle at 75% 45%, ${movie.accentColor}16 0%, transparent 65%)`,
          maskImage:
            'radial-gradient(circle at 27% 50%, transparent 15%, rgba(0,0,0,0.75) 32%, black 46%)',
          WebkitMaskImage:
            'radial-gradient(circle at 27% 50%, transparent 15%, rgba(0,0,0,0.75) 32%, black 46%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 md:hidden"
        style={{
          backdropFilter: 'blur(28px) saturate(145%)',
          WebkitBackdropFilter: 'blur(28px) saturate(145%)',
          background: isDark
            ? 'linear-gradient(180deg, rgba(10, 10, 18, 0.76) 0%, rgba(8, 8, 14, 0.86) 100%)'
            : 'linear-gradient(180deg, rgba(228, 230, 236, 0.68) 0%, rgba(232, 234, 240, 0.78) 100%)',
          maskImage:
            'radial-gradient(circle at 50% 26%, transparent 16%, rgba(0,0,0,0.8) 36%, black 50%)',
          WebkitMaskImage:
            'radial-gradient(circle at 50% 26%, transparent 16%, rgba(0,0,0,0.8) 36%, black 50%)',
        }}
      />

      {/* Left & Right Quick-Switch Arrows */}
      {onPrev && (
        <button
          onClick={onPrev}
          aria-label="Previous movie"
          title="Previous movie (Left Arrow)"
          className={`pointer-events-auto fixed left-3 top-[26%] z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border backdrop-blur-xl transition hover:scale-105 md:top-1/2 md:h-11 md:w-11 sm:left-5 ${
            isDark
              ? 'border-white/15 bg-white/10 text-white hover:bg-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
              : 'border-black/10 bg-white/75 text-neutral-900 hover:bg-white shadow-md'
          }`}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {onNext && (
        <button
          onClick={onNext}
          aria-label="Next movie"
          title="Next movie (Right Arrow)"
          className={`pointer-events-auto fixed right-3 top-[26%] z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border backdrop-blur-xl transition hover:scale-105 md:top-1/2 md:h-11 md:w-11 sm:right-5 ${
            isDark
              ? 'border-white/15 bg-white/10 text-white hover:bg-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
              : 'border-black/10 bg-white/75 text-neutral-900 hover:bg-white shadow-md'
          }`}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      {/* RIGHT: Frameless Editorial Details directly over Blurred Background */}
      <motion.div
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 14 }}
        transition={{ type: 'spring', stiffness: 360, damping: 32, delay: 0.05 }}
        className="pointer-events-auto custom-scrollbar absolute inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] max-h-[48vh] overflow-y-auto overscroll-contain pb-4 pl-1 pr-2 sm:inset-x-6 sm:bottom-[calc(6rem+env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-auto md:left-[47%] md:right-14 md:top-1/2 md:max-h-[82vh] md:-translate-y-1/2"
      >
        <button
          onClick={onClose}
          className={`mb-3 inline-flex w-fit items-center gap-1.5 text-xs font-semibold tracking-wide transition ${
            isDark ? 'text-neutral-400 hover:text-white' : 'text-neutral-700 hover:text-neutral-950'
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>BACK TO GRID</span>
        </button>

        {/* Format, Year, Runtime, Rating & Score Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-xs font-semibold text-white shadow-sm"
            style={{ backgroundColor: movie.accentColor }}
          >
            {getFormatLabel(movie.mediaFormat)}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 font-mono-tech text-xs font-semibold backdrop-blur-md ${
              isDark
                ? 'border-white/15 bg-white/10 text-neutral-100'
                : 'border-black/10 bg-black/[0.06] text-neutral-900'
            }`}
          >
            {movie.year}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono-tech text-xs font-semibold backdrop-blur-md ${
              isDark
                ? 'border-white/15 bg-white/10 text-neutral-100'
                : 'border-black/10 bg-black/[0.06] text-neutral-900'
            }`}
          >
            <Clock className={`h-3 w-3 ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`} />
            {movie.runtime}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-[11px] font-bold backdrop-blur-md ${
              isDark
                ? 'border-white/15 bg-white/10 text-neutral-200'
                : 'border-black/12 bg-black/[0.06] text-neutral-800'
            }`}
          >
            {movie.rating}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 font-mono-tech text-xs font-bold backdrop-blur-md ${
              isDark
                ? 'border-amber-400/35 bg-amber-400/20 text-amber-200'
                : 'border-amber-500/30 bg-amber-400/35 text-amber-950'
            }`}
          >
            ★ {movie.imdbScore.toFixed(1)}
          </span>
        </div>

        {/* Title & Director / Cast / Genres */}
        <h1
          className={`mt-3 font-display text-2xl font-extrabold leading-[1.06] tracking-tight sm:text-4xl lg:text-[44px] ${
            isDark ? 'text-white' : 'text-neutral-950'
          }`}
        >
          {movie.title}
        </h1>
        <p
          className={`mt-2 text-xs font-semibold tracking-wide uppercase ${
            isDark ? 'text-neutral-300' : 'text-neutral-700'
          }`}
        >
          Directed by {movie.director} • {movie.genres.join(' / ')}
        </p>
        {movie.cast.length > 0 && (
          <p className={`mt-1 text-xs ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
            <span className={`font-semibold ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              Starring:
            </span>{' '}
            {movie.cast.join(', ')}
          </p>
        )}

        {/* Fixed-Height Truncated Synopsis with Read More */}
        <div className="mt-3 max-w-2xl">
          <div
            className={`relative text-sm leading-relaxed sm:text-[15px] ${
              isDark ? 'text-neutral-200' : 'text-neutral-800'
            } ${!isDescExpanded && hasLongDesc ? 'max-h-[4.65rem] overflow-hidden' : ''}`}
            style={
              !isDescExpanded && hasLongDesc
                ? {
                    maskImage: 'linear-gradient(to bottom, black 58%, transparent 100%)',
                    WebkitMaskImage: 'linear-gradient(to bottom, black 58%, transparent 100%)',
                  }
                : undefined
            }
          >
            <p>{movie.description}</p>
          </div>
          {hasLongDesc && (
            <button
              onClick={() => setExpandedDescId(isDescExpanded ? null : movie.id)}
              className={`mt-1 inline-flex items-center gap-1 text-xs font-bold transition hover:underline ${
                isDark ? 'text-white hover:text-amber-300' : 'text-neutral-900 hover:text-black'
              }`}
            >
              <span>{isDescExpanded ? 'Show less' : 'Read more'}</span>
              {isDescExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Structured Awards & Where to Watch Grid */}
        <div
          className={`mt-4 grid max-w-2xl grid-cols-1 gap-3 ${
            awards.length > 0 ? 'sm:grid-cols-2' : ''
          }`}
        >
          {/* Awards & Honors Card */}
          {awards.length > 0 && (
            <div
              className="rounded-2xl p-3.5"
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%)'
                  : 'linear-gradient(135deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.16) 100%)',
                backdropFilter: 'blur(24px) saturate(180%)',
                WebkitBackdropFilter: 'blur(24px) saturate(180%)',
                border: isDark
                  ? '1px solid rgba(255, 255, 255, 0.14)'
                  : '1px solid rgba(255, 255, 255, 0.62)',
                boxShadow: isDark
                  ? '0 10px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.14)'
                  : '0 8px 28px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.82)',
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span
                  className={`flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase ${
                    isDark ? 'text-amber-300' : 'text-amber-800'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Awards &amp; Honors</span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                    isDark ? 'bg-amber-400/20 text-amber-200' : 'bg-amber-500/15 text-amber-900'
                  }`}
                >
                  {awards.length}
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {visibleAwards.map((a, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold ${
                      a.isTopHonor
                        ? 'bg-amber-400/90 text-neutral-950 shadow-2xs'
                        : isDark
                        ? 'bg-amber-400/14 text-amber-100'
                        : 'bg-amber-500/12 text-amber-950'
                    }`}
                  >
                    <span className="truncate">
                      {a.isTopHonor ? '🏆 ' : '★ '}
                      {a.category}
                    </span>
                    <span className="shrink-0 font-mono-tech text-[10px] opacity-75">
                      {a.ceremony} {a.year}
                    </span>
                  </div>
                ))}
              </div>
              {awards.length > 3 && (
                <button
                  onClick={() => setExpandedAwardsId(isAwardsExpanded ? null : movie.id)}
                  className={`mt-2 text-[11px] font-bold hover:underline ${
                    isDark ? 'text-amber-300' : 'text-amber-900'
                  }`}
                >
                  {isAwardsExpanded ? 'Show fewer' : `+${awards.length - 3} more honors`}
                </button>
              )}
            </div>
          )}

          {/* Where to Watch Card */}
          <div
            className="rounded-2xl p-3.5"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%)'
                : 'linear-gradient(135deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.16) 100%)',
              backdropFilter: 'blur(24px) saturate(180%)',
              WebkitBackdropFilter: 'blur(24px) saturate(180%)',
              border: isDark
                ? '1px solid rgba(255, 255, 255, 0.14)'
                : '1px solid rgba(255, 255, 255, 0.62)',
              boxShadow: isDark
                ? '0 10px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.14)'
                : '0 8px 28px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.82)',
            }}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span
                className={`flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase ${
                  isDark ? 'text-neutral-300' : 'text-neutral-700'
                }`}
              >
                <Tv className="h-3.5 w-3.5" />
                <span>Where to Watch</span>
              </span>
              <a
                href={justWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                  isDark
                    ? 'bg-white/10 text-neutral-200 hover:bg-white/20'
                    : 'bg-black/7 text-neutral-800 hover:bg-black/14'
                }`}
              >
                <span>JustWatch</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
            <div className="flex flex-col gap-1.5">
              {movie.whereToWatch.map((wp, idx) => (
                <a
                  key={idx}
                  href={justWatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    isDark
                      ? 'border-white/10 bg-white/6 text-neutral-100 hover:border-white/20 hover:bg-white/12'
                      : 'border-black/7 bg-black/[0.045] text-neutral-900 hover:border-black/15 hover:bg-black/[0.08]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shadow-2xs"
                      style={{ backgroundColor: wp.color }}
                    />
                    <span>{wp.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase ${
                        isDark ? 'bg-white/12 text-neutral-200' : 'bg-black/6 text-neutral-700'
                      }`}
                    >
                      {wp.type}
                    </span>
                    <ExternalLink
                      className={`h-3 w-3 transition ${
                        isDark
                          ? 'text-neutral-500 group-hover:text-white'
                          : 'text-neutral-400 group-hover:text-neutral-800'
                      }`}
                    />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Hairline Divider */}
        <div className={`my-4 h-px w-full max-w-2xl ${isDark ? 'bg-white/12' : 'bg-black/10'}`} />

        {/* Audio-Only YouTube OST Strip & Play Trailer Button */}
        <div className="max-w-2xl space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <button
                onClick={() => onPlayToggle(movie)}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md transition hover:scale-105 ${
                  isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'
                }`}
                aria-label={activePlaying ? 'Pause OST' : 'Play OST'}
              >
                {activeBuffering ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : activePlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px]" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Music
                    className={`h-3 w-3 shrink-0 ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}
                  />
                  <span
                    className={`truncate text-sm font-bold ${
                      isDark ? 'text-white' : 'text-neutral-950'
                    }`}
                  >
                    {movie.youtubeOstTitle || movie.ost.title}
                  </span>
                </div>
                <div className={`text-xs ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                  {activeBuffering
                    ? 'Buffering YouTube OST audio...'
                    : activePlaying
                    ? 'Playing audio-only score from YouTube'
                    : 'Click play for YouTube OST audio'}
                </div>
              </div>
            </div>

            <div className="shrink-0">
              <OstVisualizer
                isPlaying={activePlaying}
                accentColor={movie.accentColor}
                bars={12}
                height={24}
              />
            </div>
          </div>

          {isCurrentOst && ostMode === 'youtube' && duration > 0 && (
            <div className="flex items-center gap-2">
              <span
                className={`font-mono-tech text-[11px] ${
                  isDark ? 'text-neutral-400' : 'text-neutral-600'
                }`}
              >
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration}
                step={1}
                value={Math.min(currentTime, duration)}
                onChange={(e) => onSeekTo(parseFloat(e.target.value))}
                className={`h-1 flex-1 cursor-pointer ${
                  isDark ? 'accent-white' : 'accent-neutral-950'
                }`}
                aria-label="OST Seek"
              />
              <span
                className={`font-mono-tech text-[11px] ${
                  isDark ? 'text-neutral-400' : 'text-neutral-600'
                }`}
              >
                {formatTime(duration)}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onOpenTrailer(movie)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold shadow-sm transition ${
                  isDark
                    ? 'bg-white text-neutral-950 hover:bg-neutral-200'
                    : 'bg-neutral-950 text-white hover:bg-neutral-800'
                }`}
              >
                <Film className="h-4 w-4 text-amber-500" />
                <span>Play Trailer</span>
              </button>
              <a
                href={ytOstUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${
                  isDark ? 'text-neutral-300 hover:text-white' : 'text-neutral-700 hover:text-black'
                }`}
              >
                <span>Open OST on YT</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="flex items-center gap-2">
              <Volume2
                className={`h-3.5 w-3.5 ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}
              />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className={`h-1 w-20 ${isDark ? 'accent-white' : 'accent-neutral-950'}`}
                aria-label="OST Volume"
              />
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

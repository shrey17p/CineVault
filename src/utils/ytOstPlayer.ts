import type { MovieItem } from '../types/movie'
import { ostEngine } from './ostEngine'

interface YTPlayerInstance {
  loadVideoById: (id: string) => void
  playVideo: () => void
  pauseVideo: () => void
  setVolume: (vol: number) => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  getCurrentTime: () => number
  getDuration: () => number
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      height: string
      width: string
      videoId?: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: () => void
        onStateChange?: (e: { data: number }) => void
        onError?: () => void
      }
    }
  ) => YTPlayerInstance
  PlayerState: {
    ENDED: number
    PLAYING: number
    PAUSED: number
    BUFFERING: number
  }
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

class YouTubeMovieOstPlayer {
  private player: YTPlayerInstance | null = null
  private ready = false
  private loadingApi = false
  private currentMovie: MovieItem | null = null
  private candidateIndex = 0
  private isPlaying = false
  private isBuffering = false
  private mode: 'youtube' | 'synth' = 'youtube'
  private volume = 0.7
  private currentTime = 0
  private duration = 0
  private pollTimer: number | null = null
  private listeners = new Set<() => void>()
  private pendingMovie: MovieItem | null = null
  private ostCache = new Map<string, { ids: string[]; title: string }>()
  private inflightResolves = new Map<string, Promise<{ ids: string[]; title: string }>>()

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit() {
    this.listeners.forEach((fn) => fn())
  }

  private ensureHiddenContainer(): HTMLElement {
    let el = document.getElementById('yt-movie-audio-host')
    if (!el) {
      el = document.createElement('div')
      el.id = 'yt-movie-audio-host'
      el.setAttribute('aria-hidden', 'true')
      Object.assign(el.style, {
        position: 'fixed',
        left: '-9999px',
        bottom: '-9999px',
        width: '1px',
        height: '1px',
        opacity: '0.001',
        pointerEvents: 'none',
        overflow: 'hidden',
      })
      const target = document.createElement('div')
      target.id = 'yt-movie-audio-player'
      el.appendChild(target)
      document.body.appendChild(el)
    }
    return document.getElementById('yt-movie-audio-player') || el
  }

  private initYouTubeApi(): Promise<void> {
    if (this.ready && this.player) return Promise.resolve()

    return new Promise((resolve) => {
      const createPlayer = () => {
        if (this.player) {
          resolve()
          return
        }
        const target = this.ensureHiddenContainer()
        if (!window.YT?.Player) return

        this.player = new window.YT.Player(target, {
          height: '1',
          width: '1',
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              this.ready = true
              this.player?.setVolume(Math.round(this.volume * 100))
              if (this.pendingMovie) {
                const m = this.pendingMovie
                this.pendingMovie = null
                this.startVideo(m, 0)
              }
              resolve()
            },
            onStateChange: (e) => {
              const YTState = window.YT?.PlayerState
              if (!YTState) return
              if (e.data === YTState.PLAYING) {
                this.isPlaying = true
                this.isBuffering = false
                this.mode = 'youtube'
                this.startPolling()
              } else if (e.data === YTState.PAUSED) {
                this.isPlaying = false
                this.isBuffering = false
                this.stopPolling()
              } else if (e.data === YTState.BUFFERING) {
                this.isBuffering = true
              } else if (e.data === YTState.ENDED) {
                this.player?.seekTo(0, true)
                this.player?.playVideo()
              }
              this.emit()
            },
            onError: () => {
              this.handleYouTubeError()
            },
          },
        })
      }

      if (window.YT?.Player) {
        createPlayer()
        return
      }

      const prevCb = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        prevCb?.()
        createPlayer()
      }

      if (!this.loadingApi) {
        this.loadingApi = true
        const tag = document.createElement('script')
        tag.src = 'https://www.youtube.com/iframe_api'
        tag.async = true
        document.head.appendChild(tag)
      }
    })
  }

  private handleYouTubeError() {
    if (!this.currentMovie) return
    const ids = this.currentMovie.youtubeOstIds || []
    if (this.candidateIndex + 1 < ids.length) {
      this.startVideo(this.currentMovie, this.candidateIndex + 1)
    } else {
      this.mode = 'synth'
      this.isBuffering = false
      this.isPlaying = true
      ostEngine.setVolume(this.volume * 0.6)
      ostEngine.play(this.currentMovie.ost)
      this.emit()
    }
  }

  private startVideo(movie: MovieItem, index: number) {
    const ids = movie.youtubeOstIds || []
    if (!ids.length) {
      this.mode = 'synth'
      this.isBuffering = false
      this.isPlaying = true
      ostEngine.setVolume(this.volume * 0.6)
      ostEngine.play(movie.ost)
      this.emit()
      return
    }

    this.candidateIndex = index
    this.mode = 'youtube'
    this.isBuffering = true
    this.currentTime = 0
    this.duration = 0
    ostEngine.pause()

    if (!this.ready || !this.player) {
      this.pendingMovie = movie
      void this.initYouTubeApi()
      this.emit()
      return
    }

    this.player.loadVideoById(ids[index])
    this.player.setVolume(Math.round(this.volume * 100))
    this.emit()
  }

  private startPolling() {
    this.stopPolling()
    this.pollTimer = window.setInterval(() => {
      if (!this.player || !this.ready || this.mode !== 'youtube') return
      try {
        this.currentTime = this.player.getCurrentTime() || 0
        this.duration = this.player.getDuration() || 0
        this.emit()
      } catch {
        // ignore transient iframe readiness
      }
    }, 450)
  }

  private stopPolling() {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  }

  async resolveOst(movie: MovieItem): Promise<{ ids: string[]; title: string }> {
    if (movie.youtubeOstIds && movie.youtubeOstIds.length > 0) {
      return {
        ids: movie.youtubeOstIds,
        title: movie.youtubeOstTitle || movie.ost.title,
      }
    }

    const cached = this.ostCache.get(movie.id)
    if (cached) {
      movie.youtubeOstIds = cached.ids
      movie.youtubeOstTitle = cached.title
      return cached
    }

    const existingPromise = this.inflightResolves.get(movie.id)
    if (existingPromise) return existingPromise

    const promise = (async () => {
      try {
        const res = await fetch(
          `/api/yt-movie?q=${encodeURIComponent(`${movie.title} ${movie.year}`)}&type=ost`
        )
        const data = res.ok ? await res.json() : { ids: [], title: '' }
        const ids: string[] = Array.isArray(data.ids) ? data.ids : []
        const title: string = data.title || movie.youtubeOstTitle || `${movie.title} OST`
        const result = { ids, title }
        if (ids.length > 0) {
          this.ostCache.set(movie.id, result)
          movie.youtubeOstIds = ids
          movie.youtubeOstTitle = title
        }
        return result
      } catch {
        return { ids: [], title: movie.youtubeOstTitle || `${movie.title} OST` }
      } finally {
        this.inflightResolves.delete(movie.id)
      }
    })()

    this.inflightResolves.set(movie.id, promise)
    return promise
  }

  play(movie: MovieItem) {
    this.currentMovie = movie
    if (movie.youtubeOstIds && movie.youtubeOstIds.length > 0) {
      this.startVideo(movie, 0)
      return
    }

    this.mode = 'youtube'
    this.isBuffering = true
    this.isPlaying = false
    this.currentTime = 0
    this.duration = 0
    ostEngine.pause()
    this.emit()

    void this.resolveOst(movie).then((resolved) => {
      if (this.currentMovie?.id !== movie.id) return
      movie.youtubeOstIds = resolved.ids
      movie.youtubeOstTitle = resolved.title
      this.startVideo(movie, 0)
    })
  }

  pause() {
    this.isPlaying = false
    this.isBuffering = false
    this.stopPolling()
    if (this.mode === 'youtube' && this.ready && this.player) {
      this.player.pauseVideo()
    }
    ostEngine.pause()
    this.emit()
  }

  toggle(movie: MovieItem) {
    if (this.currentMovie?.id === movie.id) {
      if (this.isPlaying || this.isBuffering) {
        this.pause()
      } else if (this.mode === 'youtube' && this.ready && this.player) {
        this.isPlaying = true
        this.player.playVideo()
        this.startPolling()
        this.emit()
      } else {
        this.play(movie)
      }
    } else {
      this.play(movie)
    }
  }

  seekTo(seconds: number) {
    if (this.mode === 'youtube' && this.ready && this.player) {
      this.player.seekTo(seconds, true)
      this.currentTime = seconds
      this.emit()
    }
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val))
    if (this.ready && this.player) {
      this.player.setVolume(Math.round(this.volume * 100))
    }
    ostEngine.setVolume(this.volume * 0.6)
    this.emit()
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      isBuffering: this.isBuffering,
      mode: this.mode,
      currentMovie: this.currentMovie,
      volume: this.volume,
      currentTime: this.currentTime,
      duration: this.duration,
    }
  }
}

export const ytOstPlayer = new YouTubeMovieOstPlayer()

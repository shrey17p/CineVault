import { useEffect, useState } from 'react'
import type { MovieItem } from '../types/movie'

export interface PosterPalette {
  primary: string
  secondary: string
  ambient: string
}

export interface VideoAmbientScene {
  imageUrl: string
  palette: PosterPalette
}

const paletteCache = new Map<string, PosterPalette>()

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function getFallbackPalette(movie: MovieItem): PosterPalette {
  return {
    primary: movie.accentColor || '#f59e0b',
    secondary: movie.secondaryColor || movie.accentColor || '#38bdf8',
    ambient: movie.accentColor || '#f59e0b',
  }
}

function extractPaletteFromImage(img: HTMLImageElement, fallback: PosterPalette): PosterPalette {
  try {
    const size = 24
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return fallback

    ctx.drawImage(img, 0, 0, size, size)
    const { data } = ctx.getImageData(0, 0, size, size)

    let bestSat = -1
    let bestVibrant = { r: 0, g: 0, b: 0 }
    let secondSat = -1
    let secondVibrant = { r: 0, g: 0, b: 0 }
    let sumR = 0
    let sumG = 0
    let sumB = 0
    let count = 0

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3]
      if (a < 128) continue
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]

      sumR += r
      sumG += g
      sumB += b
      count++

      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const lum = (max + min) / 510
      const sat = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255) || 1)
      const score = sat * (1 - Math.abs(lum - 0.5) * 1.15)

      if (score > bestSat) {
        secondSat = bestSat
        secondVibrant = bestVibrant
        bestSat = score
        bestVibrant = { r, g, b }
      } else if (
        score > secondSat &&
        Math.abs(r - bestVibrant.r) + Math.abs(g - bestVibrant.g) + Math.abs(b - bestVibrant.b) > 80
      ) {
        secondSat = score
        secondVibrant = { r, g, b }
      }
    }

    if (count === 0) return fallback

    const avgHex = rgbToHex(sumR / count, sumG / count, sumB / count)
    const primary = bestSat > 0.1 ? rgbToHex(bestVibrant.r, bestVibrant.g, bestVibrant.b) : fallback.primary
    const secondary =
      secondSat > 0.08 ? rgbToHex(secondVibrant.r, secondVibrant.g, secondVibrant.b) : fallback.secondary

    return {
      primary,
      secondary,
      ambient: avgHex,
    }
  } catch {
    return fallback
  }
}

function loadImagePalette(url: string, fallback: PosterPalette): Promise<PosterPalette> {
  const cached = paletteCache.get(url)
  if (cached) return Promise.resolve(cached)

  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const pal = extractPaletteFromImage(img, fallback)
      paletteCache.set(url, pal)
      resolve(pal)
    }
    img.onerror = () => resolve(fallback)
    img.src = url
  })
}

export function usePosterPalette(movie: MovieItem): PosterPalette {
  const coverUrl = movie.coverUrl
  const [loadedMap, setLoadedMap] = useState<{ url: string; palette: PosterPalette } | null>(null)

  useEffect(() => {
    if (!coverUrl || paletteCache.has(coverUrl)) return

    let cancelled = false
    const fb = getFallbackPalette(movie)
    void loadImagePalette(coverUrl, fb).then((extracted) => {
      if (!cancelled) {
        setLoadedMap({ url: coverUrl, palette: extracted })
      }
    })

    return () => {
      cancelled = true
    }
  }, [coverUrl, movie])

  if (coverUrl) {
    const cached = paletteCache.get(coverUrl)
    if (cached) return cached
    if (loadedMap && loadedMap.url === coverUrl) return loadedMap.palette
  }

  return getFallbackPalette(movie)
}

/**
 * Extracts color palettes from multiple YouTube video storyboard frames (hqdefault, 1, 2, 3)
 * so the ambient background can reactively shift as the trailer plays.
 */
export function useVideoAmbientScenes(movie: MovieItem, videoId?: string): VideoAmbientScene[] {
  const posterPalette = usePosterPalette(movie)
  const [loaded, setLoaded] = useState<{ key: string; scenes: VideoAmbientScene[] } | null>(null)
  const key = `${movie.id}:${videoId || 'poster'}`

  useEffect(() => {
    if (!videoId) return

    let cancelled = false
    const urls = [
      `https://i.ytimg.com/vi/${videoId}/1.jpg`,
      `https://i.ytimg.com/vi/${videoId}/2.jpg`,
      `https://i.ytimg.com/vi/${videoId}/3.jpg`,
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    ]

    void Promise.all(
      urls.map(async (url) => ({
        imageUrl: url,
        palette: await loadImagePalette(url, posterPalette),
      }))
    ).then((scenes) => {
      if (!cancelled) {
        setLoaded({ key, scenes })
      }
    })

    return () => {
      cancelled = true
    }
  }, [key, videoId, posterPalette])

  if (videoId && loaded?.key === key) {
    return loaded.scenes
  }

  return [
    {
      imageUrl: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : movie.coverUrl || '',
      palette: posterPalette,
    },
  ]
}

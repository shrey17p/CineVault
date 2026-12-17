import * as THREE from 'three'
import type { MovieItem } from '../types/movie'

const textureCache = new Map<string, THREE.CanvasTexture>()
const imageCache = new Map<string, HTMLImageElement | 'error'>()
const resolvedPosterCache = new Map<string, string | null>()

let activePosterLookups = 0
const posterLookupQueue: Array<() => void> = []

function enqueuePosterLookup<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const run = () => {
      activePosterLookups++
      fn()
        .then(resolve, reject)
        .finally(() => {
          activePosterLookups--
          const next = posterLookupQueue.shift()
          if (next) next()
        })
    }
    if (activePosterLookups < 4) run()
    else posterLookupQueue.push(run)
  })
}

async function findOnlinePosterFallback(movie: MovieItem): Promise<string | null> {
  if (resolvedPosterCache.has(movie.id)) {
    return resolvedPosterCache.get(movie.id) ?? null
  }

  const url = await enqueuePosterLookup(async () => {
    try {
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        `${movie.title} ${movie.year} film`
      )}&srlimit=1&format=json&origin=*`
      const sRes = await fetch(searchUrl)
      if (sRes.ok) {
        const sData = await sRes.json()
        const topTitle = sData?.query?.search?.[0]?.title
        if (topTitle) {
          const slug = encodeURIComponent(String(topTitle).replace(/ /g, '_'))
          const sumRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`)
          if (sumRes.ok) {
            const sum = await sumRes.json()
            const wikiPoster = sum.thumbnail?.source || sum.originalimage?.source
            if (wikiPoster) return String(wikiPoster).split('?')[0]
          }
        }
      }
    } catch {
      // ignore Wikipedia lookup errors
    }

    if (movie.youtubeTrailerIds?.[0]) {
      return `https://i.ytimg.com/vi/${movie.youtubeTrailerIds[0]}/hqdefault.jpg`
    }
    return null
  })

  resolvedPosterCache.set(movie.id, url)
  return url
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight)
  const boxRatio = w / Math.max(1, h)
  let sx = 0
  let sy = 0
  let sw = img.naturalWidth
  let sh = img.naturalHeight

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio
    sx = (img.naturalWidth - sw) / 2
  } else {
    sh = img.naturalWidth / boxRatio
    sy = (img.naturalHeight - sh) / 2
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let current = words[0] ?? ''
  for (let i = 1; i < words.length; i++) {
    const test = current + ' ' + words[i]
    if (ctx.measureText(test).width <= maxWidth) current = test
    else {
      lines.push(current)
      current = words[i]
    }
  }
  lines.push(current)
  return lines
}

function getFormatHeader(format: MovieItem['mediaFormat']) {
  switch (format) {
    case 'uhd-4k':
      return { bg: '#09090b', text: '#ffffff', label: '4K ULTRA HD', accent: '#f59e0b' }
    case 'bluray':
      return { bg: '#00439c', text: '#ffffff', label: 'BLU-RAY DISC', accent: '#38bdf8' }
    case 'criterion':
      return { bg: '#f4f4f5', text: '#09090b', label: 'THE CRITERION COLLECTION', accent: '#18181b' }
    case 'vhs':
      return { bg: '#18181b', text: '#facc15', label: 'VHS HI-FI STEREO', accent: '#dc2626' }
    case 'steelbook':
      return { bg: '#18181b', text: '#e4e4e7', label: 'LIMITED STEELBOOK', accent: '#a1a1aa' }
    case 'dvd':
    default:
      return { bg: '#09090b', text: '#e4e4e7', label: 'DVD VIDEO', accent: '#3b82f6' }
  }
}

function paintMovieCanvas(
  canvas: HTMLCanvasElement,
  movie: MovieItem,
  img?: HTMLImageElement
) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height
  const header = getFormatHeader(movie.mediaFormat)
  const headerH = 44

  ctx.clearRect(0, 0, w, h)

  // Format top banner
  ctx.fillStyle = header.bg
  ctx.fillRect(0, 0, w, headerH)
  ctx.fillStyle = header.accent
  ctx.fillRect(0, headerH - 3, w, 3)
  ctx.fillStyle = header.text
  ctx.font = '800 14px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.fillText(header.label, w / 2, 27)

  // Poster artwork
  if (img) {
    drawImageCover(ctx, img, 0, headerH, w, h - headerH)
  } else {
    const grad = ctx.createLinearGradient(0, headerH, w, h)
    grad.addColorStop(0, '#09090b')
    grad.addColorStop(0.5, movie.accentColor + 'dd')
    grad.addColorStop(1, '#09090b')
    ctx.fillStyle = grad
    ctx.fillRect(0, headerH, w, h - headerH)

    ctx.textAlign = 'center'
    ctx.font = '800 34px "Space Grotesk", Inter, sans-serif'
    const lines = wrapText(ctx, movie.title, w - 48)
    const lh = 42
    const sy = h * 0.54 - ((lines.length - 1) * lh) / 2
    lines.slice(0, 4).forEach((line, idx) => {
      ctx.strokeStyle = '#09090b'
      ctx.lineWidth = 7
      ctx.strokeText(line, w / 2, sy + idx * lh)
      ctx.fillStyle = '#ffffff'
      ctx.fillText(line, w / 2, sy + idx * lh)
    })
  }

  // Subtle plastic case sheen
  const sheen = ctx.createLinearGradient(0, 0, w, h * 0.7)
  sheen.addColorStop(0, 'rgba(255,255,255,0.16)')
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)')
  sheen.addColorStop(1, 'rgba(0,0,0,0.15)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, headerH, w, h - headerH)

  // Oscar / Award badge ribbon
  if (movie.awards && movie.awards.length > 0) {
    const isBestPic = movie.awards.some((a) => a.isTopHonor)
    ctx.fillStyle = isBestPic ? 'rgba(250, 204, 21, 0.96)' : 'rgba(245, 158, 11, 0.95)'
    ctx.beginPath()
    ctx.roundRect(w - 138, h - 46, 122, 30, 8)
    ctx.fill()
    ctx.strokeStyle = '#09090b'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#09090b'
    ctx.font = '800 12px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText(
      isBestPic ? '★ BEST PICTURE' : `★ ${movie.awards.length}x AWARD`,
      w - 77,
      h - 27
    )
  }
}

export function getMoviePosterTexture(movie: MovieItem): THREE.CanvasTexture {
  const existing = textureCache.get(movie.id)
  if (existing) return existing

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 720

  const cachedImg = movie.coverUrl ? imageCache.get(movie.coverUrl) : undefined
  paintMovieCanvas(canvas, movie, cachedImg && cachedImg !== 'error' ? cachedImg : undefined)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.needsUpdate = true
  textureCache.set(movie.id, texture)

  const loadUrl = (url: string, onFail?: () => void) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      imageCache.set(url, img)
      paintMovieCanvas(canvas, movie, img)
      texture.needsUpdate = true
    }
    img.onerror = () => {
      imageCache.set(url, 'error')
      onFail?.()
    }
    img.src = url
  }

  const triggerFallbackLookup = () => {
    void findOnlinePosterFallback(movie).then((fallbackUrl) => {
      if (!fallbackUrl || fallbackUrl === movie.coverUrl) return
      const cachedFb = imageCache.get(fallbackUrl)
      if (cachedFb && cachedFb !== 'error') {
        paintMovieCanvas(canvas, movie, cachedFb)
        texture.needsUpdate = true
      } else if (!cachedFb) {
        loadUrl(fallbackUrl)
      }
    })
  }

  if (movie.coverUrl && !cachedImg) {
    loadUrl(movie.coverUrl, triggerFallbackLookup)
  } else if (!movie.coverUrl || cachedImg === 'error') {
    triggerFallbackLookup()
  }

  return texture
}

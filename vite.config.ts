import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

function youtubeMovieMiddleware(): Plugin {
  const attachRoute = (middlewares: { use: (path: string, fn: (req: any, res: any) => void) => void }) => {
    middlewares.use('/api/yt-movie', async (req, res) => {
      try {
        const url = new URL(req.url || '/', 'http://localhost')
        const q = url.searchParams.get('q') || ''
        const type = url.searchParams.get('type') || 'ost'
        if (!q.trim()) {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Missing q parameter' }))
          return
        }

        const suffix = type === 'trailer' ? 'official trailer' : 'original soundtrack theme OST'
        const searchQuery = encodeURIComponent(`${q} ${suffix}`)
        const ytRes = await fetch(`https://www.youtube.com/results?search_query=${searchQuery}`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
            Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+999',
          },
        })
        const html = await ytRes.text()
        const ids: string[] = []
        let title = `${q} ${type === 'trailer' ? 'Official Trailer' : 'OST'}`
        const seen = new Set<string>()
        const regex = /"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]{0,600}?"title":\{"runs":\[\{"text":"([^"]+)"\}/g
        let m: RegExpExecArray | null
        while ((m = regex.exec(html)) !== null && ids.length < 3) {
          if (!seen.has(m[1])) {
            seen.add(m[1])
            ids.push(m[1])
            if (ids.length === 1) title = m[2]
          }
        }

        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ids, title }))
      } catch {
        res.statusCode = 500
        res.end(JSON.stringify({ ids: [], title: '' }))
      }
    })
  }

  return {
    name: 'yt-movie-api',
    configureServer(server) {
      attachRoute(server.middlewares)
    },
    configurePreviewServer(server) {
      attachRoute(server.middlewares)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), youtubeMovieMiddleware()],
})

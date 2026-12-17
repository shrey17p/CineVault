// Vercel serverless function that resolves YouTube video IDs for a movie.
// Mirrors the dev middleware in vite.config.ts so OST/trailer playback works
// on deployments as well as locally.
//
// GET /api/yt-movie?q=<movie title year>&type=ost|trailer

const YT_RESULTS_URL = 'https://www.youtube.com/results?search_query='

async function searchYouTube(query, type) {
  const suffix = type === 'trailer' ? 'official trailer' : 'original soundtrack theme OST'
  const searchQuery = encodeURIComponent(`${query} ${suffix}`)

  const ytRes = await fetch(YT_RESULTS_URL + searchQuery, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
      Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+999',
    },
  })

  const html = await ytRes.text()
  const ids = []
  let title = `${query} ${type === 'trailer' ? 'Official Trailer' : 'OST'}`
  const seen = new Set()
  const regex =
    /"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]{0,600}?"title":\{"runs":\[\{"text":"([^"]+)"/g

  let m
  while ((m = regex.exec(html)) !== null && ids.length < 3) {
    if (!seen.has(m[1])) {
      seen.add(m[1])
      ids.push(m[1])
      if (ids.length === 1) title = m[2]
    }
  }

  return { ids, title }
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
    const q = url.searchParams.get('q') || ''
    const type = url.searchParams.get('type') || 'ost'

    if (!q.trim()) {
      res.statusCode = 400
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'Missing q parameter' }))
      return
    }

    const result = await searchYouTube(q, type)

    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')
    res.end(JSON.stringify(result))
  } catch {
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ids: [], title: '' }))
  }
}

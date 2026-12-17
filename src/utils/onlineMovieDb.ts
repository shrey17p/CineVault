import type { MovieItem, MovieMediaFormat } from '../types/movie'

const PALETTES = [
  ['#2563eb', '#38bdf8'],
  ['#dc2626', '#f59e0b'],
  ['#7c3aed', '#ec4899'],
  ['#059669', '#facc15'],
  ['#f97316', '#ef4444'],
]

const GENRE_NORMALIZE: Record<string, string> = {
  abenteuer: 'Adventure',
  komödie: 'Comedy',
  'science fiction': 'Sci-Fi',
  'sci-fi & fantasy': 'Sci-Fi',
  'action & adventure': 'Action',
  krimi: 'Crime',
  familienfilm: 'Family',
  liebesfilm: 'Romance',
  lovestory: 'Romance',
  historie: 'History',
  musikfilm: 'Musical',
  dokumentarfilm: 'Documentary',
}

const KINOCHECK_GENRE_PARAM: Record<string, string> = {
  'Sci-Fi': 'Science Fiction',
  Romance: 'Lovestory',
}

function cleanGenreLabel(raw: string): string {
  const lower = raw.trim().toLowerCase()
  return GENRE_NORMALIZE[lower] || raw.trim()
}

function detectGenres(text: string): string[] {
  const t = text.toLowerCase()
  const genres: string[] = []
  if (t.includes('science fiction') || t.includes('sci-fi')) genres.push('Sci-Fi')
  if (t.includes('action')) genres.push('Action')
  if (t.includes('thriller')) genres.push('Thriller')
  if (t.includes('horror')) genres.push('Horror')
  if (t.includes('comedy')) genres.push('Comedy')
  if (t.includes('animated') || t.includes('animation')) genres.push('Animation')
  if (t.includes('crime') || t.includes('gangster')) genres.push('Crime')
  if (t.includes('fantasy')) genres.push('Fantasy')
  if (t.includes('romance') || t.includes('romantic')) genres.push('Romance')
  if (t.includes('musical')) genres.push('Musical')
  if (t.includes('adventure')) genres.push('Adventure')
  if (t.includes('drama') || genres.length === 0) genres.push('Drama')
  return genres.slice(0, 3)
}

function normalizeTitle(t: string): string {
  return t
    .toLowerCase()
    .replace(/\(\d{4}\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function extractCleanKinoTitle(raw: string): { title: string; year: number } {
  const yearMatch = raw.match(/\((20\d{2})\)/)
  const year = yearMatch ? parseInt(yearMatch[1], 10) : 2026
  const beforeTrailer = raw
    .split(/\s+(?:official|teaser|final|new|international|red band|imax)?\s*(?:teaser\s*)?trailer/i)[0]
    .replace(/\(\d{4}\)/g, '')
    .trim()
  const title = beforeTrailer || raw.replace(/\(\d{4}\)/g, '').trim()
  return { title, year }
}

interface KinoCheckTrailerItem {
  id?: string
  title?: string
  youtube_video_id?: string
  thumbnail?: string
  youtube_thumbnail?: string
  published?: string
  categories?: string[]
  genres?: string[]
  main_genre?: string
  resource?: {
    type?: string
    imdb_id?: string
    tmdb_id?: number
  }
}

interface ITunesRssEntry {
  'im:name'?: { label?: string }
  'im:artist'?: { label?: string }
  'im:image'?: Array<{ label?: string }>
  'im:releaseDate'?: { label?: string }
  summary?: { label?: string }
  category?: { attributes?: { label?: string } }
}

function isIndianCinema(text: string): boolean {
  return /\b(indian|hindi|bollywood|tamil|telugu|malayalam|kannada|marathi|punjabi|yash raj|dharma productions|t-series|red chillies|rajamouli|rajkumar hirani|atlee|bhansali|siddharth anand|nitesh tiwari|amar kaushik|sandeep reddy|kabir khan|rohit shetty|karan johar|zoya akhtar|mumbai|kollywood|tollywood)\b/i.test(
    text
  )
}

function buildFallbackOst(title: string, composer: string) {
  return {
    title: `${title} Original Score`,
    composer,
    bpm: 108,
    style: 'orchestral' as const,
    notes: [62, 65, 69, 74, 72, 69, 65, 62],
    bass: [38, 45, 38, 45, 41, 48, 41, 48],
  }
}

/**
 * Fetches Latest & Upcoming Hollywood + Bollywood releases from:
 * 1) KinoCheck API (trending + latest trailers, guaranteed YouTube trailer IDs)
 * 2) iTunes Top Movies RSS (US Hollywood + India Bollywood/regional)
 */
export async function fetchLatestMoviesFeed(pageStart = 1): Promise<MovieItem[]> {
  try {
    const p1 = pageStart
    const p2 = pageStart + 1
    const [kcLatest1, kcLatest2, kcTrending1, kcTrending2, usRes, inRes] = await Promise.all([
      fetch(`https://api.kinocheck.com/trailers/latest?language=en&page=${p1}`).then((r) => (r.ok ? r.json() : {})),
      fetch(`https://api.kinocheck.com/trailers/latest?language=en&page=${p2}`).then((r) => (r.ok ? r.json() : {})),
      fetch(`https://api.kinocheck.com/trailers/trending?language=en&page=${p1}`).then((r) => (r.ok ? r.json() : {})),
      fetch(`https://api.kinocheck.com/trailers/trending?language=en&page=${p2}`).then((r) => (r.ok ? r.json() : {})),
      p1 === 1
        ? fetch('https://itunes.apple.com/us/rss/topmovies/limit=50/json').then((r) => (r.ok ? r.json() : null))
        : Promise.resolve(null),
      p1 === 1
        ? fetch('https://itunes.apple.com/in/rss/topmovies/limit=50/json').then((r) => (r.ok ? r.json() : null))
        : Promise.resolve(null),
    ])

    const kinoTrailerMap = new Map<string, string[]>()
    const kinoItems: KinoCheckTrailerItem[] = []

    for (const payload of [kcTrending1, kcLatest1, kcTrending2, kcLatest2]) {
      for (const [k, val] of Object.entries(payload as Record<string, KinoCheckTrailerItem>)) {
        if (k === '_metadata' || !val?.youtube_video_id || !val?.title) continue
        if (val.resource?.type && val.resource.type !== 'movie') continue
        kinoItems.push(val)
        const { title } = extractCleanKinoTitle(val.title)
        const norm = normalizeTitle(title)
        if (!norm) continue
        const existing = kinoTrailerMap.get(norm) || []
        if (!existing.includes(val.youtube_video_id)) {
          kinoTrailerMap.set(norm, [...existing, val.youtube_video_id])
        }
      }
    }

    const usEntries: ITunesRssEntry[] = usRes?.feed?.entry || []
    const inEntries: ITunesRssEntry[] = inRes?.feed?.entry || []

    const seen = new Set<string>()
    const results: MovieItem[] = []
    const currentYear = new Date().getFullYear()

    const addItunesEntry = (entry: ITunesRssEntry) => {
      const rawTitle = entry['im:name']?.label?.trim()
      if (!rawTitle) return
      const cleanTitle = rawTitle.replace(/\s*\(\d{4}\)\s*$/, '').trim()
      const norm = normalizeTitle(cleanTitle)
      if (!norm || seen.has(norm)) return
      seen.add(norm)

      const releaseStr = entry['im:releaseDate']?.label || ''
      const yMatch = (rawTitle + ' ' + releaseStr).match(/\b(19[8-9]\d|20[0-3]\d)\b/)
      const year = yMatch ? parseInt(yMatch[1], 10) : currentYear

      const images = entry['im:image'] || []
      const rawImg = images[images.length - 1]?.label || ''
      const coverUrl = rawImg
        ? rawImg.replace(/\/\d+x\d+bb\.(png|jpg)$/i, '/600x900bb.jpg')
        : ''

      const director = entry['im:artist']?.label?.trim() || 'Featured Release'
      const genreLabel = cleanGenreLabel(entry.category?.attributes?.label || 'Drama')
      const description =
        entry.summary?.label?.trim() || `${cleanTitle} (${year}), directed by ${director}.`

      const palette = PALETTES[cleanTitle.length % PALETTES.length]
      const mediaFormat: MovieMediaFormat =
        year >= 2020 ? 'uhd-4k' : year >= 2008 ? 'bluray' : 'dvd'

      const trailerIds = kinoTrailerMap.get(norm) || []
      const releaseStatus = year > currentYear ? 'upcoming' : 'latest'
      const region = isIndianCinema(`${cleanTitle} ${director} ${description}`)
        ? 'bollywood'
        : 'hollywood'

      results.push({
        id: `live-${norm.replace(/\s+/g, '-')}-${year}`,
        title: cleanTitle,
        mediaFormat,
        year,
        releaseStatus,
        region,
        director,
        cast: [],
        genres: [genreLabel, ...detectGenres(description)]
          .filter((g, idx, arr) => arr.indexOf(g) === idx)
          .slice(0, 3),
        runtime: '130 min',
        rating: 'PG-13',
        imdbScore: 7.8,
        description,
        coverUrl,
        accentColor: palette[0],
        secondaryColor: palette[1],
        shellColor: '#141418',
        whereToWatch: [
          { name: 'Apple TV+', type: 'rent', color: '#18181b' },
          { name: 'Prime Video', type: 'rent', color: '#00a8e1' },
        ],
        youtubeTrailerIds: trailerIds,
        youtubeOstIds: [],
        youtubeOstTitle: `${cleanTitle} Original Score`,
        ost: buildFallbackOst(cleanTitle, director),
      })
    }

    // Interleave India & US top movies (region is accurately detected per film)
    const maxItunes = Math.max(inEntries.length, usEntries.length)
    for (let i = 0; i < maxItunes; i++) {
      if (inEntries[i]) addItunesEntry(inEntries[i])
      if (usEntries[i]) addItunesEntry(usEntries[i])
    }

    // Add KinoCheck latest & upcoming releases (every one has an official YouTube trailer)
    for (const item of kinoItems) {
      const { title, year } = extractCleanKinoTitle(item.title || '')
      const norm = normalizeTitle(title)
      if (!norm || seen.has(norm)) continue
      seen.add(norm)

      const genres = (item.genres || [item.main_genre || 'Drama'])
        .map(cleanGenreLabel)
        .filter(Boolean)
        .slice(0, 3)

      const isUpcoming =
        year > currentYear ||
        Boolean(item.categories?.some((c) => /teaser|upcoming|first look/i.test(c)))
      const palette = PALETTES[title.length % PALETTES.length]
      const trailerIds = kinoTrailerMap.get(norm) || [item.youtube_video_id!]

      results.push({
        id: `kc-${item.id || norm.replace(/\s+/g, '-')}`,
        title,
        mediaFormat: isUpcoming ? 'steelbook' : 'uhd-4k',
        year,
        releaseStatus: isUpcoming ? 'upcoming' : 'latest',
        region: 'hollywood',
        director: isUpcoming ? 'Upcoming Release' : 'New Release',
        cast: [],
        genres: genres.length > 0 ? genres : ['Drama'],
        runtime: isUpcoming ? 'TBA' : '120 min',
        rating: isUpcoming ? 'NR' : 'PG-13',
        imdbScore: 7.5,
        description: `${title} (${year}) — ${item.categories?.join(', ') || 'Official Trailer'} available now. ${
          genres.length ? `Genres: ${genres.join(', ')}.` : ''
        }`,
        coverUrl: item.thumbnail || item.youtube_thumbnail || '',
        accentColor: palette[0],
        secondaryColor: palette[1],
        shellColor: '#141418',
        whereToWatch: [
          { name: 'Theaters / Upcoming', type: 'stream', color: '#dc2626' },
          { name: 'Apple TV+', type: 'rent', color: '#18181b' },
        ],
        youtubeTrailerIds: trailerIds,
        youtubeOstIds: [],
        youtubeOstTitle: `${title} Trailer & Score`,
        ost: buildFallbackOst(title, 'Original Score'),
      })
    }

    return results
  } catch {
    return []
  }
}

function mapKinoCheckItem(
  item: KinoCheckTrailerItem,
  kinoTrailerMap: Map<string, string[]>,
  currentYear: number
): MovieItem | null {
  const { title, year } = extractCleanKinoTitle(item.title || '')
  const norm = normalizeTitle(title)
  if (!norm || !item.youtube_video_id) return null

  const genres = (item.genres || [item.main_genre || 'Drama'])
    .map(cleanGenreLabel)
    .filter(Boolean)
    .slice(0, 3)

  const isUpcoming =
    year > currentYear ||
    Boolean(item.categories?.some((c) => /teaser|upcoming|first look/i.test(c)))
  const palette = PALETTES[title.length % PALETTES.length]
  const trailerIds = kinoTrailerMap.get(norm) || [item.youtube_video_id]

  return {
    id: `kc-${item.id || norm.replace(/\s+/g, '-')}`,
    title,
    mediaFormat: isUpcoming ? 'steelbook' : 'uhd-4k',
    year,
    releaseStatus: isUpcoming ? 'upcoming' : 'latest',
    region: 'hollywood',
    director: isUpcoming ? 'Upcoming Release' : 'New Release',
    cast: [],
    genres: genres.length > 0 ? genres : ['Drama'],
    runtime: isUpcoming ? 'TBA' : '120 min',
    rating: isUpcoming ? 'NR' : 'PG-13',
    imdbScore: 7.5,
    description: `${title} (${year}) — ${item.categories?.join(', ') || 'Official Trailer'} available now. ${
      genres.length ? `Genres: ${genres.join(', ')}.` : ''
    }`,
    coverUrl: item.thumbnail || item.youtube_thumbnail || '',
    accentColor: palette[0],
    secondaryColor: palette[1],
    shellColor: '#141418',
    whereToWatch: [
      { name: 'Theaters / Upcoming', type: 'stream', color: '#dc2626' },
      { name: 'Apple TV+', type: 'rent', color: '#18181b' },
    ],
    youtubeTrailerIds: trailerIds,
    youtubeOstIds: [],
    youtubeOstTitle: `${title} Trailer & Score`,
    ost: buildFallbackOst(title, 'Original Score'),
  }
}

/**
 * Fetches 50–80 movies for a specific genre from KinoCheck so genre filters
 * always show a rich grid.
 */
export async function fetchMoviesByGenre(genre: string, limit = 70): Promise<MovieItem[]> {
  try {
    const kcGenre = encodeURIComponent(KINOCHECK_GENRE_PARAM[genre] || genre)
    const [t1, t2, l1, l2] = await Promise.all([
      fetch(`https://api.kinocheck.com/trailers/trending?language=en&genres=${kcGenre}&page=1`).then((r) => (r.ok ? r.json() : {})),
      fetch(`https://api.kinocheck.com/trailers/trending?language=en&genres=${kcGenre}&page=2`).then((r) => (r.ok ? r.json() : {})),
      fetch(`https://api.kinocheck.com/trailers/latest?language=en&genres=${kcGenre}&page=1`).then((r) => (r.ok ? r.json() : {})),
      fetch(`https://api.kinocheck.com/trailers/latest?language=en&genres=${kcGenre}&page=2`).then((r) => (r.ok ? r.json() : {})),
    ])

    const kinoTrailerMap = new Map<string, string[]>()
    const rawItems: KinoCheckTrailerItem[] = []

    for (const payload of [t1, l1, t2, l2]) {
      for (const [k, val] of Object.entries(payload as Record<string, KinoCheckTrailerItem>)) {
        if (k === '_metadata' || !val?.youtube_video_id || !val?.title) continue
        if (val.resource?.type && val.resource.type !== 'movie') continue
        rawItems.push(val)
        const norm = normalizeTitle(extractCleanKinoTitle(val.title).title)
        if (!norm) continue
        const existing = kinoTrailerMap.get(norm) || []
        if (!existing.includes(val.youtube_video_id)) {
          kinoTrailerMap.set(norm, [...existing, val.youtube_video_id])
        }
      }
    }

    const seen = new Set<string>()
    const results: MovieItem[] = []
    const currentYear = new Date().getFullYear()

    for (const item of rawItems) {
      const mapped = mapKinoCheckItem(item, kinoTrailerMap, currentYear)
      if (!mapped) continue
      const norm = normalizeTitle(mapped.title)
      if (seen.has(norm)) continue
      seen.add(norm)
      if (!mapped.genres.includes(genre)) {
        mapped.genres = [genre, ...mapped.genres].slice(0, 3)
      }
      results.push(mapped)
      if (results.length >= limit) break
    }

    return results
  } catch {
    return []
  }
}

interface WikiBatchPage {
  title?: string
  extract?: string
  fullurl?: string
  thumbnail?: { source?: string }
}

/**
 * Fetches latest & upcoming Bollywood / Hindi-language films from Wikipedia
 * film categories (with `pilicense=any` for official posters).
 */
export async function fetchBollywoodMovies(limit = 65): Promise<MovieItem[]> {
  try {
    const categories = [
      'Category:2026_Hindi-language_films',
      'Category:2025_Hindi-language_films',
      'Category:2024_Hindi-language_films',
    ]
    const catResponses = await Promise.all(
      categories.map((cat) =>
        fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent(
            cat
          )}&cmlimit=35&cmtype=page&format=json&origin=*`
        ).then((r) => (r.ok ? r.json() : null))
      )
    )

    const allTitles: string[] = []
    const seenTitle = new Set<string>()
    for (const resp of catResponses) {
      const members = (resp?.query?.categorymembers || []) as Array<{ title?: string }>
      for (const m of members) {
        if (!m.title || m.title.startsWith('List of')) continue
        if (!seenTitle.has(m.title)) {
          seenTitle.add(m.title)
          allTitles.push(m.title)
        }
      }
    }

    const selected = allTitles.slice(0, limit)
    const chunks: string[][] = []
    for (let i = 0; i < selected.length; i += 20) {
      chunks.push(selected.slice(i, i + 20))
    }

    const batchResponses = await Promise.all(
      chunks.map((chunk) =>
        fetch(
          `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
            chunk.join('|')
          )}&prop=pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=500&pilicense=any&exintro=1&explaintext=1&exsentences=3&format=json&origin=*`
        ).then((r) => (r.ok ? r.json() : null))
      )
    )

    const currentYear = new Date().getFullYear()
    const results: MovieItem[] = []

    for (const batch of batchResponses) {
      const pages = Object.values((batch?.query?.pages || {}) as Record<string, WikiBatchPage>)
      for (const p of pages) {
        if (!p.title || !p.extract) continue
        const cleanTitle = p.title.replace(/ \(.*?\)$/, '').trim()
        const yMatch = (p.title + ' ' + p.extract).match(/\b(202[0-9])\b/)
        const year = yMatch ? parseInt(yMatch[1], 10) : currentYear
        const dirMatch = p.extract.match(/directed by ([^.,;()]+)/i)
        const director = dirMatch ? dirMatch[1].trim() : 'Bollywood Cinema'
        const coverUrl = p.thumbnail?.source ? p.thumbnail.source.split('?')[0] : ''
        const palette = PALETTES[cleanTitle.length % PALETTES.length]
        const isUpcoming = year > currentYear

        results.push({
          id: `bollywood-${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${year}`,
          title: cleanTitle,
          mediaFormat: isUpcoming ? 'steelbook' : 'uhd-4k',
          year,
          releaseStatus: isUpcoming ? 'upcoming' : 'latest',
          region: 'bollywood',
          director,
          cast: [],
          genres: detectGenres(p.extract),
          runtime: '138 min',
          rating: 'UA',
          imdbScore: 7.7,
          description: p.extract,
          coverUrl,
          wikiUrl: p.fullurl || '',
          accentColor: palette[0],
          secondaryColor: palette[1],
          shellColor: '#141418',
          whereToWatch: [
            { name: 'Netflix', type: 'stream', color: '#e50914' },
            { name: 'Prime Video', type: 'stream', color: '#00a8e1' },
          ],
          youtubeTrailerIds: [],
          youtubeOstIds: [],
          youtubeOstTitle: `${cleanTitle} Official Soundtrack`,
          ost: buildFallbackOst(cleanTitle, director),
        })
      }
    }

    return results
  } catch {
    return []
  }
}

export async function fetchMovieFromOnlineDb(query: string): Promise<MovieItem | null> {
  const cleanQuery = query.trim()
  if (!cleanQuery) return null

  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      `${cleanQuery} film`
    )}&srlimit=3&format=json&origin=*`
    const searchRes = await fetch(searchUrl)
    if (!searchRes.ok) return null
    const searchData = await searchRes.json()
    const topHit = searchData?.query?.search?.[0]
    if (!topHit?.title) return null

    const wikiTitle: string = topHit.title
    const slug = encodeURIComponent(wikiTitle.replace(/ /g, '_'))

    const [summaryRes, infoRes, kcRes] = await Promise.all([
      fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`),
      fetch(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${slug}&prop=revisions&rvprop=content&rvslots=main&rvsection=0&format=json&origin=*`
      ),
      fetch('https://api.kinocheck.com/trailers/trending?language=en&page=1').then((r) =>
        r.ok ? r.json() : {}
      ),
    ])

    const summary = summaryRes.ok ? await summaryRes.json() : {}
    const infoJson = infoRes.ok ? await infoRes.json() : {}
    const pages = Object.values(infoJson?.query?.pages || {}) as Array<{
      revisions?: Array<{ slots?: { main?: { '*'?: string } } }>
    }>
    const wikitext = pages[0]?.revisions?.[0]?.slots?.main?.['*'] || ''

    const extractField = (field: string) => {
      const m = wikitext.match(new RegExp(`^\\|\\s*${field}\\s*=\\s*([\\s\\S]*?)(?=\\n\\||\\n\\}\\})`, 'im'))
      if (!m) return ''
      return m[1]
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
        .replace(/<ref[^>]*\/>/gi, '')
        .replace(/\{\{efn\|[\s\S]*?\}\}/gi, '')
        .replace(/\{\{(?:Plainlist|plainlist|Plain list|plain list|Unbulleted list|unbulleted list|ubl|hlist|flatlist)\|?/gi, '')
        .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1')
        .replace(/\{\{[^}]+\}\}/g, '')
        .replace(/[{}]/g, '')
        .replace(/\*/g, ',')
        .replace(/\|/g, ',')
        .replace(/\n+/g, ', ')
        .replace(/\s*,\s*/g, ', ')
        .replace(/^,\s*|,\s*$/g, '')
        .trim()
    }

    const extract = String(summary.extract || topHit.snippet || '').replace(/<[^>]+>/g, '')
    const yMatch = (wikitext + ' ' + extract).match(/\b(19[5-9]\d|20[0-3]\d)\b/)
    const year = yMatch ? parseInt(yMatch[1], 10) : 2025

    const director = extractField('director').split(',')[0]?.trim() || 'Acclaimed Director'
    const cast = extractField('starring')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4)

    const rtRaw = extractField('runtime')
    const rtMatch = rtRaw.match(/(\d{2,3}\s*min(?:utes)?)/i)
    const runtime = rtMatch ? rtMatch[1].replace(/minutes/i, 'min') : '125 min'

    const rawCover = summary.thumbnail?.source || summary.originalimage?.source || ''
    const coverUrl = rawCover ? String(rawCover).split('?')[0] : ''
    const displayTitle = String(summary.title || wikiTitle).replace(/ \(.*?\)$/, '')

    let youtubeTrailerIds: string[] = []
    const normTitle = normalizeTitle(displayTitle)
    for (const [k, val] of Object.entries(kcRes as Record<string, KinoCheckTrailerItem>)) {
      if (k !== '_metadata' && val?.youtube_video_id && val?.title) {
        if (normalizeTitle(extractCleanKinoTitle(val.title).title) === normTitle) {
          youtubeTrailerIds.push(val.youtube_video_id)
        }
      }
    }

    let youtubeOstIds: string[] = []
    let youtubeOstTitle = `${displayTitle} Original Score`

    try {
      const [trRes, ostRes] = await Promise.all([
        youtubeTrailerIds.length === 0
          ? fetch(`/api/yt-movie?q=${encodeURIComponent(`${displayTitle} ${year}`)}&type=trailer`)
          : Promise.resolve(null),
        fetch(`/api/yt-movie?q=${encodeURIComponent(displayTitle)}&type=ost`),
      ])
      if (trRes?.ok) youtubeTrailerIds = (await trRes.json()).ids || []
      if (ostRes.ok) {
        const o = await ostRes.json()
        youtubeOstIds = o.ids || []
        if (o.title) youtubeOstTitle = o.title
      }
    } catch {
      // ignore if offline
    }

    const palette = PALETTES[displayTitle.length % PALETTES.length]
    const mediaFormat: MovieMediaFormat =
      year < 1998 ? 'vhs' : year < 2008 ? 'dvd' : year >= 2018 ? 'uhd-4k' : 'bluray'
    const isIndian = /indian|hindi|bollywood|tamil|telugu|malayalam|kannada/i.test(extract)

    return {
      id: `online-movie-${displayTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: displayTitle,
      mediaFormat,
      year,
      releaseStatus: year > new Date().getFullYear() ? 'upcoming' : 'latest',
      region: isIndian ? 'bollywood' : 'hollywood',
      director,
      cast,
      genres: detectGenres(extract),
      runtime,
      rating: year < 1984 ? 'PG' : 'PG-13',
      imdbScore: 8.0,
      description: extract,
      coverUrl,
      wikiUrl: summary.content_urls?.desktop?.page || '',
      accentColor: palette[0],
      secondaryColor: palette[1],
      shellColor: '#141418',
      whereToWatch: [
        { name: 'Apple TV+', type: 'rent', color: '#18181b' },
        { name: 'Prime Video', type: 'rent', color: '#00a8e1' },
      ],
      youtubeTrailerIds,
      youtubeOstIds,
      youtubeOstTitle,
      ost: buildFallbackOst(displayTitle, director),
    }
  } catch {
    return null
  }
}

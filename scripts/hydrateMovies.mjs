import fs from 'node:fs/promises'
import path from 'node:path'

const SEED_MOVIES = [
  // 2024–2026 Oscar Winners & Modern Blockbusters
  {
    id: 'one-battle-after-another',
    wiki: 'One Battle After Another',
    mediaFormat: 'uhd-4k',
    genres: ['Action', 'Thriller', 'Drama'],
    rating: 'R',
    imdbScore: 8.6,
    accentColor: '#f59e0b',
    shellColor: '#141418',
    secondaryColor: '#dc2626',
    whereToWatch: [
      { name: 'Max', type: 'stream', color: '#002be7' },
      { name: 'Apple TV+', type: 'rent', color: '#18181b' },
      { name: 'Prime Video', type: 'rent', color: '#00a8e1' },
    ],
    awards: [
      { year: 2026, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2026, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2026, ceremony: 'Oscars', category: 'Best Adapted Screenplay' },
      { year: 2026, ceremony: 'Oscars', category: 'Best Film Editing' },
      { year: 2026, ceremony: 'Oscars', category: 'Best Casting' },
    ],
  },
  {
    id: 'sinners-2025',
    wiki: 'Sinners (2025 film)',
    mediaFormat: 'steelbook',
    genres: ['Horror', 'Thriller', 'Drama'],
    rating: 'R',
    imdbScore: 8.4,
    accentColor: '#dc2626',
    shellColor: '#18181b',
    secondaryColor: '#f59e0b',
    whereToWatch: [
      { name: 'Max', type: 'stream', color: '#002be7' },
      { name: 'Prime Video', type: 'rent', color: '#00a8e1' },
    ],
    awards: [
      { year: 2026, ceremony: 'Oscars', category: 'Best Actor' },
      { year: 2026, ceremony: 'Oscars', category: 'Best Original Screenplay' },
      { year: 2026, ceremony: 'Oscars', category: 'Best Cinematography' },
      { year: 2026, ceremony: 'Oscars', category: 'Best Original Score' },
    ],
  },
  {
    id: 'hamnet-2025',
    wiki: 'Hamnet (film)',
    mediaFormat: 'criterion',
    genres: ['Drama', 'History'],
    rating: 'PG-13',
    imdbScore: 8.1,
    accentColor: '#16a34a',
    shellColor: '#e4e4e7',
    secondaryColor: '#eab308',
    whereToWatch: [
      { name: 'Peacock', type: 'stream', color: '#09090b' },
      { name: 'Apple TV+', type: 'rent', color: '#18181b' },
    ],
    awards: [{ year: 2026, ceremony: 'Oscars', category: 'Best Actress' }],
  },
  {
    id: 'kpop-demon-hunters',
    wiki: 'KPop Demon Hunters',
    mediaFormat: 'bluray',
    genres: ['Animation', 'Action', 'Fantasy', 'Musical'],
    rating: 'PG',
    imdbScore: 8.2,
    accentColor: '#ec4899',
    shellColor: '#00439c',
    secondaryColor: '#8b5cf6',
    whereToWatch: [{ name: 'Netflix', type: 'stream', color: '#e50914' }],
    awards: [
      { year: 2026, ceremony: 'Oscars', category: 'Best Animated Feature' },
      { year: 2026, ceremony: 'Oscars', category: 'Best Original Song' },
    ],
  },
  {
    id: 'f1-2025',
    wiki: 'F1 (film)',
    mediaFormat: 'uhd-4k',
    genres: ['Action', 'Drama', 'Sport'],
    rating: 'PG-13',
    imdbScore: 8.0,
    accentColor: '#ef4444',
    shellColor: '#141418',
    secondaryColor: '#facc15',
    whereToWatch: [{ name: 'Apple TV+', type: 'stream', color: '#18181b' }],
    awards: [{ year: 2026, ceremony: 'Oscars', category: 'Best Sound' }],
  },
  {
    id: 'avatar-fire-and-ash',
    wiki: 'Avatar: Fire and Ash',
    mediaFormat: 'uhd-4k',
    genres: ['Sci-Fi', 'Action', 'Adventure'],
    rating: 'PG-13',
    imdbScore: 7.9,
    accentColor: '#f97316',
    shellColor: '#141418',
    secondaryColor: '#06b6d4',
    whereToWatch: [
      { name: 'Disney+', type: 'stream', color: '#113ccf' },
      { name: 'Prime Video', type: 'rent', color: '#00a8e1' },
    ],
    awards: [{ year: 2026, ceremony: 'Oscars', category: 'Best Visual Effects' }],
  },
  {
    id: 'anora',
    wiki: 'Anora (film)',
    mediaFormat: 'criterion',
    genres: ['Comedy', 'Drama', 'Romance'],
    rating: 'R',
    imdbScore: 7.9,
    accentColor: '#ec4899',
    shellColor: '#e4e4e7',
    secondaryColor: '#facc15',
    whereToWatch: [
      { name: 'Hulu', type: 'stream', color: '#1ce783' },
      { name: 'Prime Video', type: 'rent', color: '#00a8e1' },
    ],
    awards: [
      { year: 2025, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2025, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2025, ceremony: 'Oscars', category: 'Best Actress' },
      { year: 2025, ceremony: 'Oscars', category: 'Best Original Screenplay' },
      { year: 2025, ceremony: 'Oscars', category: 'Best Film Editing' },
      { year: 2024, ceremony: 'Cannes', category: "Palme d'Or", isTopHonor: true },
    ],
  },
  {
    id: 'the-brutalist',
    wiki: 'The Brutalist',
    mediaFormat: 'uhd-4k',
    genres: ['Drama', 'History'],
    rating: 'R',
    imdbScore: 7.8,
    accentColor: '#71717a',
    shellColor: '#141418',
    secondaryColor: '#f59e0b',
    whereToWatch: [
      { name: 'Max', type: 'stream', color: '#002be7' },
      { name: 'Apple TV+', type: 'rent', color: '#18181b' },
    ],
    awards: [
      { year: 2025, ceremony: 'Oscars', category: 'Best Actor' },
      { year: 2025, ceremony: 'Oscars', category: 'Best Cinematography' },
      { year: 2025, ceremony: 'Oscars', category: 'Best Original Score' },
    ],
  },
  {
    id: 'dune-part-two',
    wiki: 'Dune: Part Two',
    mediaFormat: 'steelbook',
    genres: ['Sci-Fi', 'Adventure', 'Action'],
    rating: 'PG-13',
    imdbScore: 8.5,
    accentColor: '#f97316',
    shellColor: '#27272a',
    secondaryColor: '#38bdf8',
    whereToWatch: [
      { name: 'Max', type: 'stream', color: '#002be7' },
      { name: 'Netflix', type: 'stream', color: '#e50914' },
    ],
    awards: [
      { year: 2025, ceremony: 'Oscars', category: 'Best Sound' },
      { year: 2025, ceremony: 'Oscars', category: 'Best Visual Effects' },
    ],
  },
  {
    id: 'flow-2024',
    wiki: 'Flow (2024 film)',
    mediaFormat: 'criterion',
    genres: ['Animation', 'Adventure', 'Fantasy'],
    rating: 'PG',
    imdbScore: 7.9,
    accentColor: '#06b6d4',
    shellColor: '#e4e4e7',
    secondaryColor: '#facc15',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [{ year: 2025, ceremony: 'Oscars', category: 'Best Animated Feature' }],
  },
  {
    id: 'wicked-2024',
    wiki: 'Wicked (2024 film)',
    mediaFormat: 'uhd-4k',
    genres: ['Musical', 'Fantasy', 'Romance'],
    rating: 'PG',
    imdbScore: 7.6,
    accentColor: '#22c55e',
    shellColor: '#141418',
    secondaryColor: '#ec4899',
    whereToWatch: [{ name: 'Peacock', type: 'stream', color: '#09090b' }],
    awards: [
      { year: 2025, ceremony: 'Oscars', category: 'Best Production Design' },
      { year: 2025, ceremony: 'Oscars', category: 'Best Costume Design' },
    ],
  },
  {
    id: 'the-substance',
    wiki: 'The Substance',
    mediaFormat: 'steelbook',
    genres: ['Horror', 'Sci-Fi', 'Drama'],
    rating: 'R',
    imdbScore: 7.4,
    accentColor: '#ec4899',
    shellColor: '#18181b',
    secondaryColor: '#facc15',
    whereToWatch: [{ name: 'MUBI', type: 'stream', color: '#001489' }],
    awards: [{ year: 2025, ceremony: 'Oscars', category: 'Best Makeup and Hairstyling' }],
  },
  {
    id: 'oppenheimer',
    wiki: 'Oppenheimer (film)',
    mediaFormat: 'uhd-4k',
    genres: ['Drama', 'History', 'Thriller'],
    rating: 'R',
    imdbScore: 8.3,
    accentColor: '#ea580c',
    shellColor: '#141418',
    secondaryColor: '#18181b',
    whereToWatch: [
      { name: 'Peacock', type: 'stream', color: '#09090b' },
      { name: 'Prime Video', type: 'rent', color: '#00a8e1' },
    ],
    awards: [
      { year: 2024, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2024, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2024, ceremony: 'Oscars', category: 'Best Actor' },
      { year: 2024, ceremony: 'Oscars', category: 'Best Supporting Actor' },
      { year: 2024, ceremony: 'Oscars', category: 'Best Cinematography' },
      { year: 2024, ceremony: 'Oscars', category: 'Best Film Editing' },
      { year: 2024, ceremony: 'Oscars', category: 'Best Original Score' },
    ],
  },
  {
    id: 'spider-man-across-the-spider-verse',
    wiki: 'Spider-Man: Across the Spider-Verse',
    mediaFormat: 'bluray',
    genres: ['Animation', 'Action', 'Sci-Fi'],
    rating: 'PG',
    imdbScore: 8.5,
    accentColor: '#ef4444',
    shellColor: '#00439c',
    secondaryColor: '#a855f7',
    whereToWatch: [
      { name: 'Netflix', type: 'stream', color: '#e50914' },
      { name: 'Apple TV+', type: 'rent', color: '#18181b' },
    ],
    awards: [],
  },
  {
    id: 'everything-everywhere-all-at-once',
    wiki: 'Everything Everywhere All at Once',
    mediaFormat: 'uhd-4k',
    genres: ['Sci-Fi', 'Action', 'Comedy', 'Drama'],
    rating: 'R',
    imdbScore: 7.8,
    accentColor: '#8b5cf6',
    shellColor: '#141418',
    secondaryColor: '#ec4899',
    whereToWatch: [{ name: 'Paramount+', type: 'stream', color: '#0064ff' }],
    awards: [
      { year: 2023, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2023, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2023, ceremony: 'Oscars', category: 'Best Actress' },
      { year: 2023, ceremony: 'Oscars', category: 'Best Supporting Actor' },
      { year: 2023, ceremony: 'Oscars', category: 'Best Supporting Actress' },
      { year: 2023, ceremony: 'Oscars', category: 'Best Original Screenplay' },
      { year: 2023, ceremony: 'Oscars', category: 'Best Film Editing' },
    ],
  },
  {
    id: 'top-gun-maverick',
    wiki: 'Top Gun: Maverick',
    mediaFormat: 'steelbook',
    genres: ['Action', 'Drama'],
    rating: 'PG-13',
    imdbScore: 8.2,
    accentColor: '#f59e0b',
    shellColor: '#18181b',
    secondaryColor: '#38bdf8',
    whereToWatch: [
      { name: 'Paramount+', type: 'stream', color: '#0064ff' },
      { name: 'Prime Video', type: 'stream', color: '#00a8e1' },
    ],
    awards: [{ year: 2023, ceremony: 'Oscars', category: 'Best Sound' }],
  },
  {
    id: 'the-batman',
    wiki: 'The Batman (film)',
    mediaFormat: 'uhd-4k',
    genres: ['Action', 'Crime', 'Drama'],
    rating: 'PG-13',
    imdbScore: 7.8,
    accentColor: '#dc2626',
    shellColor: '#141418',
    secondaryColor: '#18181b',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [],
  },
  {
    id: 'dune-2021',
    wiki: 'Dune (2021 film)',
    mediaFormat: 'uhd-4k',
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
    rating: 'PG-13',
    imdbScore: 8.0,
    accentColor: '#eab308',
    shellColor: '#141418',
    secondaryColor: '#38bdf8',
    whereToWatch: [
      { name: 'Max', type: 'stream', color: '#002be7' },
      { name: 'Hulu', type: 'stream', color: '#1ce783' },
    ],
    awards: [
      { year: 2022, ceremony: 'Oscars', category: 'Best Original Score' },
      { year: 2022, ceremony: 'Oscars', category: 'Best Cinematography' },
      { year: 2022, ceremony: 'Oscars', category: 'Best Visual Effects' },
      { year: 2022, ceremony: 'Oscars', category: 'Best Sound' },
      { year: 2022, ceremony: 'Oscars', category: 'Best Production Design' },
      { year: 2022, ceremony: 'Oscars', category: 'Best Film Editing' },
    ],
  },

  // 2010s Modern Classics
  {
    id: 'parasite',
    wiki: 'Parasite (2019 film)',
    mediaFormat: 'criterion',
    genres: ['Thriller', 'Drama', 'Comedy'],
    rating: 'R',
    imdbScore: 8.5,
    accentColor: '#16a34a',
    shellColor: '#e4e4e7',
    secondaryColor: '#18181b',
    whereToWatch: [
      { name: 'Max', type: 'stream', color: '#002be7' },
      { name: 'Hulu', type: 'stream', color: '#1ce783' },
    ],
    awards: [
      { year: 2020, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2020, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2020, ceremony: 'Oscars', category: 'Best Original Screenplay' },
      { year: 2020, ceremony: 'Oscars', category: 'Best International Feature' },
      { year: 2019, ceremony: 'Cannes', category: "Palme d'Or", isTopHonor: true },
    ],
  },
  {
    id: 'joker-2019',
    wiki: 'Joker (2019 film)',
    mediaFormat: 'uhd-4k',
    genres: ['Crime', 'Drama', 'Thriller'],
    rating: 'R',
    imdbScore: 8.4,
    accentColor: '#dc2626',
    shellColor: '#141418',
    secondaryColor: '#eab308',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [
      { year: 2020, ceremony: 'Oscars', category: 'Best Actor' },
      { year: 2020, ceremony: 'Oscars', category: 'Best Original Score' },
    ],
  },
  {
    id: 'avengers-endgame',
    wiki: 'Avengers: Endgame',
    mediaFormat: 'steelbook',
    genres: ['Action', 'Sci-Fi', 'Adventure'],
    rating: 'PG-13',
    imdbScore: 8.4,
    accentColor: '#7c3aed',
    shellColor: '#18181b',
    secondaryColor: '#f59e0b',
    whereToWatch: [{ name: 'Disney+', type: 'stream', color: '#113ccf' }],
    awards: [],
  },
  {
    id: 'spider-man-into-the-spider-verse',
    wiki: 'Spider-Man: Into the Spider-Verse',
    mediaFormat: 'bluray',
    genres: ['Animation', 'Action', 'Adventure'],
    rating: 'PG',
    imdbScore: 8.4,
    accentColor: '#ef4444',
    shellColor: '#00439c',
    secondaryColor: '#38bdf8',
    whereToWatch: [{ name: 'Prime Video', type: 'rent', color: '#00a8e1' }],
    awards: [{ year: 2019, ceremony: 'Oscars', category: 'Best Animated Feature' }],
  },
  {
    id: 'blade-runner-2049',
    wiki: 'Blade Runner 2049',
    mediaFormat: 'uhd-4k',
    genres: ['Sci-Fi', 'Mystery', 'Thriller'],
    rating: 'R',
    imdbScore: 8.0,
    accentColor: '#f97316',
    shellColor: '#141418',
    secondaryColor: '#06b6d4',
    whereToWatch: [
      { name: 'Netflix', type: 'stream', color: '#e50914' },
      { name: 'Apple TV+', type: 'rent', color: '#18181b' },
    ],
    awards: [
      { year: 2018, ceremony: 'Oscars', category: 'Best Cinematography' },
      { year: 2018, ceremony: 'Oscars', category: 'Best Visual Effects' },
    ],
  },
  {
    id: 'get-out',
    wiki: 'Get Out',
    mediaFormat: 'bluray',
    genres: ['Horror', 'Mystery', 'Thriller'],
    rating: 'R',
    imdbScore: 7.8,
    accentColor: '#18181b',
    shellColor: '#00439c',
    secondaryColor: '#dc2626',
    whereToWatch: [{ name: 'Peacock', type: 'stream', color: '#09090b' }],
    awards: [{ year: 2018, ceremony: 'Oscars', category: 'Best Original Screenplay' }],
  },
  {
    id: 'la-la-land',
    wiki: 'La La Land',
    mediaFormat: 'steelbook',
    genres: ['Musical', 'Romance', 'Drama'],
    rating: 'PG-13',
    imdbScore: 8.0,
    accentColor: '#7c3aed',
    shellColor: '#18181b',
    secondaryColor: '#facc15',
    whereToWatch: [
      { name: 'Netflix', type: 'stream', color: '#e50914' },
      { name: 'Hulu', type: 'stream', color: '#1ce783' },
    ],
    awards: [
      { year: 2017, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2017, ceremony: 'Oscars', category: 'Best Actress' },
      { year: 2017, ceremony: 'Oscars', category: 'Best Original Score' },
      { year: 2017, ceremony: 'Oscars', category: 'Best Original Song' },
      { year: 2017, ceremony: 'Oscars', category: 'Best Cinematography' },
      { year: 2017, ceremony: 'Oscars', category: 'Best Production Design' },
    ],
  },
  {
    id: 'moonlight-2016',
    wiki: 'Moonlight (2016 film)',
    mediaFormat: 'criterion',
    genres: ['Drama'],
    rating: 'R',
    imdbScore: 7.4,
    accentColor: '#3b82f6',
    shellColor: '#e4e4e7',
    secondaryColor: '#a855f7',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [
      { year: 2017, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2017, ceremony: 'Oscars', category: 'Best Supporting Actor' },
      { year: 2017, ceremony: 'Oscars', category: 'Best Adapted Screenplay' },
    ],
  },
  {
    id: 'mad-max-fury-road',
    wiki: 'Mad Max: Fury Road',
    mediaFormat: 'uhd-4k',
    genres: ['Action', 'Sci-Fi', 'Adventure'],
    rating: 'R',
    imdbScore: 8.1,
    accentColor: '#ea580c',
    shellColor: '#141418',
    secondaryColor: '#38bdf8',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [
      { year: 2016, ceremony: 'Oscars', category: 'Best Film Editing' },
      { year: 2016, ceremony: 'Oscars', category: 'Best Production Design' },
      { year: 2016, ceremony: 'Oscars', category: 'Best Sound' },
      { year: 2016, ceremony: 'Oscars', category: 'Best Costume Design' },
    ],
  },
  {
    id: 'interstellar',
    wiki: 'Interstellar (film)',
    mediaFormat: 'uhd-4k',
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
    rating: 'PG-13',
    imdbScore: 8.7,
    accentColor: '#f59e0b',
    shellColor: '#141418',
    secondaryColor: '#38bdf8',
    whereToWatch: [
      { name: 'Paramount+', type: 'stream', color: '#0064ff' },
      { name: 'Prime Video', type: 'stream', color: '#00a8e1' },
    ],
    awards: [{ year: 2015, ceremony: 'Oscars', category: 'Best Visual Effects' }],
  },
  {
    id: 'whiplash',
    wiki: 'Whiplash (2014 film)',
    mediaFormat: 'bluray',
    genres: ['Drama', 'Musical'],
    rating: 'R',
    imdbScore: 8.5,
    accentColor: '#eab308',
    shellColor: '#00439c',
    secondaryColor: '#18181b',
    whereToWatch: [
      { name: 'Netflix', type: 'stream', color: '#e50914' },
      { name: 'Apple TV+', type: 'rent', color: '#18181b' },
    ],
    awards: [
      { year: 2015, ceremony: 'Oscars', category: 'Best Supporting Actor' },
      { year: 2015, ceremony: 'Oscars', category: 'Best Film Editing' },
      { year: 2015, ceremony: 'Oscars', category: 'Best Sound' },
    ],
  },
  {
    id: 'inception',
    wiki: 'Inception',
    mediaFormat: 'steelbook',
    genres: ['Sci-Fi', 'Action', 'Thriller'],
    rating: 'PG-13',
    imdbScore: 8.8,
    accentColor: '#3b82f6',
    shellColor: '#18181b',
    secondaryColor: '#f97316',
    whereToWatch: [
      { name: 'Max', type: 'stream', color: '#002be7' },
      { name: 'Prime Video', type: 'rent', color: '#00a8e1' },
    ],
    awards: [
      { year: 2011, ceremony: 'Oscars', category: 'Best Cinematography' },
      { year: 2011, ceremony: 'Oscars', category: 'Best Visual Effects' },
      { year: 2011, ceremony: 'Oscars', category: 'Best Sound' },
    ],
  },
  {
    id: 'the-social-network',
    wiki: 'The Social Network',
    mediaFormat: 'bluray',
    genres: ['Drama', 'History'],
    rating: 'PG-13',
    imdbScore: 7.8,
    accentColor: '#2563eb',
    shellColor: '#00439c',
    secondaryColor: '#e4e4e7',
    whereToWatch: [{ name: 'Apple TV+', type: 'rent', color: '#18181b' }],
    awards: [
      { year: 2011, ceremony: 'Oscars', category: 'Best Adapted Screenplay' },
      { year: 2011, ceremony: 'Oscars', category: 'Best Original Score' },
      { year: 2011, ceremony: 'Oscars', category: 'Best Film Editing' },
    ],
  },

  // 2000s Essentials
  {
    id: 'the-dark-knight',
    wiki: 'The Dark Knight',
    mediaFormat: 'uhd-4k',
    genres: ['Action', 'Crime', 'Drama'],
    rating: 'PG-13',
    imdbScore: 9.0,
    accentColor: '#3b82f6',
    shellColor: '#141418',
    secondaryColor: '#f97316',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [
      { year: 2009, ceremony: 'Oscars', category: 'Best Supporting Actor' },
      { year: 2009, ceremony: 'Oscars', category: 'Best Sound' },
    ],
  },
  {
    id: 'no-country-for-old-men',
    wiki: 'No Country for Old Men',
    mediaFormat: 'criterion',
    genres: ['Crime', 'Drama', 'Thriller'],
    rating: 'R',
    imdbScore: 8.2,
    accentColor: '#b91c1c',
    shellColor: '#e4e4e7',
    secondaryColor: '#eab308',
    whereToWatch: [{ name: 'Paramount+', type: 'stream', color: '#0064ff' }],
    awards: [
      { year: 2008, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2008, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2008, ceremony: 'Oscars', category: 'Best Supporting Actor' },
      { year: 2008, ceremony: 'Oscars', category: 'Best Adapted Screenplay' },
    ],
  },
  {
    id: 'there-will-be-blood',
    wiki: 'There Will Be Blood',
    mediaFormat: 'bluray',
    genres: ['Drama', 'History'],
    rating: 'R',
    imdbScore: 8.2,
    accentColor: '#dc2626',
    shellColor: '#00439c',
    secondaryColor: '#18181b',
    whereToWatch: [{ name: 'Paramount+', type: 'stream', color: '#0064ff' }],
    awards: [
      { year: 2008, ceremony: 'Oscars', category: 'Best Actor' },
      { year: 2008, ceremony: 'Oscars', category: 'Best Cinematography' },
    ],
  },
  {
    id: 'the-departed',
    wiki: 'The Departed',
    mediaFormat: 'dvd',
    genres: ['Crime', 'Drama', 'Thriller'],
    rating: 'R',
    imdbScore: 8.5,
    accentColor: '#dc2626',
    shellColor: '#18181b',
    secondaryColor: '#38bdf8',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [
      { year: 2007, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2007, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2007, ceremony: 'Oscars', category: 'Best Adapted Screenplay' },
      { year: 2007, ceremony: 'Oscars', category: 'Best Film Editing' },
    ],
  },
  {
    id: 'lotr-return-of-the-king',
    wiki: 'The Lord of the Rings: The Return of the King',
    mediaFormat: 'steelbook',
    genres: ['Fantasy', 'Adventure', 'Action'],
    rating: 'PG-13',
    imdbScore: 9.0,
    accentColor: '#eab308',
    shellColor: '#18181b',
    secondaryColor: '#15803d',
    whereToWatch: [
      { name: 'Max', type: 'stream', color: '#002be7' },
      { name: 'Prime Video', type: 'stream', color: '#00a8e1' },
    ],
    awards: [
      { year: 2004, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2004, ceremony: 'Oscars', category: 'Best Director' },
      { year: 2004, ceremony: 'Oscars', category: 'Best Original Score' },
      { year: 2004, ceremony: 'Oscars', category: 'Best Visual Effects' },
    ],
  },
  {
    id: 'spirited-away',
    wiki: 'Spirited Away',
    mediaFormat: 'bluray',
    genres: ['Animation', 'Fantasy', 'Adventure'],
    rating: 'PG',
    imdbScore: 8.6,
    accentColor: '#ef4444',
    shellColor: '#00439c',
    secondaryColor: '#38bdf8',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [{ year: 2003, ceremony: 'Oscars', category: 'Best Animated Feature' }],
  },
  {
    id: 'gladiator',
    wiki: 'Gladiator (2000 film)',
    mediaFormat: 'dvd',
    genres: ['Action', 'Drama', 'History'],
    rating: 'R',
    imdbScore: 8.5,
    accentColor: '#f59e0b',
    shellColor: '#18181b',
    secondaryColor: '#b91c1c',
    whereToWatch: [{ name: 'Paramount+', type: 'stream', color: '#0064ff' }],
    awards: [
      { year: 2001, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 2001, ceremony: 'Oscars', category: 'Best Actor' },
      { year: 2001, ceremony: 'Oscars', category: 'Best Visual Effects' },
    ],
  },

  // 1990s Icons (VHS / DVD)
  {
    id: 'the-matrix',
    wiki: 'The Matrix',
    mediaFormat: 'vhs',
    genres: ['Sci-Fi', 'Action'],
    rating: 'R',
    imdbScore: 8.7,
    accentColor: '#22c55e',
    shellColor: '#141418',
    secondaryColor: '#18181b',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [
      { year: 2000, ceremony: 'Oscars', category: 'Best Visual Effects' },
      { year: 2000, ceremony: 'Oscars', category: 'Best Film Editing' },
      { year: 2000, ceremony: 'Oscars', category: 'Best Sound' },
    ],
  },
  {
    id: 'titanic',
    wiki: 'Titanic (1997 film)',
    mediaFormat: 'vhs',
    genres: ['Drama', 'Romance', 'History'],
    rating: 'PG-13',
    imdbScore: 7.9,
    accentColor: '#0ea5e9',
    shellColor: '#18181b',
    secondaryColor: '#f59e0b',
    whereToWatch: [{ name: 'Paramount+', type: 'stream', color: '#0064ff' }],
    awards: [
      { year: 1998, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 1998, ceremony: 'Oscars', category: 'Best Director' },
      { year: 1998, ceremony: 'Oscars', category: 'Best Original Score' },
      { year: 1998, ceremony: 'Oscars', category: 'Best Cinematography' },
    ],
  },
  {
    id: 'pulp-fiction',
    wiki: 'Pulp Fiction',
    mediaFormat: 'vhs',
    genres: ['Crime', 'Drama'],
    rating: 'R',
    imdbScore: 8.9,
    accentColor: '#facc15',
    shellColor: '#18181b',
    secondaryColor: '#dc2626',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [
      { year: 1995, ceremony: 'Oscars', category: 'Best Original Screenplay' },
      { year: 1994, ceremony: 'Cannes', category: "Palme d'Or", isTopHonor: true },
    ],
  },
  {
    id: 'the-shawshank-redemption',
    wiki: 'The Shawshank Redemption',
    mediaFormat: 'dvd',
    genres: ['Drama'],
    rating: 'R',
    imdbScore: 9.3,
    accentColor: '#3b82f6',
    shellColor: '#18181b',
    secondaryColor: '#eab308',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [],
  },
  {
    id: 'jurassic-park',
    wiki: 'Jurassic Park (film)',
    mediaFormat: 'vhs',
    genres: ['Sci-Fi', 'Adventure', 'Action'],
    rating: 'PG-13',
    imdbScore: 8.2,
    accentColor: '#ef4444',
    shellColor: '#141418',
    secondaryColor: '#facc15',
    whereToWatch: [{ name: 'Peacock', type: 'stream', color: '#09090b' }],
    awards: [
      { year: 1994, ceremony: 'Oscars', category: 'Best Visual Effects' },
      { year: 1994, ceremony: 'Oscars', category: 'Best Sound' },
    ],
  },
  {
    id: 'goodfellas',
    wiki: 'Goodfellas',
    mediaFormat: 'dvd',
    genres: ['Crime', 'Drama'],
    rating: 'R',
    imdbScore: 8.7,
    accentColor: '#dc2626',
    shellColor: '#18181b',
    secondaryColor: '#e4e4e7',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [{ year: 1991, ceremony: 'Oscars', category: 'Best Supporting Actor' }],
  },
  {
    id: 'schindlers-list',
    wiki: "Schindler's List",
    mediaFormat: 'criterion',
    genres: ['Drama', 'History'],
    rating: 'R',
    imdbScore: 9.0,
    accentColor: '#dc2626',
    shellColor: '#e4e4e7',
    secondaryColor: '#18181b',
    whereToWatch: [{ name: 'Peacock', type: 'stream', color: '#09090b' }],
    awards: [
      { year: 1994, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 1994, ceremony: 'Oscars', category: 'Best Director' },
      { year: 1994, ceremony: 'Oscars', category: 'Best Original Score' },
      { year: 1994, ceremony: 'Oscars', category: 'Best Cinematography' },
    ],
  },

  // 1970s–1980s All-Time Legends (VHS)
  {
    id: 'back-to-the-future',
    wiki: 'Back to the Future',
    mediaFormat: 'vhs',
    genres: ['Sci-Fi', 'Adventure', 'Comedy'],
    rating: 'PG',
    imdbScore: 8.5,
    accentColor: '#f97316',
    shellColor: '#141418',
    secondaryColor: '#38bdf8',
    whereToWatch: [{ name: 'Peacock', type: 'stream', color: '#09090b' }],
    awards: [{ year: 1986, ceremony: 'Oscars', category: 'Best Sound' }],
  },
  {
    id: 'blade-runner',
    wiki: 'Blade Runner',
    mediaFormat: 'vhs',
    genres: ['Sci-Fi', 'Thriller', 'Drama'],
    rating: 'R',
    imdbScore: 8.1,
    accentColor: '#06b6d4',
    shellColor: '#141418',
    secondaryColor: '#f97316',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [],
  },
  {
    id: 'the-empire-strikes-back',
    wiki: 'The Empire Strikes Back',
    mediaFormat: 'vhs',
    genres: ['Sci-Fi', 'Action', 'Adventure'],
    rating: 'PG',
    imdbScore: 8.7,
    accentColor: '#2563eb',
    shellColor: '#141418',
    secondaryColor: '#ef4444',
    whereToWatch: [{ name: 'Disney+', type: 'stream', color: '#113ccf' }],
    awards: [
      { year: 1981, ceremony: 'Oscars', category: 'Best Sound' },
      { year: 1981, ceremony: 'Oscars', category: 'Best Visual Effects' },
    ],
  },
  {
    id: 'alien-1979',
    wiki: 'Alien (film)',
    mediaFormat: 'vhs',
    genres: ['Horror', 'Sci-Fi'],
    rating: 'R',
    imdbScore: 8.5,
    accentColor: '#22c55e',
    shellColor: '#141418',
    secondaryColor: '#18181b',
    whereToWatch: [{ name: 'Hulu', type: 'stream', color: '#1ce783' }],
    awards: [{ year: 1980, ceremony: 'Oscars', category: 'Best Visual Effects' }],
  },
  {
    id: 'the-godfather',
    wiki: 'The Godfather',
    mediaFormat: 'vhs',
    genres: ['Crime', 'Drama'],
    rating: 'R',
    imdbScore: 9.2,
    accentColor: '#f59e0b',
    shellColor: '#141418',
    secondaryColor: '#dc2626',
    whereToWatch: [{ name: 'Paramount+', type: 'stream', color: '#0064ff' }],
    awards: [
      { year: 1973, ceremony: 'Oscars', category: 'Best Picture', isTopHonor: true },
      { year: 1973, ceremony: 'Oscars', category: 'Best Actor' },
      { year: 1973, ceremony: 'Oscars', category: 'Best Adapted Screenplay' },
    ],
  },
  {
    id: 'akira',
    wiki: 'Akira (1988 film)',
    mediaFormat: 'vhs',
    genres: ['Animation', 'Sci-Fi', 'Action'],
    rating: 'R',
    imdbScore: 8.0,
    accentColor: '#dc2626',
    shellColor: '#18181b',
    secondaryColor: '#facc15',
    whereToWatch: [{ name: 'Hulu', type: 'stream', color: '#1ce783' }],
    awards: [],
  },
  {
    id: 'the-shining',
    wiki: 'The Shining (film)',
    mediaFormat: 'vhs',
    genres: ['Horror', 'Drama'],
    rating: 'R',
    imdbScore: 8.4,
    accentColor: '#facc15',
    shellColor: '#141418',
    secondaryColor: '#dc2626',
    whereToWatch: [{ name: 'Max', type: 'stream', color: '#002be7' }],
    awards: [],
  },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function cleanWikiValue(raw) {
  if (!raw) return ''
  return raw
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

function extractInfoboxField(wikitext, field) {
  const regex = new RegExp(`^\\|\\s*${field}\\s*=\\s*([\\s\\S]*?)(?=\\n\\||\\n\\}\\})`, 'im')
  const match = wikitext.match(regex)
  if (!match) return ''
  return cleanWikiValue(match[1])
}

async function fetchWikiFilm(wikiTitle) {
  const slug = encodeURIComponent(wikiTitle.replace(/ /g, '_'))
  const summaryRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
    headers: { 'User-Agent': 'MovieVault3D/1.0 (https://localhost)' },
  })
  const summary = summaryRes.ok ? await summaryRes.json() : {}

  let director = ''
  let cast = []
  let runtime = ''
  let year = null

  const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${slug}&prop=revisions&rvprop=content&rvslots=main&rvsection=0&format=json&origin=*`
  const apiRes = await fetch(apiUrl, { headers: { 'User-Agent': 'MovieVault3D/1.0' } })
  if (apiRes.ok) {
    const apiJson = await apiRes.json()
    const pages = Object.values(apiJson?.query?.pages || {})
    const wikitext = pages[0]?.revisions?.[0]?.slots?.main?.['*'] || ''
    director = extractInfoboxField(wikitext, 'director').split(',')[0]?.trim() || ''
    const starringRaw = extractInfoboxField(wikitext, 'starring')
    cast = starringRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4)
    const rtRaw = extractInfoboxField(wikitext, 'runtime')
    const rtMatch = rtRaw.match(/(\d{2,3}\s*min(?:utes)?)/i)
    runtime = rtMatch ? rtMatch[1].replace(/minutes/i, 'min') : '120 min'

    const relRaw = wikitext.match(/\|\s*released\s*=([\s\S]*?)(?=\n\||\n\}\})/i)?.[1] || ''
    const yMatch = relRaw.match(/\b(19[5-9]\d|20[012]\d)\b/)
    if (yMatch) year = parseInt(yMatch[1], 10)
  }

  if (!year && summary.extract) {
    const yMatch = summary.extract.match(/\b(19[5-9]\d|20[012]\d)\b/)
    if (yMatch) year = parseInt(yMatch[1], 10)
  }

  const rawCover = summary.thumbnail?.source || summary.originalimage?.source || ''
  const coverUrl = rawCover ? rawCover.split('?')[0] : ''

  return {
    title: (summary.title || wikiTitle).replace(/ \(.*?\)$/, ''),
    description: summary.extract || '',
    coverUrl,
    director: director || 'Acclaimed Director',
    cast,
    runtime: runtime || '120 min',
    year: year || 2020,
    wikiUrl: summary.content_urls?.desktop?.page || '',
  }
}

async function searchYouTube(query, attempt = 0) {
  try {
    const q = encodeURIComponent(query)
    const res = await fetch(`https://www.youtube.com/results?search_query=${q}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+999',
      },
    })
    if (!res.ok) return []
    const html = await res.text()
    const out = []
    const seen = new Set()
    const regex = /"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]{0,600}?"title":\{"runs":\[\{"text":"([^"]+)"\}/g
    let m
    while ((m = regex.exec(html)) !== null && out.length < 3) {
      if (!seen.has(m[1])) {
        seen.add(m[1])
        out.push({ id: m[1], title: m[2] })
      }
    }
    if (out.length === 0) {
      const rawIds = [...new Set([...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map((x) => x[1]))].slice(0, 3)
      for (const id of rawIds) out.push({ id, title: query })
    }
    if (out.length === 0 && attempt < 2) {
      await sleep(2500)
      return searchYouTube(query, attempt + 1)
    }
    return out
  } catch {
    return []
  }
}

async function main() {
  const results = []
  for (let i = 0; i < SEED_MOVIES.length; i++) {
    const seed = SEED_MOVIES[i]
    const cleanTitle = seed.wiki.replace(/ \(.*?\)$/, '')
    const wikiData = await fetchWikiFilm(seed.wiki)
    await sleep(300)
    const trailers = await searchYouTube(`${cleanTitle} ${wikiData.year} official trailer`)
    await sleep(650)
    const osts = await searchYouTube(`${cleanTitle} official soundtrack main theme score`)
    await sleep(650)

    const entry = {
      id: seed.id,
      title: wikiData.title,
      mediaFormat: seed.mediaFormat,
      year: wikiData.year,
      director: wikiData.director,
      cast: wikiData.cast,
      genres: seed.genres,
      runtime: wikiData.runtime,
      rating: seed.rating,
      imdbScore: seed.imdbScore,
      description: wikiData.description,
      coverUrl: wikiData.coverUrl,
      wikiUrl: wikiData.wikiUrl,
      accentColor: seed.accentColor,
      shellColor: seed.shellColor,
      secondaryColor: seed.secondaryColor,
      awards: seed.awards,
      whereToWatch: seed.whereToWatch,
      youtubeTrailerIds: trailers.map((t) => t.id),
      youtubeOstIds: osts.map((o) => o.id),
      youtubeOstTitle: osts[0]?.title || `${wikiData.title} — Original Score`,
    }
    results.push(entry)
    console.log(
      `[${i + 1}/${SEED_MOVIES.length}] ${entry.title} (${entry.year}) | Poster:${
        entry.coverUrl ? 'OK' : 'MISS'
      } | Trailer:${entry.youtubeTrailerIds.length} | OST:${entry.youtubeOstIds.length}`
    )
  }

  const outPath = path.resolve('src/data/onlineMovies.json')
  await fs.writeFile(outPath, JSON.stringify(results, null, 2), 'utf-8')
  console.log(`\nSaved ${results.length} online-enriched movies to ${outPath}`)
}

main()

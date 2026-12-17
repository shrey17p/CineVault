import type { OstTrack } from '../utils/ostEngine'

export type MovieMediaFormat = 'uhd-4k' | 'bluray' | 'dvd' | 'vhs' | 'steelbook' | 'criterion'

export interface MovieAward {
  year: number
  ceremony: 'Oscars' | 'Golden Globes' | 'Cannes' | 'BAFTA'
  category: string
  isTopHonor?: boolean
}

export interface WatchProvider {
  name: string
  type: 'stream' | 'rent'
  color: string
}

export interface MovieItem {
  id: string
  title: string
  mediaFormat: MovieMediaFormat
  year: number
  releaseStatus?: 'latest' | 'upcoming'
  region?: 'hollywood' | 'bollywood' | 'global'
  director: string
  cast: string[]
  genres: string[]
  runtime: string
  rating: string
  imdbScore: number
  description: string
  coverUrl?: string
  wikiUrl?: string
  accentColor: string
  shellColor: string
  secondaryColor: string
  awards?: MovieAward[]
  whereToWatch: WatchProvider[]
  youtubeTrailerIds?: string[]
  youtubeOstIds?: string[]
  youtubeOstTitle?: string
  ost: OstTrack
}

export interface Card {
  id: string
  source: string
  title: string
  url: string
  narration?: string
  summary?: string
  spark?: string
  tags?: string[]
  raw: string
  collected_at: string
  processed: boolean
}

export type View = { page: 'feed' } | { page: 'detail'; card: Card }

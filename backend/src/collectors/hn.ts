import axios from 'axios'
import { insertCard } from '../db/database'

const BASE = 'https://hacker-news.firebaseio.com/v0'

interface HNItem {
  id: number
  title: string
  url?: string
  text?: string
  score: number
  type: string
}

export async function collectHN(limit = 20): Promise<number> {
  const { data: ids } = await axios.get<number[]>(`${BASE}/topstories.json`)
  let inserted = 0

  for (const id of ids.slice(0, limit)) {
    const { data: item } = await axios.get<HNItem>(`${BASE}/item/${id}.json`)
    if (!item || item.type !== 'story' || !item.title) continue

    const url = item.url ?? `https://news.ycombinator.com/item?id=${item.id}`
    const ok = insertCard({
      id: `hn-${id}`,
      source: 'hackernews',
      title: item.title,
      url,
      raw: item.text ?? item.title,
      collected_at: new Date().toISOString(),
    })
    if (ok) inserted++
  }

  return inserted
}

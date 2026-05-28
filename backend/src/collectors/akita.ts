import axios from 'axios'
import { parseStringPromise } from 'xml2js'
import { insertCard } from '../db/database'

export async function collectAkita(limit = 10): Promise<number> {
  const { data: xml } = await axios.get('https://www.akitaonrails.com/index.xml', {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  })

  const parsed = await parseStringPromise(xml)
  const items = parsed?.rss?.channel?.[0]?.item ?? []
  let inserted = 0

  for (const item of items.slice(0, limit)) {
    const url = item.link?.[0]?.trim()
    if (!url) continue

    const title = item.title?.[0] ?? 'Sem título'
    const raw = item.description?.[0]?.replace(/<[^>]*>/g, '').slice(0, 800) ?? ''

    const ok = insertCard({
      id: `akita-${Buffer.from(url).toString('base64').slice(0, 20)}`,
      source: 'akita',
      title,
      url,
      raw,
      collected_at: new Date().toISOString(),
    })
    if (ok) inserted++
  }

  return inserted
}

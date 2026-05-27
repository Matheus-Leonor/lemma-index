import axios from 'axios'
import * as cheerio from 'cheerio'
import { insertCard } from '../db/database'

export async function collectGithubTrending(limit = 10): Promise<number> {
  const { data: html } = await axios.get('https://github.com/trending', {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  })

  const $ = cheerio.load(html)
  let inserted = 0

  $('article.Box-row').slice(0, limit).each((_, el) => {
    const repoPath = $(el).find('h2 a').attr('href')?.trim()
    if (!repoPath) return

    const title = repoPath.slice(1)
    const description = $(el).find('p').text().trim() || 'Sem descrição'
    const stars = $(el).find('[aria-label*="star"]').text().trim()
    const language = $(el).find('[itemprop="programmingLanguage"]').text().trim()
    const raw = `${description}${language ? ` | Linguagem: ${language}` : ''}${stars ? ` | Stars hoje: ${stars}` : ''}`

    const ok = insertCard({
      id: `github-${repoPath.replace(/\//g, '-').slice(1)}`,
      source: 'github',
      title,
      url: `https://github.com${repoPath}`,
      raw,
      collected_at: new Date().toISOString(),
    })
    if (ok) inserted++
  })

  return inserted
}

import fs from 'fs'
import path from 'path'

const DB_PATH = path.join(__dirname, '../../data/db.json')

export interface Card {
  id: string
  source: string
  title: string
  url: string
  narration?: string
  summary?: string  // legacy
  spark?: string
  tags?: string[]
  raw: string
  collected_at: string
  processed: boolean
}

export interface Overview {
  text: string
  generated_at: string
}

interface DB {
  cards: Card[]
  settings: Record<string, string>
  overview?: Overview
}

function load(): DB {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
  if (!fs.existsSync(DB_PATH)) {
    const initial: DB = { cards: [], settings: { provider: 'claude' } }
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2))
    return initial
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'))
}

function save(db: DB): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2))
}

export function getCards(filters?: { source?: string; processed?: boolean }): Card[] {
  const db = load()
  let cards = db.cards
  if (filters?.source) cards = cards.filter(c => c.source === filters.source)
  if (filters?.processed !== undefined) cards = cards.filter(c => c.processed === filters.processed)
  return cards.sort((a, b) => b.collected_at.localeCompare(a.collected_at)).slice(0, 100)
}

export function getCard(id: string): Card | undefined {
  return load().cards.find(c => c.id === id)
}

export function insertCard(card: Omit<Card, 'processed'>): boolean {
  const db = load()
  if (db.cards.find(c => c.id === card.id)) return false
  db.cards.push({ ...card, processed: false })
  save(db)
  return true
}

export function updateCard(id: string, patch: Partial<Card>): void {
  const db = load()
  const idx = db.cards.findIndex(c => c.id === id)
  if (idx === -1) return
  db.cards[idx] = { ...db.cards[idx], ...patch }
  save(db)
}

export function getPendingCards(): Card[] {
  return load().cards.filter(c => !c.processed)
}

export function getSetting(key: string): string | undefined {
  return load().settings[key]
}

export function setSetting(key: string, value: string): void {
  const db = load()
  db.settings[key] = value
  save(db)
}

export function getOverview(): Overview | undefined {
  return load().overview
}

export function saveOverview(overview: Overview): void {
  const db = load()
  db.overview = overview
  save(db)
}

// Reseta cards processados no formato antigo (summary, sem narration/tags) para serem reprocessados
export function migrateResetLegacyCards(): number {
  const db = load()
  let count = 0
  for (const card of db.cards) {
    if (card.processed && !card.narration && (!card.tags || card.tags.length === 0)) {
      card.processed = false
      count++
    }
  }
  if (count > 0) save(db)
  return count
}

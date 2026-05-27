import express from 'express'
import cors from 'cors'
import routes from './api/routes'
import { migrateResetLegacyCards } from './db/database'

const app = express()
const PORT = process.env.PORT ?? 3001

app.use(cors())
app.use(express.json())
app.use('/api', routes)

app.listen(PORT, () => {
  console.log(`Fábrica de Ideias backend rodando em http://localhost:${PORT}`)
  const reset = migrateResetLegacyCards()
  if (reset > 0) console.log(`Migration: ${reset} cards resetados para reprocessamento (formato legado)`)

  // Processa pendentes em background ao iniciar
  setImmediate(async () => {
    const { getPendingCards, updateCard } = await import('./db/database')
    const { processCard } = await import('./processor/cli')
    const pending = getPendingCards()
    if (pending.length === 0) return
    console.log(`Processando ${pending.length} cards pendentes em background...`)
    for (const card of pending) {
      try {
        const result = await processCard({ title: card.title, url: card.url, raw: card.raw })
        updateCard(card.id, { ...result, processed: true })
        console.log(`[ok] ${card.id}`)
      } catch (e: any) {
        console.log(`[err] ${card.id}: ${e.message}`)
      }
    }
    console.log('Processamento background concluído.')
  })
})

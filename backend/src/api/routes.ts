import { Router, Request, Response } from 'express'
import { getCards, getCard, updateCard, getPendingCards, getOverview, saveOverview } from '../db/database'
import { getProvider, setProvider, listProviders, processCard, generateOverview } from '../processor/cli'
import { collectHN } from '../collectors/hn'
import { collectGithubTrending } from '../collectors/github-trending'
import { collectAkita } from '../collectors/akita'

const router = Router()

router.get('/cards', (req: Request, res: Response) => {
  const { source, processed } = req.query
  const cards = getCards({
    source: source as string | undefined,
    processed: processed !== undefined ? processed === '1' : undefined,
  })
  res.json(cards)
})

router.post('/collect', async (req: Request, res: Response) => {
  try {
    const results = await Promise.allSettled([
      collectHN(),
      collectGithubTrending(),
      collectAkita(),
    ])
    const labels = ['hackernews', 'github', 'akita'] as const
    const inserted = {} as Record<(typeof labels)[number], number>
    labels.forEach((label, i) => {
      const r = results[i]
      if (r.status === 'fulfilled') {
        inserted[label] = r.value
      } else {
        inserted[label] = 0
        console.error(`[collect] ${label} falhou:`, r.reason?.message ?? r.reason)
      }
    })
    const total = inserted.hackernews + inserted.github + inserted.akita
    res.json({ inserted, total })

    // Processa pendentes em background sem bloquear a resposta
    if (total > 0 || getPendingCards().length > 0) {
      setImmediate(async () => {
        const pending = getPendingCards()
        for (const card of pending) {
          try {
            const result = await processCard({ title: card.title, url: card.url, raw: card.raw })
            updateCard(card.id, { ...result, processed: true })
          } catch { /* segue */ }
        }
        // Gera overview após todo o batch processar
        const allCards = getCards()
        const text = await generateOverview(allCards).catch(() => '')
        if (text) saveOverview({ text, generated_at: new Date().toISOString() })
      })
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/cards/:id/process', async (req: Request, res: Response) => {
  const card = getCard(req.params.id)
  if (!card) return res.status(404).json({ error: 'Card não encontrado' })

  try {
    const result = await processCard({ title: card.title, url: card.url, raw: card.raw })
    updateCard(card.id, { ...result, processed: true })
    res.json({ ...card, ...result, processed: true })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/process-all', async (req: Request, res: Response) => {
  const cards = getPendingCards()

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')

  let done = 0
  for (const card of cards) {
    try {
      const result = await processCard({ title: card.title, url: card.url, raw: card.raw })
      updateCard(card.id, { ...result, processed: true })
      done++
      res.write(`data: ${JSON.stringify({ done, total: cards.length, cardId: card.id })}\n\n`)
    } catch (err: any) {
      res.write(`data: ${JSON.stringify({ error: err.message, cardId: card.id })}\n\n`)
    }
  }

  res.write(`data: ${JSON.stringify({ finished: true, done, total: cards.length })}\n\n`)
  res.end()
})


router.get('/overview', (_req: Request, res: Response) => {
  const overview = getOverview()
  if (!overview) return res.json(null)
  res.json(overview)
})

router.post('/overview/generate', async (_req: Request, res: Response) => {
  const cards = getCards()
  const text = await generateOverview(cards).catch((e: any) => { throw e })
  if (!text) return res.status(500).json({ error: 'Overview vazio' })
  const overview = { text, generated_at: new Date().toISOString() }
  saveOverview(overview)
  res.json(overview)
})

router.get('/settings/provider', (req: Request, res: Response) => {
  res.json({ provider: getProvider(), available: listProviders() })
})

router.put('/settings/provider', (req: Request, res: Response) => {
  try {
    setProvider(req.body.provider)
    res.json({ provider: req.body.provider })
  } catch (err: any) {
    res.status(400).json({ error: err.message })
  }
})

export default router

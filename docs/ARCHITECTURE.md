# Arquitetura — Lemma Index

Estado atual do sistema (maio 2026).

---

## Stack

| Camada | Tecnologia |
|--------|------------|
| Backend | Node.js 24 + TypeScript + Express, porta 3001 |
| Frontend | React 18 + TypeScript + Vite, porta 5173 |
| Banco de dados | JSON flat file (`backend/data/db.json`) |
| IA | Claude CLI via `spawn` (`claude --dangerously-skip-permissions -p "..."`) |
| UI Icons | Material Icons Round (Google web font, classe `.mi`) |

> **Por que JSON e não SQLite?** `better-sqlite3` falha em compilar módulos nativos no Node 24.
> A decisão foi usar `fs.readFileSync/writeFileSync` com parse JSON — suficiente para o volume atual.

---

## Estrutura de Pastas

```
lemma-index/
├── backend/
│   └── src/
│       ├── api/
│       │   └── routes.ts          # Todos os endpoints REST
│       ├── collectors/
│       │   ├── hn.ts              # Hacker News API pública
│       │   ├── github-trending.ts # Scraping GitHub Trending
│       │   └── akita.ts           # RSS AkitaOnRails
│       ├── db/
│       │   └── database.ts        # CRUD + migração de cards legados
│       ├── processor/
│       │   └── cli.ts             # Integração com Claude/Codex CLI
│       └── index.ts               # Bootstrap: Express + migrações + auto-process
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── Sidebar.tsx        # Nav lateral (colapsável)
│       │   ├── FeedCard.tsx       # Card individual no feed
│       │   ├── PinnedPanel.tsx    # Painel de cards fixados
│       │   └── Header.tsx
│       ├── pages/
│       │   ├── FeedPage.tsx       # Feed principal com lazy load
│       │   └── DetailPage.tsx     # Detalhe: narração + Benchmark
│       ├── categories.ts          # Taxonomia fixa de categorias + TAG_MAP
│       └── types.ts               # Interface Card (frontend)
└── docs/
```

---

## Fluxo Principal

```
1. Auto-collect (página carrega, cooldown 10 min via localStorage)
       ↓
2. POST /api/collect
   → collectHN() + collectGithubTrending() + collectAkita() em paralelo
   → insere cards novos (dedup por id) no db.json
   → responde HTTP imediatamente
       ↓
3. Background (setImmediate após resposta)
   → para cada card pendente: processCard() via Claude CLI
   → salva narration + tags + spark no db.json
       ↓
4. Frontend polling (4s enquanto pending > 0)
   → fetchCards() atualiza o estado React
   → cards processados sobem no feed
```

---

## Interface Card

```typescript
interface Card {
  id: string           // hash único por URL/título
  source: string       // 'hackernews' | 'github' | 'akita'
  title: string
  url: string
  narration?: string   // análise markdown gerada pela IA (4-5 parágrafos)
  summary?: string     // legacy — campo antigo, ignorado na UI
  spark?: string       // Benchmark: comparação + diferencial + ideia concreta
  tags?: string[]      // 1-3 itens da taxonomia fixa (ver abaixo)
  raw: string          // conteúdo bruto para o prompt
  collected_at: string // ISO timestamp
  processed: boolean
}
```

---

## Taxonomia de Categorias

10 categorias fixas. A IA deve retornar apenas ids desta lista:

```
ia | cloud | tools | seguranca | algoritmos | apis | mcp | devops | open-source | linguagens
```

`categories.ts` tem um `TAG_MAP` que mapeia tags específicas da IA para estas categorias,
garantindo que cards processados com tags antigas sejam filtráveis sem reprocessamento.

---

## Endpoints REST

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/cards` | Lista cards (query: `source`, `processed`) |
| POST | `/api/collect` | Coleta novas notícias e dispara processamento em background |
| POST | `/api/cards/:id/process` | Processa um card específico |
| POST | `/api/process-all` | SSE: processa todos os pendentes com progresso |
| GET | `/api/settings/provider` | Retorna provider ativo (`claude` ou `codex`) |
| PUT | `/api/settings/provider` | Troca o provider de IA |

---

## Processamento via CLI

```typescript
// cli.ts — spawn assíncrono para não bloquear o event loop
const child = spawn('claude', ['--dangerously-skip-permissions', '-p', prompt])
// timeout: 90s por card
// output: JSON com { narration, tags, spark }
```

> **Por que CLI e não API direta?** Reutiliza a subscription do Claude Code — sem custo adicional.
> Provider pode ser trocado para `codex` (OpenAI Codex CLI) via settings.

---

## Detalhes de Implementação

- **Dedup de cards**: `insertCard` retorna `false` se o id já existe — sem duplicatas
- **Migração de legados**: `migrateResetLegacyCards()` no startup reseta cards com `processed=true`
  mas sem `narration` nem `tags` (formato antigo com campo `summary`)
- **Lazy load**: IntersectionObserver no sentinel div do feed, 15 cards por vez
- **Interleave de fontes**: `interleaveSources()` alterna HN/GitHub/Akita no feed "Todos"
- **Tema**: dark por padrão (`:root`), light via `[data-theme="light"]`, toggle no Header
- **Pinned**: `localStorage` com chave `fabrica_pinned`, painel à direita do feed

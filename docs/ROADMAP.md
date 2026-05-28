# Roadmap — Lemma Index

---

## Implementado

- [x] Coleta: Hacker News, GitHub Trending, AkitaOnRails (RSS)
- [x] Processamento IA: narração técnica (4-5 parágrafos), tags de categoria, spark/Benchmark
- [x] Feed com lazy load (15 cards/vez), interleave de fontes, cards processados primeiro
- [x] Filtro por categoria (tag bar fixa, single-line, 10 categorias)
- [x] Auto-collect no page load (cooldown 10 min)
- [x] Polling automático enquanto há cards pendentes
- [x] Sidebar colapsável (icon-only)
- [x] Detail page: narração completa com ReactMarkdown, seção Benchmark
- [x] Pinned panel (localStorage)
- [x] Tema dark/light
- [x] Provider switchável: Claude CLI ↔ Codex CLI
- [x] Migração de cards legados (formato antigo com `summary` sem `narration`)

---

## Backlog

### Daily Briefing ⭐
**O que é:** seção fixa no topo do feed, gerada uma vez por sessão de coleta, que responde
"o que está acontecendo no tech hoje?" em um parágrafo — visão agregada de todos os cards.

**Implementação:**
- Novo campo `overview?: string` + `overview_at?: string` no `db.json` (settings)
- Função `generateOverview(cards)` em `cli.ts` — prompt recebe títulos + tags + sparks
- Gerado ao final do batch de processamento (quando todos os cards estão `processed: true`)
- Endpoint `GET /api/overview`
- Componente `OverviewCard` no topo do feed, acima da tag bar, colapsável

---

### Pesquisar / Deep Research
**O que é:** seção no DetailPage para pesquisar mais sobre o tema da matéria e elaborar
uma ideia de projeto. O usuário pode digitar uma pergunta ou só clicar em "Pesquisar" —
a IA usa o contexto do card + a query para retornar uma análise aprofundada focada em
ideação: referências similares, oportunidades de mercado, abordagens técnicas.

**Diferença do Benchmark/spark:** o spark é gerado automaticamente no processamento.
O Pesquisar é interativo — o usuário guia a direção ("quero focar na parte de X",
"como isso se compara a Y?").

**Implementação:**
- Input + botão "Pesquisar" na seção de Benchmark do `DetailPage`
- Endpoint `POST /api/cards/:id/research` — recebe `{ query: string }`
- Prompt combina: narração do card + spark + query do usuário
- Claude usa ferramentas de web search se disponíveis (`--dangerously-skip-permissions` habilita)
- Resultado renderizado com `ReactMarkdown` abaixo do spark, substituído a cada pesquisa
- Não persiste no `db.json` — é efêmero, só na sessão

---

### Novas Fontes

#### DEV.to / Forem
- API pública, sem autenticação
- `GET https://dev.to/api/articles?top=7&per_page=20`
- Arquivo: `backend/src/collectors/devto.ts`
- Foco: tutoriais, opiniões da comunidade dev

#### Reddit
- OAuth app (gratuito) — client_id + client_secret em `.env`
- Subreddits: `r/programming`, `r/webdev`, `r/MachineLearning`, `r/rust`, `r/golang`
- `GET /r/programming/hot.json`
- Arquivo: `backend/src/collectors/reddit.ts`
- Foco: discussões — complementa HN

#### Product Hunt
- API GraphQL — requer chave gratuita em `producthunt.com/v2/oauth`
- Posts do dia com votos, tagline, tech stack
- Arquivo: `backend/src/collectors/producthunt.ts`
- Foco: lançamentos — o que está sendo construído agora

---

### Desenvolver Ideia
**O que é:** botão na seção Benchmark da DetailPage que expande o spark em um project brief
completo gerado on-demand pela IA.

**Estrutura do brief:**
1. Problema — que dor resolve, para quem
2. Stack sugerida — linguagem, framework, infra, por quê
3. MVP Scope — o mínimo viável em bullets
4. Ângulo de monetização — SaaS, open-core, freelance, OSS

**Implementação:**
- Novo campo `brief?: string` na interface `Card`
- Endpoint `POST /api/cards/:id/develop` — chama `runPrompt` com contexto do card
- Resultado cacheado no `db.json` — não reprocessa se já tiver `brief`
- Estado local `loadingBrief` no `DetailPage`, renderiza com `ReactMarkdown`
- UX: botão "Desenvolver ideia →" → spinner → brief inline → botão some

---

## Ideias Futuras

- App Android (Kotlin) — o objetivo original do projeto
- Cloudflare Tunnel para acesso externo
- Notificações push de novidades
- Board de ideias salvas (além de pinned)
- YouTube collector (Lucas Montano, Mano Devyn via YouTube Data API)
- Nome definitivo para o projeto (ainda pendente)

# Lemma Index

> Daily digest de tecnologia que vira faísca de projetos.

---

## A Dor

Manter-se atualizado em tecnologia exige abrir 5, 6, 7 lugares diferentes todo dia:
blog do Akita, YouTube do Lucas Montano, Mano Devyn, GitHub Trending, HN, Twitter...
É trabalho manual, fragmentado, e fácil de largar quando o tempo aperta.

## A Solução

Um sistema que faz esse trabalho por você, roda no seu PC 24/7, e entrega no celular:
**cards resumidos com o que há de novo — e uma faísca de ideia de projeto em cada um.**

---

## Conceito Central

Não é só um leitor de feeds. É um parceiro de inspiração.

Cada card entrega:
- O que aconteceu (resumo em 2-3 linhas)
- Por que importa para um desenvolvedor
- Uma ideia de projeto que isso poderia inspirar
- O link original para quem quiser se aprofundar

---

## Fontes (v1)

| Fonte | Método | Frequência |
|-------|--------|------------|
| AkitaOnRails blog | RSS | Diário |
| YouTube (Lucas Montano, Mano Devyn) | YouTube Data API | Diário |
| GitHub Trending | Scraping simples | Diário |
| Hacker News | API pública | A cada 2h |
| Twitter/X (contas selecionadas) | Playwright | A cada 1h |
| Anthropic / Claude Code releases | RSS + GitHub | Diário |

---

## Arquitetura

```
PC (24/7)
├── Coletores por fonte (Node.js)
│   ├── RSS collector (Akita, Anthropic)
│   ├── YouTube collector (Data API)
│   ├── HN collector (API pública)
│   ├── GitHub Trending scraper
│   └── Twitter collector (Playwright)
├── Processador Claude API
│   ├── Resumo do conteúdo
│   └── Geração do "spark" (ideia de projeto)
├── SQLite (persistência)
└── REST API

Cloudflare Tunnel (acesso fora de casa, gratuito)

Android App (Kotlin)
├── Feed de cards
├── Notificação de novidades
├── Salvar para depois
└── Abrir link original
```

---

## Features MVP

- [ ] Coletar HN + GitHub Trending (sem auth, mais simples)
- [ ] Processar com Claude API → resumo + spark
- [ ] REST API expondo os cards
- [ ] App Android básico: lista de cards + link
- [ ] Notificação diária

## Features v2

- [ ] Twitter/X via Playwright
- [ ] YouTube via Data API
- [ ] AkitaOnRails via RSS
- [ ] Cloudflare Tunnel para acesso externo
- [ ] Filtro por tag/interesse
- [ ] "Salvar ideia" — board de projetos potenciais

---

## Inspirações

- **Willian's AI Jira** — Jira com terminal embutido onde você escolhe o modelo de IA para cada tarefa. Ideia sensacional de ferramenta própria que resolve dor real.
- A ideia de que toda novidade tech pode virar um projeto seu.

---

## Status

**Fase:** Brainstorm  
**Próximo passo:** Definir stack e iniciar MVP do backend (HN + GitHub Trending primeiro)

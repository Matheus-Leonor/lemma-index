import { spawn } from 'child_process'
import { getSetting, setSetting } from '../db/database'

export function getProvider(): string {
  return getSetting('provider') ?? 'claude'
}

export function setProvider(provider: string): void {
  const valid = ['claude', 'codex']
  if (!valid.includes(provider)) throw new Error(`Provider desconhecido: ${provider}`)
  setSetting('provider', provider)
}

export function listProviders(): string[] {
  return ['claude', 'codex']
}

function runPrompt(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const provider = getProvider()
    const args = provider === 'claude'
      ? ['--dangerously-skip-permissions', '-p', prompt]
      : [prompt]
    const cmd = provider === 'claude' ? 'claude' : 'codex'

    const child = spawn(cmd, args, { windowsHide: true })

    let stdout = ''
    let stderr = ''

    child.stdout.on('data', (d: Buffer) => { stdout += d.toString('utf-8') })
    child.stderr.on('data', (d: Buffer) => { stderr += d.toString('utf-8') })

    const timer = setTimeout(() => {
      child.kill()
      reject(new Error('timeout após 90s'))
    }, 90000)

    child.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0 && code !== null) reject(new Error(stderr.slice(0, 300) || `exit ${code}`))
      else resolve(stdout.trim())
    })

    child.on('error', (e) => { clearTimeout(timer); reject(e) })
  })
}

export async function processCard(card: { title: string; url: string; raw: string }): Promise<{ narration: string; tags: string[]; spark: string }> {
  const prompt = `Você é um analista tech sênior brasileiro escrevendo para desenvolvedores. Analise o conteúdo abaixo e responda em JSON com 3 campos:

- narration: análise completa em markdown (4-5 parágrafos). Cubra obrigatoriamente:
  1. O que é — objetivo real, contexto, quem criou e por quê
  2. Por que está em alta agora — o que aconteceu ou mudou para isso virar trending
  3. Stack e arquitetura — linguagens, frameworks, dependências principais, como funciona por dentro
  4. É tendência ou one-hit? — parte de um movimento maior? Vai durar? Concorrentes diretos?
  5. O que isso muda — impacto prático para devs, o que isso abre de possibilidades
  Sem título. Use **negrito** para termos técnicos. Seja direto e opinativo.

- tags: 3-6 tags em inglês lowercase, específicas (ex: ["python", "llm", "video-generation", "automation"])

- spark: benchmark e ideia — 3-4 linhas: compare com projetos similares, aponte o diferencial real, depois sugira uma ideia de projeto concreta inspirada nisso

Título: ${card.title}
Conteúdo: ${card.raw.slice(0, 1200)}

Responda APENAS com JSON válido, sem markdown externo: {"narration": "...", "tags": [...], "spark": "..."}`

  const output = await runPrompt(prompt)

  try {
    const jsonMatch = output.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('JSON não encontrado')
    const parsed = JSON.parse(jsonMatch[0])
    return {
      narration: parsed.narration ?? '',
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      spark: parsed.spark ?? '',
    }
  } catch {
    return { narration: output.slice(0, 800), tags: [], spark: '' }
  }
}

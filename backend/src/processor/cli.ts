import { spawn } from 'child_process'
import { getSetting, setSetting } from '../db/database'
import type { Card } from '../db/database'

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
    const isWin = process.platform === 'win32'

    // claude: passa via -p arg (funciona sem shell porque é exe nativo)
    // codex: usa `codex exec -` e envia o prompt via stdin (evita problema de quoting no Windows)
    const isClaude = provider === 'claude'
    const cmd = isClaude ? 'claude' : (isWin ? 'codex.cmd' : 'codex')
    const args = isClaude ? ['--dangerously-skip-permissions', '-p', prompt] : ['exec', '-']

    const child = spawn(cmd, args, { windowsHide: true, shell: !isClaude && isWin })
    let stdout = '', stderr = ''

    child.stdout.on('data', (d: Buffer) => { stdout += d.toString('utf-8') })
    child.stderr.on('data', (d: Buffer) => { stderr += d.toString('utf-8') })

    if (!isClaude) {
      child.stdin.write(prompt)
      child.stdin.end()
    }

    const timer = setTimeout(() => { child.kill(); reject(new Error('timeout 90s')) }, 90000)

    child.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0 && code !== null) reject(new Error(stderr.slice(0, 300) || `exit ${code}`))
      else resolve(stdout.trim())
    })

    child.on('error', (e) => { clearTimeout(timer); reject(e) })
  })
}

export async function processCard(card: { title: string; url: string; raw: string }): Promise<{ narration: string; tags: string[]; spark: string }> {
  const CATEGORIES = ['ia', 'cloud', 'tools', 'seguranca', 'algoritmos', 'apis', 'mcp', 'devops', 'open-source', 'linguagens']

  const prompt = `Voce e um analista tech senior brasileiro escrevendo para desenvolvedores. Analise o conteudo e responda APENAS com JSON valido.

Campos obrigatorios:
- narration: analise em markdown (4-5 paragrafos) cobrindo: (1) o que e e contexto, (2) por que esta em alta agora, (3) stack e arquitetura tecnica, (4) e tendencia ou one-hit?, (5) impacto pratico para devs. Use **negrito** para termos tecnicos.
- tags: array com 1-3 itens EXATAMENTE do conjunto: ${JSON.stringify(CATEGORIES)}
- spark: 3-4 linhas comparando com projetos similares, apontando diferencial, sugerindo ideia concreta

Titulo: ${card.title}
Conteudo: ${card.raw.slice(0, 1200)}

Responda: {"narration":"...","tags":[...],"spark":"..."}`

  const output = await runPrompt(prompt)

  try {
    const jsonMatch = output.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('JSON nao encontrado')
    const parsed = JSON.parse(jsonMatch[0])
    return {
      narration: parsed.narration ?? '',
      tags: Array.isArray(parsed.tags) ? parsed.tags.filter((t: string) => CATEGORIES.includes(t)) : [],
      spark: parsed.spark ?? '',
    }
  } catch {
    return { narration: output.slice(0, 800), tags: [], spark: '' }
  }
}

export async function generateOverview(cards: Card[]): Promise<string> {
  const processed = cards.filter(c => c.processed)
  if (processed.length === 0) return ''

  const lines = processed.map(c =>
    `- ${c.title}${c.tags?.length ? ` [${c.tags.join(', ')}]` : ''}${c.spark ? ` | spark: ${c.spark.slice(0, 120)}` : ''}`
  ).join('\n')

  const prompt = `Voce e um analista tech senior brasileiro. Com base nos ${processed.length} cards coletados hoje, escreva um panorama do dia em tech em 3-4 frases diretas. Identifique: tema dominante, stacks em destaque, discussao mais quente, e algo que um dev deveria notar. Sem markdown, sem bullets, texto corrido.

Cards:
${lines.slice(0, 3000)}

Panorama:`

  try {
    return await runPrompt(prompt)
  } catch {
    return ''
  }
}
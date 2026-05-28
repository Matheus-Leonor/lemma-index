export const CATEGORIES = [
  { id: 'ia',          label: 'IA' },
  { id: 'cloud',       label: 'Cloud' },
  { id: 'tools',       label: 'Tools' },
  { id: 'seguranca',   label: 'Segurança' },
  { id: 'algoritmos',  label: 'Algoritmos' },
  { id: 'apis',        label: 'APIs' },
  { id: 'mcp',         label: 'MCP' },
  { id: 'devops',      label: 'DevOps' },
  { id: 'open-source', label: 'Open Source' },
  { id: 'linguagens',  label: 'Linguagens' },
]

// Mapeia tags específicas geradas pela IA para as categorias fixas
const TAG_MAP: Record<string, string> = {
  // IA
  llm: 'ia', ai: 'ia', ml: 'ia', 'machine-learning': 'ia',
  'ai-agents': 'ia', 'llm-tooling': 'ia', 'prompt-engineering': 'ia',
  'foundation-model': 'ia', transformer: 'ia', 'fine-tuning': 'ia',
  quantization: 'ia', 'model-compression': 'ia', 'ai-safety': 'ia',
  rlhf: 'ia', 'ai-tooling': 'ia', 'multi-agent': 'ia',
  'ai-orchestration': 'ia', 'llm-agents': 'ia', 'ai-native': 'ia',
  'uncensored-models': 'ia', 'tiny-models': 'ia', anthropic: 'ia',
  claude: 'ia', 'agentic-ai': 'ia', 'knowledge-graph': 'ia',
  'ai-slop': 'ia', 'domain-specific-ai': 'ia',
  // MCP
  mcp: 'mcp', 'agent-harness': 'mcp', agentskills: 'mcp',
  'llm-tools': 'mcp', 'tool-use': 'mcp',
  // Cloud
  cloud: 'cloud', cloudflare: 'cloud', serverless: 'cloud',
  'edge-computing': 'cloud', workers: 'cloud', 'edge-inference': 'cloud',
  'platform-reliability': 'cloud', infra: 'cloud',
  // Tools
  'developer-tools': 'tools', devtools: 'tools', 'developer-experience': 'tools',
  'developer-productivity': 'tools', 'code-understanding': 'tools',
  'code-visualization': 'tools', 'developer-tooling': 'tools',
  'writing-tools': 'tools', 'text-humanization': 'tools',
  'knowledge-work': 'tools', 'creative-coding': 'tools',
  automation: 'tools', shell: 'tools', cli: 'tools', ide: 'tools',
  // Linguagens
  javascript: 'linguagens', typescript: 'linguagens', python: 'linguagens',
  rust: 'linguagens', go: 'linguagens', webassembly: 'linguagens',
  miniscript: 'linguagens', 'fantasy-console': 'linguagens',
  // Segurança
  cybersecurity: 'seguranca', security: 'seguranca', 'mitre-attack': 'seguranca',
  'incident-response': 'seguranca', vulnerability: 'seguranca',
  // Algoritmos
  raft: 'algoritmos', 'consensus-algorithms': 'algoritmos',
  'distributed-systems': 'algoritmos', 'database-internals': 'algoritmos',
  'time-series': 'algoritmos', 'quantitative-trading': 'algoritmos',
  finance: 'algoritmos',
  // APIs
  api: 'apis', graphql: 'apis', nestjs: 'apis', plugins: 'apis',
  // DevOps
  devops: 'devops', git: 'devops', github: 'devops', 'ci-cd': 'devops',
  // Open Source
  'open-source': 'open-source', 'indie-dev': 'open-source',
  'retro-computing': 'open-source', education: 'open-source',
}

export function cardToCategories(tags: string[] | undefined): string[] {
  if (!tags) return []
  const cats = new Set<string>()
  for (const t of tags) {
    const cat = TAG_MAP[t] ?? (CATEGORIES.find(c => c.id === t) ? t : null)
    if (cat) cats.add(cat)
  }
  return [...cats]
}

import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import type { Card } from '../types'

const API = 'http://localhost:3001/api'

interface Message {
  role: 'user' | 'ai'
  content: string
}

interface Props {
  card: Card
}

export default function ChatPanel({ card }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'ai',
      content: card.narration
        ? `Estou aqui para conversar sobre **${card.title}**. O que você quer saber?`
        : 'Esse card ainda não foi processado. Processe-o primeiro para habilitar o chat.',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send() {
    if (!input.trim() || loading) return
    const msg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: msg }])
    setLoading(true)

    try {
      const res = await fetch(`${API}/cards/${card.id}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'ai', content: data.reply || data.error }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', content: 'Erro ao conectar com o backend.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <span className="mi mi-sm">chat</span>
        <span className="chat-title">Discutir com IA</span>
      </div>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.role}`}>
            <div className="chat-bubble md">
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
          </div>
        ))}
        {loading && (
          <div className="chat-message ai">
            <div className="chat-bubble loading">pensando...</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-area">
        <textarea
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
          placeholder="Pergunte sobre este tópico..."
          rows={2}
          disabled={loading}
        />
        <button className="chat-send" onClick={send} disabled={loading || !input.trim()}>
          <span className="mi">send</span>
        </button>
      </div>
    </div>
  )
}

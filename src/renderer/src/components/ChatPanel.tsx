import React, { useEffect, useRef, useState } from 'react'
import { Send, Shield, Sparkles, Trash2 } from 'lucide-react'
import { AppSettings, ChatMessage } from '@shared/types'

interface Props {
  settings: AppSettings
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>
  onOpenSettings: () => void
}

const QUICK_PROMPTS = [
  "I'm bored.",
  'I completed my assignment.',
  "I'm going to sleep.",
  'My code keeps crashing with bugs.',
  'Roast my productivity.'
]

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: 'Arey boss aa gaya! Bol kya scene hai — kaam hua ya aaj bhi "kal se pakka" chal raha hai?',
  source: 'offline',
  timestamp: Date.now()
}

export const ChatPanel: React.FC<Props> = ({ settings, onUpdateSettings, onOpenSettings }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [warning, setWarning] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text: string) => {
    const clean = text.trim()
    if (!clean || sending) return
    setWarning(null)
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: clean,
      source: 'offline',
      timestamp: Date.now()
    }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    setInput('')
    setSending(true)

    try {
      const res = await window.memeMate.sendChatMessage({
        message: clean,
        history: nextHistory.slice(-10).map((m) => ({ role: m.role, content: m.content }))
      })
      if (res.warning) setWarning(res.warning)
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          source: res.source,
          timestamp: Date.now()
        }
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: 'Aayein?! Chat mein kuch gadbad ho gaya. Ek baar phir try kar bhai.',
          source: 'offline',
          timestamp: Date.now()
        }
      ])
    } finally {
      setSending(false)
    }
  }

  const isLiveAi = settings.aiProvider === 'openai_compatible' && settings.aiApiKeyConfigured

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 14 }}>
        <div>
          <h1 className="page-title">Hinglish AI Chat</h1>
          <p className="page-subtitle">
            Savage, sarcastic, funny desi banter — works offline instantly, or connect an optional LLM API in Settings.
          </p>
        </div>
        <div className="header-actions">
          <span className={`pill ${isLiveAi ? 'pill-purple' : 'pill-green'}`}>
            <Sparkles size={12} /> {isLiveAi ? 'Live AI Ready' : 'Offline Personality'}
          </span>
          <button className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
            Configure AI
          </button>
        </div>
      </div>

      <div className="chat-layout">
        <div className="chat-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Savage Level:</span>
            <input
              type="range"
              className="slider"
              style={{ width: 110 }}
              min={1}
              max={5}
              value={settings.savageIntensity}
              onChange={(e) => void onUpdateSettings({ savageIntensity: Number(e.target.value) })}
            />
            <span style={{ color: 'var(--accent-hover)', fontWeight: 700 }}>{settings.savageIntensity}/5</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              title="Desktop mode/app info is only sent if you opt in under Settings."
            >
              <Shield size={13} color={settings.aiShareDesktopContext ? '#f59e0b' : '#22c55e'} />
              {settings.aiShareDesktopContext ? 'Context sharing ON' : 'Private (no screen data shared)'}
            </span>
            <button
              className="btn btn-ghost btn-sm"
              title="Clear chat"
              onClick={() => {
                setMessages([INITIAL_MESSAGE])
                setWarning(null)
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="chat-messages">
          {warning && (
            <div className="notice-box" style={{ alignSelf: 'center', maxWidth: '90%' }}>
              {warning}
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`chat-bubble ${m.role}`}>
              <div>{m.content}</div>
              {m.role === 'assistant' && (
                <div className="chat-meta">
                  MEME.MATE · {m.source === 'ai' ? 'Live LLM' : 'Offline Hinglish Engine'}
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="chat-bubble assistant" style={{ opacity: 0.7 }}>
              Soch raha hoon tera roast...
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="chat-prompts">
          {QUICK_PROMPTS.map((p) => (
            <button key={p} className="chip" onClick={() => void sendMessage(p)} disabled={sending}>
              {p}
            </button>
          ))}
        </div>

        <form
          className="chat-input-row"
          onSubmit={(e) => {
            e.preventDefault()
            void sendMessage(input)
          }}
        >
          <input
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Kuch bhi likh bhai... (e.g. I'm bored, bug aa gaya, assignment done)"
            disabled={sending}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
            <Send size={15} /> Send
          </button>
        </form>
      </div>
    </div>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useFocusTrap } from '../hooks/useFocusTrap'
import {
  Sparkles,
  Send,
  Plus,
  Trash2,
  MessageSquare,
  AlertTriangle,
  RotateCcw,
  Loader2,
  ShieldAlert,
  History,
  X,
  User,
  Bot,
  BookOpen,
  Check,
  Copy,
} from 'lucide-react'
import { apiFetch } from '../services/api'

type ArticleRef = { slug: string; title: string; category: string }
type ChatMessage = {
  id: number
  role: 'user' | 'assistant'
  content: string
  safety_flag: string | null
  references: ArticleRef[]
  created_at: string
}
type ConversationSummary = {
  id: number
  title: string
  message_count: number
  created_at: string
  updated_at: string
}

const SUGGESTIONS = [
  'How can I build healthier daily habits?',
  'What are some ways to improve my sleep routine?',
  'Explain the importance of hydration.',
  'How can I manage everyday stress?',
  'What does preventive healthcare mean?',
]

const formatTime = (value: string) => {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

const formatShortDate = (value: string) => {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/* Safe inline formatter: React escapes all text; only **bold** gets markup. */
const Inline = ({ text }: { text: string }) => {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i}>{part.slice(2, -2)}</strong>
        }
        if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) {
          return <em key={i}>{part.slice(1, -1)}</em>
        }
        return <span key={i}>{part}</span>
      })}
    </>
  )
}

const MessageBody = ({ content }: { content: string }) => {
  const blocks = content.split(/\n{2,}/).filter((b) => b.trim())
  return (
    <div className="space-y-3">
      {blocks.map((block, i) => {
        const lines = block.split('\n')
        if (lines.every((l) => l.trim().startsWith('- '))) {
          return (
            <ul key={i} className="list-disc pl-5 space-y-1">
              {lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l.trim().slice(2)} />
                </li>
              ))}
            </ul>
          )
        }
        if (/^\d+\.\s/.test(lines[0].trim())) {
          return (
            <ol key={i} className="list-decimal pl-5 space-y-1">
              {lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l.replace(/^\s*\d+\.\s*/, '')} />
                </li>
              ))}
            </ol>
          )
        }
        if (lines[0].trim().startsWith('#')) {
          return (
            <h3 key={i} className="font-serif font-bold">
              <Inline text={lines[0].replace(/^#+\s*/, '')} />
            </h3>
          )
        }
        return (
          <p key={i} className="whitespace-pre-line">
            <Inline text={block} />
          </p>
        )
      })}
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard unavailable (for example on an insecure origin).
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-soft-mint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
      aria-label={copied ? 'Response copied' : 'Copy response'}
    >
      {copied ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

export const AIAssistant = () => {
  const navigate = useNavigate()
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingConversation, setLoadingConversation] = useState(false)
  const [loadingList, setLoadingList] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastFailedText, setLastFailedText] = useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const historyDrawerRef = useFocusTrap<HTMLDivElement>(historyOpen, () => setHistoryOpen(false))

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  const handleUnauthorized = useCallback(() => {
    navigate('/signin', { replace: true })
  }, [navigate])

  const loadConversations = useCallback(async () => {
    setLoadingList(true)
    try {
      const res = await apiFetch(('/api/v1/ai/conversations'), { credentials: 'include' })
      if (res.status === 401) return handleUnauthorized()
      if (!res.ok) throw new Error(`Could not load conversations (${res.status}).`)
      const data = await res.json()
      setConversations(data.conversations || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load conversations.')
    } finally {
      setLoadingList(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  const loadConversation = useCallback(
    async (id: number) => {
      setLoadingConversation(true)
      setError(null)
      try {
        const res = await apiFetch((`/api/v1/ai/conversations/${id}`), { credentials: 'include' })
        if (res.status === 401) return handleUnauthorized()
        if (res.status === 404) {
          setError('That conversation no longer exists.')
          setConversations((prev) => prev.filter((c) => c.id !== id))
          if (activeId === id) {
            setActiveId(null)
            setMessages([])
          }
          return
        }
        if (!res.ok) throw new Error(`Could not load the conversation (${res.status}).`)
        const data = await res.json()
        setActiveId(data.id)
        setMessages(data.messages || [])
        setHistoryOpen(false)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load the conversation.')
      } finally {
        setLoadingConversation(false)
      }
    },
    [activeId, handleUnauthorized]
  )

  const newConversation = () => {
    setActiveId(null)
    setMessages([])
    setInput('')
    setError(null)
    setLastFailedText(null)
    setHistoryOpen(false)
    inputRef.current?.focus()
  }

  const sendMessage = async (text: string) => {
    const message = text.trim()
    if (!message || sending) return
    setSending(true)
    setError(null)
    setLastFailedText(null)
    setInput('')

    const optimistic: ChatMessage = {
      id: -Date.now(),
      role: 'user',
      content: message,
      safety_flag: null,
      references: [],
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimistic])

    try {
      const res = await apiFetch(('/api/v1/ai/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          message,
          ...(activeId ? { conversation_id: activeId } : {}),
        }),
      })

      if (res.status === 401) return handleUnauthorized()
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || `WellNest AI could not respond (${res.status}).`)
      }

      const data = await res.json()
      setActiveId(data.conversation_id)
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimistic.id),
        data.user_message,
        data.assistant_message,
      ])
      loadConversations()
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id))
      setLastFailedText(message)
      setError(err instanceof Error ? err.message : 'WellNest AI could not respond. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const deleteConversation = async (id: number) => {
    if (!confirm('Delete this conversation and all of its messages?')) return
    try {
      const res = await apiFetch((`/api/v1/ai/conversations/${id}`), {
        method: 'DELETE',
        credentials: 'include',
      })
      if (res.status === 401) return handleUnauthorized()
      if (!res.ok) throw new Error(`Could not delete the conversation (${res.status}).`)
      setConversations((prev) => prev.filter((c) => c.id !== id))
      if (activeId === id) {
        setActiveId(null)
        setMessages([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the conversation.')
    }
  }

  const clearAllHistory = async () => {
    if (!confirm('Clear your entire WellNest AI history? All conversations and messages will be permanently deleted.')) return
    try {
      const res = await apiFetch(('/api/v1/ai/conversations'), {
        method: 'DELETE',
        credentials: 'include',
      })
      if (res.status === 401) return handleUnauthorized()
      if (!res.ok) throw new Error(`Could not clear history (${res.status}).`)
      setConversations([])
      setActiveId(null)
      setMessages([])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear history.')
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  return (
    <main className="bg-background-soft min-h-screen">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-10">
        {/* Header */}
        <header className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-primary-green font-medium mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4" aria-hidden="true" /> WellNest AI
              </p>
              <h1 className="font-serif text-3xl md:text-4xl font-bold text-primary-text mb-2">
                Your wellness learning companion
              </h1>
              <p className="text-secondary-text max-w-2xl">
                Ask about general health and wellness topics, or explore concepts from the Health Library.
                WellNest AI is an educational assistant - it is not a doctor and cannot diagnose or treat anything.
              </p>
            </div>
            <div className="bg-soft-sage/20 border border-soft-sage/40 rounded-2xl px-4 py-3 text-sm text-primary-text max-w-xs">
              <p className="font-semibold mb-1 flex items-center gap-1.5">
                <Bot className="w-4 h-4" aria-hidden="true" /> You are chatting with AI
              </p>
              <p className="text-xs">
                Responses are generated by an AI model and may be incomplete or wrong. Always verify important information with a qualified professional.
              </p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
          {/* History sidebar (desktop) */}
          <aside className="hidden lg:flex flex-col bg-white rounded-2xl shadow-sm border border-soft-border p-4 max-h-[70vh]">
            <HistoryPanel
              conversations={conversations}
              activeId={activeId}
              loading={loadingList}
              onNew={newConversation}
              onSelect={loadConversation}
              onDelete={deleteConversation}
              onClearAll={clearAllHistory}
            />
          </aside>

          {/* Chat panel */}
          <section className="bg-white rounded-2xl shadow-sm border border-soft-border flex flex-col min-h-[70vh]" aria-label="WellNest AI chat">
            <div className="border-b border-soft-border px-5 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-primary-text font-medium">
                <MessageSquare className="w-4 h-4 text-primary-green" aria-hidden="true" />
                {activeId ? conversations.find((c) => c.id === activeId)?.title || 'Conversation' : 'New conversation'}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setHistoryOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-soft-border text-secondary-text hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                >
                  <History className="w-4 h-4" aria-hidden="true" /> History
                </button>
                <button
                  onClick={newConversation}
                  className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-soft-border text-secondary-text hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" /> New
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5 space-y-5 max-h-[55vh]">
              {loadingConversation && (
                <p className="text-center text-secondary-text text-sm py-8" aria-busy="true">
                  Loading conversation…
                </p>
              )}

              {!loadingConversation && messages.length === 0 && (
                <div className="text-center py-8">
                  <div className="w-14 h-14 rounded-2xl bg-soft-sage/20 flex items-center justify-center mx-auto mb-4">
                    <Sparkles className="w-7 h-7 text-primary-green" aria-hidden="true" />
                  </div>
                  <h2 className="font-serif text-xl font-bold text-primary-text mb-2">
                    What would you like to learn about?
                  </h2>
                  <p className="text-secondary-text text-sm mb-5">
                    Choose a starting prompt or type your own question.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => sendMessage(s)}
                        disabled={sending}
                        className="text-sm text-left px-3.5 py-2 rounded-xl border border-soft-border bg-white hover:border-soft-sage hover:bg-soft-sage/10 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m) => (
                <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full bg-soft-sage/30 flex items-center justify-center flex-shrink-0" aria-hidden="true">
                      <Sparkles className="w-4 h-4 text-primary-green" />
                    </div>
                  )}
                  <div className={`max-w-[85%] ${m.role === 'user' ? 'order-first' : ''}`}>
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-primary-green text-white rounded-br-md'
                          : 'bg-background-soft text-primary-text rounded-bl-md border border-soft-border'
                      }`}
                    >
                      <MessageBody content={m.content} />
                    </div>

                    {m.role === 'assistant' && m.references.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {m.references.map((r) => (
                          <Link
                            key={r.slug}
                            to={`/library/${r.slug}`}
                            className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full bg-white border border-soft-sage/50 text-primary-green hover:bg-soft-sage/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                          >
                            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            {r.title}
                          </Link>
                        ))}
                      </div>
                    )}

                    <div className={`mt-1 flex items-center gap-2 text-[11px] text-secondary-text ${m.role === 'user' ? 'justify-end' : ''}`}>
                      <p>
                        {m.role === 'user' ? 'You' : 'WellNest AI'} · {formatTime(m.created_at)}
                        {m.safety_flag && (
                          <span className="ml-2 inline-flex items-center gap-1 text-status-warning">
                            <ShieldAlert className="w-3 h-3" aria-hidden="true" /> safety guidance
                          </span>
                        )}
                      </p>
                      {m.role === 'assistant' && <CopyButton text={m.content} />}
                    </div>
                  </div>
                  {m.role === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-soft-mint flex items-center justify-center flex-shrink-0" aria-hidden="true">
                      <User className="w-4 h-4 text-secondary-text" />
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="flex gap-3 items-center text-secondary-text text-sm" role="status" aria-live="polite">
                  <div className="w-8 h-8 rounded-full bg-soft-sage/30 flex items-center justify-center flex-shrink-0" aria-hidden="true">
                    <Sparkles className="w-4 h-4 text-primary-green" />
                  </div>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  WellNest AI is thinking…
                </div>
              )}

              {error && (
                <div role="alert" className="bg-red-50 border border-red-100 rounded-xl p-4 text-sm text-red-800">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="flex-1">
                      <p>{error}</p>
                      {lastFailedText && (
                        <button
                          onClick={() => sendMessage(lastFailedText)}
                          disabled={sending}
                          className="mt-2 inline-flex items-center gap-1.5 font-medium underline underline-offset-2 hover:text-red-900 disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Try again
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Composer */}
            <form onSubmit={onSubmit} className="border-t border-soft-border p-4">
              <label htmlFor="ai-input" className="sr-only">
                Message WellNest AI
              </label>
              <div className="flex items-end gap-2">
                <textarea
                  id="ai-input"
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  rows={2}
                  maxLength={2000}
                  placeholder="Ask a general wellness question… (Enter to send, Shift+Enter for a new line)"
                  className="flex-1 resize-none rounded-xl border border-input-border px-4 py-3 text-sm text-primary-text placeholder:text-secondary-text/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="inline-flex items-center justify-center gap-2 bg-primary-green text-white px-5 py-3 rounded-xl font-medium hover:opacity-90 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Send className="w-4 h-4" aria-hidden="true" />}
                  Send
                </button>
              </div>
              <p className="text-[11px] text-secondary-text mt-2">
                Educational information only - not a medical diagnosis. For personal medical concerns, consult a qualified healthcare professional.
              </p>
            </form>
          </section>
        </div>
      </div>

      {/* Mobile history drawer */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 bg-primary-text/40 backdrop-blur-sm flex items-end md:items-center justify-center p-4 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Conversation history"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryOpen(false)
          }}
        >
          <div
            ref={historyDrawerRef}
            tabIndex={-1}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] p-4 flex flex-col focus:outline-none"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-lg font-bold text-primary-text">History</h2>
              <button
                onClick={() => setHistoryOpen(false)}
                className="p-2 rounded-lg hover:bg-soft-mint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                aria-label="Close history"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto">
              <HistoryPanel
                conversations={conversations}
                activeId={activeId}
                loading={loadingList}
                onNew={newConversation}
                onSelect={loadConversation}
                onDelete={deleteConversation}
                onClearAll={clearAllHistory}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

function HistoryPanel({
  conversations,
  activeId,
  loading,
  onNew,
  onSelect,
  onDelete,
  onClearAll,
}: {
  conversations: ConversationSummary[]
  activeId: number | null
  loading: boolean
  onNew: () => void
  onSelect: (id: number) => void
  onDelete: (id: number) => void
  onClearAll: () => void
}) {
  return (
    <>
      <button
        onClick={onNew}
        className="w-full inline-flex items-center justify-center gap-2 bg-primary-green text-white px-4 py-2.5 rounded-xl font-medium hover:opacity-90 mb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
      >
        <Plus className="w-4 h-4" aria-hidden="true" /> New conversation
      </button>

      <div className="flex-1 overflow-y-auto space-y-1.5 min-h-[120px]">
        {loading && <p className="text-sm text-secondary-text px-2 py-3">Loading history…</p>}
        {!loading && conversations.length === 0 && (
          <p className="text-sm text-secondary-text px-2 py-3">No conversations yet.</p>
        )}
        {conversations.map((c) => (
          <div
            key={c.id}
            className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 ${
              activeId === c.id ? 'bg-soft-sage/20' : 'hover:bg-background-soft'
            }`}
          >
            <button
              onClick={() => onSelect(c.id)}
              className="flex-1 text-left min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green rounded-lg"
            >
              <p className="text-sm font-medium text-primary-text truncate">{c.title}</p>
              <p className="text-[11px] text-secondary-text">
                {formatShortDate(c.updated_at)} · {c.message_count} message{c.message_count === 1 ? '' : 's'}
              </p>
            </button>
            <button
              onClick={() => onDelete(c.id)}
              className="p-1.5 rounded-lg text-secondary-text hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
              aria-label={`Delete conversation ${c.title}`}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      {conversations.length > 0 && (
        <button
          onClick={onClearAll}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 text-sm text-red-600 border border-red-100 rounded-xl px-3 py-2 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" /> Clear all history
        </button>
      )}

      <p className="mt-4 text-[11px] text-secondary-text">
        Conversations are private to your account and stored so you can return to them. You can delete them at any time.
      </p>
    </>
  )
}

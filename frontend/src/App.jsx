import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import Toggle from 'react-toggle'
import 'react-toggle/style.css'
import { BookOpen, Globe } from 'lucide-react'
import ChatMessage from './components/ChatMessage'

const API_ENDPOINTS = {
  docs: 'http://localhost:8000/query',
  web: 'http://localhost:8000/websearch',
}

const initialMessages = [
  {
    id: 'welcome',
    role: 'assistant',
    content:
      'Welcome to your dual-mode assistant. Docs Mode taps into the local RAG PDFs, while Web Mode reaches out to real-time search. Pick the experience you need.',
    sources: [],
    origin: 'docs',
  },
]

const LoadingDots = () => (
  <div className="flex w-full gap-3">
    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-200 text-sm font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-100">
      AI
    </div>
    <div className="flex items-center gap-2 rounded-3xl border border-slate-200 bg-white/90 px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-800/80">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="loading-dot h-2.5 w-2.5 rounded-full bg-slate-400 dark:bg-white/80"
          style={{ animationDelay: `${index * 0.2}s` }}
        />
      ))}
    </div>
  </div>
)

function App() {
  const [messages, setMessages] = useState(initialMessages)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState('docs')
  const chatEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const sendMessage = useCallback(async () => {
    const trimmed = input.trim()
    if (!trimmed || loading) {
      return
    }

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      sources: [],
      origin: mode,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const { data } = await axios.post(
        API_ENDPOINTS[mode],
        { query: trimmed },
        { headers: { 'Content-Type': 'application/json' } },
      )

      const answer =
        typeof data?.answer === 'string' && data.answer.trim().length > 0
          ? data.answer.trim()
          : 'I could not find an answer for that question.'

      const sources = Array.isArray(data?.sources) ? data.sources : []

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: answer,
          sources,
          origin: mode,
        },
      ])
    } catch (error) {
      const fallback =
        error.response?.data?.detail ||
        error.response?.data?.error ||
        error.message ||
        'Network Error'

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-error-${Date.now()}`,
          role: 'assistant',
          content: `⚠️ ${fallback}`,
          sources: [],
          origin: mode,
        },
      ])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }, [input, loading, mode])

  const handleSubmit = (event) => {
    event.preventDefault()
    sendMessage()
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-100 px-3 py-6 text-slate-900 transition dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <div className="mx-auto flex min-h-[90vh] max-w-5xl items-center justify-center">
        <div className="w-full rounded-[32px] border border-white/60 bg-white/85 shadow-chat backdrop-blur-2xl dark:border-slate-800 dark:bg-slate-900/80">
          <header className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-6 py-6 text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.4em] text-white/80">
                RAG Pipeline
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                CHATBOT
              </h1>
              <p className="text-sm text-white/75">
                Soft gradients, grounded answers, instant web lookups.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-full bg-white/15 px-4 py-2 text-sm font-medium backdrop-blur">
              <BookOpen
                className={`h-4 w-4 ${
                  mode === 'docs' ? 'text-white' : 'text-white/60'
                }`}
              />
              <span className="text-white/80">Docs</span>
              <Toggle
                checked={mode === 'web'}
                icons={{
                  checked: <Globe className="toggle-icon text-white" />,
                  unchecked: <BookOpen className="toggle-icon text-white" />,
                }}
                onChange={(event) =>
                  setMode(event.target.checked ? 'web' : 'docs')
                }
                aria-label="Toggle between Docs and Web modes"
              />
              <span className="text-white/80">Web</span>
              <Globe
                className={`h-4 w-4 ${
                  mode === 'web' ? 'text-white' : 'text-white/60'
                }`}
              />
            </div>
          </header>

          <main className="flex flex-col px-5 pb-6 pt-5 sm:px-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">
              <span>{mode === 'docs' ? 'Docs Mode Active' : 'Web Mode Active'}</span>
              <span className="text-[10px] font-normal tracking-[0.25em] text-slate-400">
                Docs → local PDFs • Web → live search API
              </span>
            </div>

            <div className="scrollbar-thin relative flex h-[60vh] flex-col gap-5 overflow-y-auto rounded-3xl border border-slate-100 bg-white/75 px-4 py-5 shadow-inner transition-all duration-300 dark:border-slate-800 dark:bg-slate-900/40 sm:h-[65vh]">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  role={message.role}
                  content={message.content}
                  sources={message.sources}
                  origin={message.origin}
                />
              ))}
              {loading && <LoadingDots />}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-6 flex flex-col gap-4 rounded-[30px] border border-slate-200 bg-white/90 p-4 shadow-lg transition dark:border-slate-800 dark:bg-slate-900/70 sm:flex-row sm:items-center"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={
                  mode === 'docs'
                    ? 'Ask about your uploaded PDFs...'
                    : 'Run a quick web search...'
                }
                rows={1}
                onKeyDown={handleKeyDown}
                className="min-h-[56px] flex-1 resize-none rounded-[24px] border border-transparent bg-transparent px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-slate-300 focus:outline-none focus:ring-0 dark:text-white dark:placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="h-[56px] rounded-[24px] bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-8 text-base font-semibold text-white shadow-lg transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Send
              </button>
            </form>
          </main>
        </div>
      </div>
    </div>
  )
}

export default App

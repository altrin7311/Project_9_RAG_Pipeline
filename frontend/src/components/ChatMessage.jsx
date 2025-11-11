import { useState } from 'react'
import PropTypes from 'prop-types'

const ChatMessage = ({ role, content, sources = [], origin = 'docs' }) => {
  const isUser = role === 'user'
  const isDocs = origin === 'docs'
  const [showSources, setShowSources] = useState(false)

  const bubbleClasses = isUser
    ? 'bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow-lg'
    : 'bg-white/95 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100 border border-slate-100/70 dark:border-slate-700/70'

  const avatarClasses = isUser
    ? 'bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white'
    : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-100'

  const label = isUser ? 'You' : 'AI'

  return (
    <div
      className={`flex w-full gap-3 ${
        isUser ? 'flex-row-reverse text-right' : 'text-left'
      }`}
    >
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-semibold shadow-sm ${avatarClasses}`}
      >
        {label}
      </div>
      <div className={`max-w-[75%] rounded-3xl px-4 py-3 text-sm md:text-base ${bubbleClasses}`}>
        <p className="whitespace-pre-line leading-relaxed">{content}</p>
        {!isUser && sources.length > 0 && (
          <div className="mt-3 text-xs">
            <div
              className="relative inline-flex"
              onMouseEnter={() => setShowSources(true)}
              onMouseLeave={() => setShowSources(false)}
            >
              <button
                type="button"
                onClick={() => setShowSources((prev) => !prev)}
                className="rounded-full border border-white/70 bg-white/80 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-600 shadow-sm transition hover:border-indigo-200 hover:text-indigo-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              >
                Sources ({sources.length})
              </button>
              <div
                className={`absolute left-0 top-full z-10 mt-2 w-72 rounded-2xl border border-slate-200 bg-white/95 p-4 text-left shadow-xl transition-all duration-200 dark:border-slate-700 dark:bg-slate-900/95 ${
                  showSources
                    ? 'visible translate-y-1 opacity-100'
                    : 'invisible -translate-y-1 opacity-0'
                }`}
              >
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.4em] text-slate-400">
                  {isDocs ? 'Document snippets' : 'Web links'}
                </p>
                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {isDocs
                    ? sources.map((source, index) => (
                        <div
                          key={`${source.file || source.name || 'doc'}-${index}`}
                          className="rounded-xl bg-slate-100/70 px-3 py-2 text-[11px] text-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
                        >
                          <p className="font-semibold">
                            {source.file || source.name || `Document ${index + 1}`}
                          </p>
                          {source.snippet && (
                            <p className="mt-1 text-[10px] text-slate-500">
                              {source.snippet}
                            </p>
                          )}
                        </div>
                      ))
                    : sources.map((source, index) => (
                        <a
                          key={`${source.url || 'web'}-${index}`}
                          href={source.url || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-xl bg-slate-100/70 px-3 py-2 text-[11px] font-medium text-indigo-600 hover:text-indigo-500 dark:bg-slate-800/60 dark:text-indigo-300"
                        >
                          <p>{source.title || source.url || `Result ${index + 1}`}</p>
                          {source.snippet && (
                            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                              {source.snippet}
                            </p>
                          )}
                        </a>
                      ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

ChatMessage.propTypes = {
  role: PropTypes.oneOf(['user', 'assistant']).isRequired,
  content: PropTypes.string.isRequired,
  sources: PropTypes.arrayOf(
    PropTypes.shape({
      file: PropTypes.string,
      name: PropTypes.string,
      snippet: PropTypes.string,
      preview: PropTypes.string,
      title: PropTypes.string,
      url: PropTypes.string,
    }),
  ),
  origin: PropTypes.oneOf(['docs', 'web']),
}

export default ChatMessage

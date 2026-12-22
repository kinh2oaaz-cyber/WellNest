import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, CornerDownLeft, Loader2, Search } from 'lucide-react'
import { apiFetch, supabase } from '../../services/api'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { ALL_NAV } from '../../navigation/navModel'

export const SearchContext = createContext<() => void>(() => {})
export const useOpenSearch = () => useContext(SearchContext)

type Result = {
  id: string
  label: string
  hint?: string
  to: string
  group: 'Pages' | 'Health Library'
}

export const CommandPalette = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const navigate = useNavigate()
  const dialogRef = useFocusTrap<HTMLDivElement>(open, onClose)
  const [query, setQuery] = useState('')
  const [articles, setArticles] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const listRef = useRef<HTMLUListElement | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)))
  }, [])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setArticles([])
      setActiveIndex(0)
    }
  }, [open])

  // Search the real Health Library API (debounced).
  useEffect(() => {
    if (!open) return
    const term = query.trim()
    if (term.length < 2) {
      setArticles([])
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiFetch(`/api/v1/articles?search=${encodeURIComponent(term)}&page_size=5`)
        if (res.ok && !cancelled) {
          const data = await res.json()
          setArticles(
            (data.articles || []).map((a: { slug: string; title: string; category: string }) => ({
              id: `article-${a.slug}`,
              label: a.title,
              hint: a.category,
              to: `/library/${a.slug}`,
              group: 'Health Library' as const,
            }))
          )
        }
      } catch {
        // Keep the page results; the palette never blocks on a failed search.
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query, open])

  const pages: Result[] = ALL_NAV.filter((item) => !item.requiresAuth || signedIn)
    .filter((item) => !query.trim() || item.label.toLowerCase().includes(query.trim().toLowerCase()))
    .map((item) => ({ id: `page-${item.to}`, label: item.label, to: item.to, group: 'Pages' as const }))

  const results = [...pages, ...articles]

  useEffect(() => {
    setActiveIndex(0)
  }, [query, articles.length])

  useEffect(() => {
    const node = listRef.current?.children[activeIndex] as HTMLElement | undefined
    node?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const go = (result: Result) => {
    navigate(result.to)
    onClose()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(results.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault()
      go(results[activeIndex])
    }
  }

  if (!open) return null

  let lastGroup = ''

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-primary-text/40 p-4 pt-[12vh] backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search WellNest"
        tabIndex={-1}
        className="w-full max-w-xl overflow-hidden rounded-card border border-soft-border bg-surface-white shadow-soft focus:outline-none"
      >
        <div className="flex items-center gap-3 border-b border-soft-border px-4 py-3">
          <Search className="h-5 w-5 text-secondary-text" aria-hidden="true" />
          <label htmlFor="command-palette-input" className="sr-only">
            Search pages and Health Library articles
          </label>
          <input
            id="command-palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search pages and Health Library articles…"
            className="w-full bg-transparent text-body text-primary-text placeholder:text-secondary-text/70 focus:outline-none"
            autoComplete="off"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-secondary-text" aria-hidden="true" />}
          <kbd className="hidden rounded border border-soft-border px-1.5 py-0.5 text-caption text-secondary-text sm:block">
            Esc
          </kbd>
        </div>

        <div aria-live="polite" className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && !loading && (
            <p className="px-3 py-6 text-center text-body-sm text-secondary-text">
              {query.trim().length < 2
                ? 'Type to search pages and articles.'
                : 'No matches found. Try another word.'}
            </p>
          )}
          <ul ref={listRef} role="listbox" aria-label="Search results">
            {results.map((result, index) => {
              const showGroup = result.group !== lastGroup
              lastGroup = result.group
              return (
                <li key={result.id} role="option" aria-selected={index === activeIndex}>
                  {showGroup && (
                    <p className="px-3 pb-1 pt-3 text-caption font-semibold uppercase tracking-wide text-secondary-text">
                      {result.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => go(result)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left text-body-sm transition-colors ${
                      index === activeIndex ? 'bg-soft-mint text-primary-text' : 'text-secondary-text hover:bg-background-soft'
                    }`}
                  >
                    <BookOpen className="h-4 w-4 flex-shrink-0 text-primary-green" aria-hidden="true" />
                    <span className="flex-1 truncate">{result.label}</span>
                    {result.hint && <span className="text-caption">{result.hint}</span>}
                    {index === activeIndex && <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}

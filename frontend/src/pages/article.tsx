import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Clock,
  ExternalLink,
  AlertTriangle,
  RotateCcw,
  FileQuestion,
  ShieldAlert,
} from 'lucide-react'
import { apiFetch } from '../services/api'

type ArticleDetail = {
  id: number
  slug: string
  title: string
  excerpt: string
  content: string
  category: string
  source_organization: string
  source_url: string | null
  published_date: string | null
  last_reviewed_date: string | null
  is_featured: boolean
  reading_time_minutes: number
}

const categoryStyle: Record<string, string> = {
  'General Health': 'bg-soft-sage text-primary-green',
  Nutrition: 'bg-soft-mint text-primary-green',
  Sleep: 'bg-soft-mint text-primary-green',
  'Physical Wellbeing': 'bg-[#E1EFE5] text-primary-green',
  'Mental Wellbeing': 'bg-soft-sage text-primary-green',
  'Preventive Care': 'bg-[#EAF3EC] text-primary-green',
  'Healthy Lifestyle': 'bg-soft-mint text-primary-green',
}

const formatDate = (value: string | null) => {
  if (!value) return null
  const d = new Date(value + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

/* Small inline formatter for **bold**, *italic* and [text](url). */
const renderInline = (text: string, keyPrefix: string) => {
  const nodes: React.ReactNode[] = []
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let i = 0
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index))
    const token = match[0]
    const key = `${keyPrefix}-${i++}`
    if (token.startsWith('**')) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('[')) {
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
      if (m) {
        nodes.push(
          <a
            key={key}
            href={m[2]}
            className="text-primary-green underline underline-offset-2 hover:text-primary-text"
            target={m[2].startsWith('http') ? '_blank' : undefined}
            rel={m[2].startsWith('http') ? 'noopener noreferrer' : undefined}
          >
            {m[1]}
          </a>
        )
      } else {
        nodes.push(token)
      }
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>)
    }
    lastIndex = regex.lastIndex
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}

/* Minimal markdown-ish renderer for seeded article content: headings, lists, paragraphs. */
const ArticleContent = ({ content }: { content: string }) => {
  const blocks: React.ReactNode[] = []
  const lines = content.split(/\r?\n/)
  let paragraph: string[] = []
  let bullets: string[] = []
  let numbered: string[] = []

  const flush = () => {
    if (paragraph.length) {
      const text = paragraph.join(' ')
      blocks.push(
        <p key={`p-${blocks.length}`} className="text-primary-text/90 leading-relaxed mb-5">
          {renderInline(text, `p-${blocks.length}`)}
        </p>
      )
      paragraph = []
    }
    if (bullets.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="list-disc pl-5 space-y-2 mb-5 text-primary-text/90 leading-relaxed">
          {bullets.map((b, i) => (
            <li key={i}>{renderInline(b, `ul-${blocks.length}-${i}`)}</li>
          ))}
        </ul>
      )
      bullets = []
    }
    if (numbered.length) {
      blocks.push(
        <ol key={`ol-${blocks.length}`} className="list-decimal pl-5 space-y-2 mb-5 text-primary-text/90 leading-relaxed">
          {numbered.map((b, i) => (
            <li key={i}>{renderInline(b, `ol-${blocks.length}-${i}`)}</li>
          ))}
        </ol>
      )
      numbered = []
    }
  }

  lines.forEach((line, idx) => {
    const trimmed = line.trim()
    if (!trimmed) {
      flush()
      return
    }
    if (trimmed.startsWith('## ')) {
      flush()
      blocks.push(
        <h2 key={`h-${idx}`} className="font-serif text-2xl font-bold text-primary-text mt-8 mb-3">
          {trimmed.slice(3)}
        </h2>
      )
      return
    }
    if (trimmed.startsWith('### ')) {
      flush()
      blocks.push(
        <h3 key={`h3-${idx}`} className="font-serif text-xl font-bold text-primary-text mt-6 mb-2">
          {trimmed.slice(4)}
        </h3>
      )
      return
    }
    if (trimmed.startsWith('- ')) {
      if (paragraph.length || numbered.length) flush()
      bullets.push(trimmed.slice(2))
      return
    }
    const numMatch = /^(\d+)\.\s+(.*)$/.exec(trimmed)
    if (numMatch) {
      if (paragraph.length || bullets.length) flush()
      numbered.push(numMatch[2])
      return
    }
    if (bullets.length || numbered.length) flush()
    paragraph.push(trimmed)
  })
  flush()

  return <div>{blocks}</div>
}

export const ArticleDetail = () => {
  const { slug } = useParams<{ slug: string }>()
  const [article, setArticle] = useState<ArticleDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  const load = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    setError(null)
    setNotFound(false)
    try {
      const res = await apiFetch((`/api/v1/articles/${encodeURIComponent(slug)}`))
      if (res.status === 404) {
        setNotFound(true)
        setArticle(null)
        return
      }
      if (!res.ok) {
        throw new Error(`The article could not be loaded (${res.status}).`)
      }
      const data = await res.json()
      setArticle(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this article.')
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    load()
  }, [load, retryKey])

  const published = article ? formatDate(article.published_date) : null
  const reviewed = article ? formatDate(article.last_reviewed_date) : null

  return (
    <main className="min-h-screen bg-background-soft">
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-10 md:py-14">
        <Link
          to="/library"
          className="inline-flex items-center gap-2 text-primary-green font-medium mb-8 hover:text-primary-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green rounded"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to Health Library
        </Link>

        {/* Loading */}
        {loading && (
          <div aria-busy="true" aria-live="polite" className="bg-white rounded-2xl p-8 shadow-sm border border-soft-border">
            <div className="h-6 bg-soft-mint rounded w-1/4 mb-5 animate-pulse" />
            <div className="h-10 bg-soft-mint rounded w-3/4 mb-4 animate-pulse" />
            <div className="h-4 bg-soft-mint rounded w-full mb-2 animate-pulse" />
            <div className="h-4 bg-soft-mint rounded w-5/6 mb-6 animate-pulse" />
            <span className="sr-only">Loading article…</span>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div role="alert" className="bg-white rounded-2xl p-8 shadow-sm border border-red-100 text-center">
            <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" aria-hidden="true" />
            <h1 className="font-serif text-2xl font-bold text-primary-text mb-2">Something went wrong</h1>
            <p className="text-secondary-text mb-5">{error}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => setRetryKey((k) => k + 1)}
                className="inline-flex items-center gap-2 bg-primary-green text-white px-5 py-2.5 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" /> Try again
              </button>
              <Link
                to="/library"
                className="inline-flex items-center gap-2 bg-white border border-soft-border text-primary-text px-5 py-2.5 rounded-xl font-medium hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
              >
                Back to library
              </Link>
            </div>
          </div>
        )}

        {/* Not found */}
        {!loading && !error && notFound && (
          <div className="bg-white rounded-2xl p-10 shadow-sm border border-soft-border text-center">
            <FileQuestion className="w-10 h-10 text-secondary-text mx-auto mb-3" aria-hidden="true" />
            <h1 className="font-serif text-2xl font-bold text-primary-text mb-2">Article not found</h1>
            <p className="text-secondary-text mb-6">
              This article does not exist or is not available in the public library.
            </p>
            <Link
              to="/library"
              className="inline-flex items-center gap-2 bg-primary-green text-white px-5 py-2.5 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to Health Library
            </Link>
          </div>
        )}

        {/* Article */}
        {!loading && !error && article && (
          <article>
            <header className="mb-8">
              <span className={`inline-block text-xs font-medium px-2.5 py-1 rounded-full mb-4 ${categoryStyle[article.category] || 'bg-soft-mint text-primary-text'}`}>
                {article.category}
              </span>
              <h1 className="font-serif text-3xl md:text-4xl font-bold text-primary-text mb-3 leading-tight">
                {article.title}
              </h1>
              <p className="text-secondary-text text-lg mb-5">{article.excerpt}</p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-secondary-text border-y border-soft-border py-3">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                  {article.source_organization}
                </span>
                {published && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4" aria-hidden="true" />
                    Published {published}
                  </span>
                )}
                {reviewed && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4" aria-hidden="true" />
                    Last reviewed {reviewed}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  {article.reading_time_minutes} min read
                </span>
              </div>
            </header>

            {/* Content */}
            <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-soft-border">
              <ArticleContent content={article.content} />
            </div>

            {/* Source */}
            {article.source_url && (
              <div className="mt-6 bg-white rounded-2xl p-5 shadow-sm border border-soft-border flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-secondary-text">Original source</p>
                  <p className="font-medium text-primary-text">{article.source_organization}</p>
                </div>
                <a
                  href={article.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-primary-green font-medium hover:text-primary-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green rounded"
                >
                  Visit source <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            )}

            {/* Disclaimer */}
            <aside className="mt-6 bg-soft-mint/40 border border-soft-mint rounded-2xl p-6" aria-label="Medical disclaimer">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-primary-green flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="font-serif text-lg font-bold text-primary-text mb-1">For education, not diagnosis</h2>
                  <p className="text-secondary-text">
                    This article is for general educational purposes only. It is not a medical diagnosis
                    and does not replace consultation with a qualified healthcare professional. Seek
                    professional advice for personal medical concerns, and contact local emergency
                    services if you need urgent help.
                  </p>
                </div>
              </div>
            </aside>
          </article>
        )}
      </div>
    </main>
  )
}

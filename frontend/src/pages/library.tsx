import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  X,
  Clock,
  BookOpen,
  AlertTriangle,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Building2,
  CalendarDays,
} from 'lucide-react'
import { apiFetch } from '../services/api'

type ArticleCard = {
  id: number
  slug: string
  title: string
  excerpt: string
  category: string
  source_organization: string
  source_url: string | null
  published_date: string | null
  last_reviewed_date: string | null
  is_featured: boolean
  reading_time_minutes: number
}

type CategoryInfo = { name: string; article_count: number }

const PAGE_SIZE = 9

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
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export const HealthLibrary = () => {
  const [articles, setArticles] = useState<ArticleCard[]>([])
  const [featured, setFeatured] = useState<ArticleCard[]>([])
  const [categories, setCategories] = useState<CategoryInfo[]>([])
  const [searchInput, setSearchInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiFetch(('/api/v1/articles/categories'))
      if (res.ok) {
        const data = await res.json()
        setCategories(data.categories || [])
      }
    } catch {
      // Category counts are non-critical; list still works from the articles response.
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  // Featured articles are only shown on the unfiltered first page.
  const showFeatured = !searchTerm && !selectedCategory && page === 1
  useEffect(() => {
    if (!showFeatured) return
    let cancelled = false
    const run = async () => {
      try {
        const res = await apiFetch(('/api/v1/articles?featured=true&page_size=3'))
        if (res.ok) {
          const data = await res.json()
          if (!cancelled) setFeatured(data.articles || [])
        }
      } catch {
        // Featured is non-critical; ignore silently.
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [showFeatured])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const params = new URLSearchParams()
        if (searchTerm) params.set('search', searchTerm)
        if (selectedCategory) params.set('category', selectedCategory)
        params.set('page', String(page))
        params.set('page_size', String(PAGE_SIZE))

        const res = await apiFetch((`/api/v1/articles?${params.toString()}`))
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.detail || `The library could not be loaded (${res.status}).`)
        }
        const data = await res.json()
        if (cancelled) return
        setArticles(data.articles || [])
        setTotal(data.total || 0)
        setTotalPages(data.total_pages || 0)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Could not load the Health Library.')
        setArticles([])
        setTotal(0)
        setTotalPages(0)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [searchTerm, selectedCategory, page, reloadKey])

  const hasFilters = Boolean(searchTerm || selectedCategory)

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    setSearchTerm(searchInput.trim())
  }

  const clearSearch = () => {
    setSearchInput('')
    setSearchTerm('')
    setPage(1)
  }

  const selectCategory = (name: string | null) => {
    setSelectedCategory((current) => (current === name ? null : name))
    setPage(1)
  }

  const resultsLabel = useMemo(() => {
    if (loading) return 'Loading articles…'
    if (total === 1) return '1 article'
    return `${total} articles`
  }, [loading, total])

  return (
    <main className="min-h-screen bg-background-soft">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-14">
        {/* Header */}
        <header className="mb-10">
          <p className="text-primary-green font-medium mb-2 flex items-center gap-2">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            Health Library
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-primary-text mb-3">
            Learn about your health, at your own pace
          </h1>
          <p className="text-secondary-text max-w-2xl text-lg mb-6">
            Reliable, plain-language wellness education you can read without an account. Every article is
            attributed to a public health or medical source and is meant for general education - not for
            diagnosing or treating a condition.
          </p>

          {/* Search */}
          <form onSubmit={onSearch} role="search" className="max-w-2xl">
            <label htmlFor="library-search" className="sr-only">
              Search the Health Library
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-secondary-text absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="library-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search articles, e.g. sleep, nutrition, stress"
                  maxLength={200}
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-input-border bg-white text-primary-text placeholder:text-secondary-text/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-secondary-text hover:bg-soft-mint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="bg-primary-green text-white px-5 py-3 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
              >
                Search
              </button>
            </div>
          </form>
        </header>

        {/* Categories */}
        <nav aria-label="Article categories" className="mb-10">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => selectCategory(null)}
              aria-pressed={selectedCategory === null}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 ${
                selectedCategory === null
                  ? 'bg-primary-green text-white border-primary-green'
                  : 'bg-white text-primary-text border-soft-border hover:border-soft-sage hover:bg-soft-sage/10'
              }`}
            >
              All articles
            </button>
            {categories.map((c) => (
              <button
                key={c.name}
                onClick={() => selectCategory(c.name)}
                aria-pressed={selectedCategory === c.name}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 ${
                  selectedCategory === c.name
                    ? 'bg-primary-green text-white border-primary-green'
                    : 'bg-white text-primary-text border-soft-border hover:border-soft-sage hover:bg-soft-sage/10'
                }`}
              >
                {c.name}
                <span className={`ml-1.5 text-xs ${selectedCategory === c.name ? 'text-white/80' : 'text-secondary-text'}`}>
                  {c.article_count}
                </span>
              </button>
            ))}
          </div>
        </nav>

        {/* Featured */}
        {showFeatured && featured.length > 0 && (
          <section aria-labelledby="featured-heading" className="mb-12">
            <h2 id="featured-heading" className="font-serif text-2xl font-bold text-primary-text mb-5">
              Featured reading
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featured.map((a) => (
                <ArticleCardView key={a.id} article={a} featured />
              ))}
            </div>
          </section>
        )}

        {/* Article list */}
        <section aria-labelledby="articles-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <h2 id="articles-heading" className="font-serif text-2xl font-bold text-primary-text">
              {hasFilters ? 'Results' : 'All articles'}
            </h2>
            {!error && <p className="text-sm text-secondary-text" role="status">{resultsLabel}</p>}
          </div>

          {/* Loading */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-live="polite">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-soft-border animate-pulse">
                  <div className="h-5 bg-soft-mint rounded w-1/3 mb-4" />
                  <div className="h-6 bg-soft-mint rounded w-3/4 mb-3" />
                  <div className="h-4 bg-soft-mint rounded w-full mb-2" />
                  <div className="h-4 bg-soft-mint rounded w-5/6 mb-6" />
                  <div className="h-10 bg-soft-mint rounded w-1/2" />
                </div>
              ))}
              <span className="sr-only">Loading articles…</span>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div role="alert" className="bg-white rounded-2xl p-8 shadow-sm border border-red-100 text-center">
              <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" aria-hidden="true" />
              <h3 className="font-serif text-xl font-bold text-primary-text mb-2">The library could not be loaded</h3>
              <p className="text-secondary-text mb-5">{error}</p>
              <button
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-flex items-center gap-2 bg-primary-green text-white px-5 py-2.5 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" /> Try again
              </button>
            </div>
          )}

          {/* Empty (no articles at all) */}
          {!loading && !error && articles.length === 0 && !hasFilters && (
            <div className="bg-white rounded-2xl p-10 shadow-sm border border-soft-border text-center">
              <BookOpen className="w-10 h-10 text-secondary-text mx-auto mb-3" aria-hidden="true" />
              <h3 className="font-serif text-xl font-bold text-primary-text mb-2">No articles yet</h3>
              <p className="text-secondary-text">The library is empty right now. Please check back soon.</p>
            </div>
          )}

          {/* No results */}
          {!loading && !error && articles.length === 0 && hasFilters && (
            <div className="bg-white rounded-2xl p-10 shadow-sm border border-soft-border text-center">
              <Search className="w-10 h-10 text-secondary-text mx-auto mb-3" aria-hidden="true" />
              <h3 className="font-serif text-xl font-bold text-primary-text mb-2">No articles found</h3>
              <p className="text-secondary-text mb-5">
                Try a different search term{selectedCategory ? ' or another category' : ''}.
              </p>
              <button
                onClick={() => {
                  clearSearch()
                  setSelectedCategory(null)
                }}
                className="inline-flex items-center gap-2 bg-white border border-soft-border text-primary-text px-5 py-2.5 rounded-xl font-medium hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
              >
                Clear search and filters
              </button>
            </div>
          )}

          {/* Cards */}
          {!loading && !error && articles.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map((a) => (
                <ArticleCardView key={a.id} article={a} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && !error && totalPages > 1 && (
            <nav aria-label="Article pages" className="flex items-center justify-center gap-4 mt-10">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-soft-border text-primary-text font-medium disabled:opacity-40 hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous
              </button>
              <span className="text-sm text-secondary-text" aria-live="polite">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-soft-border text-primary-text font-medium disabled:opacity-40 hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
              >
                Next <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>

        {/* Educational disclaimer */}
        <aside className="mt-12 bg-soft-mint/40 border border-soft-mint rounded-2xl p-6">
          <h2 className="font-serif text-lg font-bold text-primary-text mb-2">About this library</h2>
          <p className="text-secondary-text">
            Articles are concise educational summaries based on public health sources. They are not a
            medical diagnosis and do not replace consultation with a qualified healthcare professional.
            Seek professional advice for personal medical concerns, and contact local emergency services
            if you need urgent help.
          </p>
        </aside>
      </div>
    </main>
  )
}

function ArticleCardView({ article, featured = false }: { article: ArticleCard; featured?: boolean }) {
  const dateLabel = article.published_date
    ? `Published ${formatDate(article.published_date)}`
    : article.last_reviewed_date
      ? `Reviewed ${formatDate(article.last_reviewed_date)}`
      : null

  return (
    <article
      className={`bg-white rounded-2xl shadow-sm border border-soft-border flex flex-col p-6 ${
        featured ? 'md:p-7' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${categoryStyle[article.category] || 'bg-soft-mint text-primary-text'}`}>
          {article.category}
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-secondary-text">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          {article.reading_time_minutes} min read
        </span>
      </div>

      <h3 className="font-serif text-xl font-bold text-primary-text mb-2">
        <Link
          to={`/library/${article.slug}`}
          className="hover:text-primary-green transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green rounded"
        >
          {article.title}
        </Link>
      </h3>
      <p className="text-secondary-text text-sm mb-4 flex-1">{article.excerpt}</p>

      <dl className="text-xs text-secondary-text space-y-1.5 mb-5">
        <div className="flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
          <dt className="sr-only">Source</dt>
          <dd>{article.source_organization}</dd>
        </div>
        {dateLabel && (
          <div className="flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            <dt className="sr-only">Date</dt>
            <dd>{dateLabel}</dd>
          </div>
        )}
      </dl>

      <Link
        to={`/library/${article.slug}`}
        className="inline-flex items-center justify-center gap-2 bg-primary-green text-white px-4 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 mt-auto"
      >
        Read article <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </article>
  )
}

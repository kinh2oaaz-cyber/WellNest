import { publicClient } from './auth.ts'
import { fail, json } from './http.ts'
import type { LibraryArticle } from './library.ts'

export const ARTICLE_CATEGORIES = [
  'General Health',
  'Nutrition',
  'Sleep',
  'Physical Wellbeing',
  'Mental Wellbeing',
  'Preventive Care',
  'Healthy Lifestyle',
]

const WORDS_PER_MINUTE = 200

export function readingTimeMinutes(content: string): number {
  const words = (content || '').match(/\S+/g)?.length ?? 0
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

function cardOut(row: Record<string, unknown>) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    category: row.category,
    source_organization: row.source_organization,
    source_url: row.source_url,
    published_date: row.published_date,
    last_reviewed_date: row.last_reviewed_date,
    is_featured: row.is_featured,
    reading_time_minutes: readingTimeMinutes(String(row.content ?? '')),
  }
}

export async function listArticles(url: URL): Promise<Response> {
  const client = publicClient()
  const search = (url.searchParams.get('search') || '').trim()
  const category = (url.searchParams.get('category') || '').trim()
  const featured = url.searchParams.get('featured')
  const page = Number(url.searchParams.get('page') || '1')
  const pageSize = Number(url.searchParams.get('page_size') || '12')

  if (!Number.isInteger(page) || page < 1) return fail(422, 'page must be >= 1')
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) return fail(422, 'page_size must be between 1 and 50')
  if (category && !ARTICLE_CATEGORIES.includes(category)) {
    return fail(400, `Invalid category. Must be one of: ${ARTICLE_CATEGORIES.join(', ')}`)
  }
  if (search.length > 200) return fail(400, 'Search term is too long (maximum 200 characters)')

  let query = client.from('article').select('*', { count: 'exact' }).eq('is_published', true)
  if (category) query = query.eq('category', category)
  if (featured !== null) query = query.eq('is_featured', featured === 'true')
  if (search) {
    // Remove PostgREST filter syntax characters from the user term.
    const safe = search.replace(/[%,()*"']/g, ' ').trim()
    if (safe) {
      query = query.or(`title.ilike.%${safe}%,excerpt.ilike.%${safe}%,content.ilike.%${safe}%`)
    }
  }

  const from = (page - 1) * pageSize
  const { data, error, count } = await query
    .order('is_featured', { ascending: false })
    .order('id', { ascending: false })
    .range(from, from + pageSize - 1)
  if (error) return fail(500, 'Could not load articles')

  const total = count ?? 0
  return json({
    articles: (data || []).map(cardOut),
    total,
    page,
    page_size: pageSize,
    total_pages: total ? Math.ceil(total / pageSize) : 0,
    categories: ARTICLE_CATEGORIES,
  })
}

export async function articleCategories(): Promise<Response> {
  const client = publicClient()
  const { data, error } = await client
    .from('article').select('category').eq('is_published', true)
  if (error) return fail(500, 'Could not load categories')
  const counts: Record<string, number> = {}
  for (const row of data || []) counts[row.category] = (counts[row.category] || 0) + 1
  return json({
    categories: ARTICLE_CATEGORIES.map((name) => ({ name, article_count: counts[name] || 0 })),
  })
}

export async function getArticle(slug: string): Promise<Response> {
  const client = publicClient()
  const { data, error } = await client
    .from('article').select('*').eq('slug', slug).eq('is_published', true).maybeSingle()
  if (error) return fail(500, 'Could not load the article')
  if (!data) return fail(404, 'Article not found')
  return json({ ...cardOut(data), content: data.content })
}

/** Published articles as grounding candidates (RLS prevents unpublished leakage). */
export async function loadPublishedArticles(): Promise<LibraryArticle[]> {
  const client = publicClient()
  const { data } = await client
    .from('article')
    .select('id, slug, title, excerpt, content, category, source_organization')
    .eq('is_published', true)
  return (data || []) as LibraryArticle[]
}

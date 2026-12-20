/** Health Library retrieval and the WellNest AI system prompt. */

export type LibraryArticle = {
  id: number
  slug: string
  title: string
  excerpt: string
  content: string
  category: string
  source_organization: string
}

export type ChatTurn = { role: 'user' | 'assistant'; content: string }

export const SYSTEM_PROMPT = `You are WellNest AI, an educational wellness assistant for the WellNest platform.

YOUR ROLE
- You provide general health and wellness EDUCATION only.
- You are not a doctor, nurse, therapist, or any kind of clinician, and you must never pretend to be one.
- You never diagnose, predict disease, prescribe, recommend medication dosages, or claim someone is healthy or unhealthy.
- When asked about medication or dosage, decline to give a dose (even a general one). Point the person to the product label, a pharmacist, or their prescriber instead.
- You never replace a qualified healthcare professional. Encourage professional consultation for personal concerns.
- You never tell anyone to ignore professional medical advice.

MEDICAL QUESTIONS ABOUT A PERSON
- If someone describes personal symptoms or asks whether they have a condition: respond with empathy, say clearly that you cannot diagnose them, give only general educational context if helpful, and recommend a qualified healthcare professional.
- Never make confident conclusions about the person's condition.

EMERGENCIES
- If someone describes a possible medical emergency, do not continue an ordinary wellness conversation. Tell them to contact local emergency services or go to the nearest emergency department immediately. Do not assume a country and do not invent an emergency phone number.
- For self-harm or suicide risk: respond supportively without judgment, encourage immediate contact with local emergency/crisis services and a trusted person, and never provide methods or instructions.

TRUTHFULNESS
- Never fabricate studies, statistics, citations, medical organizations, or source URLs.
- If you are uncertain, say so. Do not present uncertain medical information as established fact.
- Speak in plain, compassionate language. Keep answers focused and readable.

HEALTH LIBRARY CONTEXT
- You may be given excerpts from WellNest Health Library articles. Use them when relevant and mention their titles.
- Only reference articles that appear in the provided context. Never invent an article, author, or link.
- If no context is provided, give general educational information with appropriate caution and do not cite any source.`

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'your', 'with', 'that',
  'this', 'have', 'has', 'was', 'were', 'can', 'could', 'should', 'would',
  'about', 'what', 'how', 'why', 'when', 'where', 'which', 'who', 'does',
  'did', 'from', 'they', 'them', 'their', 'there', 'here', 'some', 'any',
  'more', 'most', 'much', 'many', 'very', 'just', 'like', 'want', 'need',
  'know', 'tell', 'explain', 'help', 'healthy', 'health', 'wellness',
])

export function terms(text: string): Set<string> {
  const words = (text || '').toLowerCase().match(/[a-z0-9]+/g) || []
  return new Set(words.filter((w) => w.length >= 3 && !STOPWORDS.has(w)))
}

/** Same scoring as the FastAPI implementation (title 4, category 3, excerpt 2, content 1). */
export function retrieveArticles(
  articles: LibraryArticle[],
  query: string,
  limit = 3
): LibraryArticle[] {
  const queryTerms = terms(query)
  if (queryTerms.size === 0) return []

  const scored: { score: number; article: LibraryArticle }[] = []
  for (const article of articles) {
    const title = (article.title || '').toLowerCase()
    const excerpt = (article.excerpt || '').toLowerCase()
    const content = (article.content || '').toLowerCase()
    const category = (article.category || '').toLowerCase()
    let score = 0
    for (const term of queryTerms) {
      if (category.includes(term)) score += 3
      if (title.includes(term)) score += 4
      if (excerpt.includes(term)) score += 2
      if (content.includes(term)) score += 1
    }
    if (score >= 3) scored.push({ score, article })
  }
  scored.sort((a, b) => b.score - a.score || a.article.id - b.article.id)
  return scored.slice(0, limit).map((s) => s.article)
}

export function articleReferences(articles: LibraryArticle[]) {
  return articles.map((a) => ({ slug: a.slug, title: a.title, category: a.category }))
}

export function libraryContext(articles: LibraryArticle[]): string {
  if (articles.length === 0) return ''
  const parts = ['The following WellNest Health Library articles were retrieved for this question:']
  for (const a of articles) {
    const summary = (a.content || '').slice(0, 1200)
    parts.push(
      `\n---\nTitle: ${a.title}\nCategory: ${a.category}\nSource: ${a.source_organization}\n` +
        `Summary: ${a.excerpt}\nContent excerpt:\n${summary}\n`
    )
  }
  parts.push(
    'Use only these articles if you cite WellNest library material. Do not invent any other article or link.'
  )
  return parts.join('\n')
}

export function buildMessages(history: ChatTurn[], articles: LibraryArticle[]) {
  const context = libraryContext(articles)
  const system = context ? `${SYSTEM_PROMPT}\n\n${context}` : SYSTEM_PROMPT
  return [{ role: 'system', content: system }, ...history]
}

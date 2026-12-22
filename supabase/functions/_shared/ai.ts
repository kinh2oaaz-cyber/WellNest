import { AuthContext } from './auth.ts'
import { fail, json } from './http.ts'
import {
  articleReferences,
  buildMessages,
  ChatTurn,
  LibraryArticle,
  retrieveArticles,
} from './library.ts'
import { CRISIS, crisisResponse, detectSafetyConcern, EMERGENCY, emergencyResponse } from './safety.ts'
import { loadPublishedArticles } from './articles.ts'

const numEnv = (name: string, fallback: number) => {
  const raw = Deno.env.get(name)
  const value = raw ? Number(raw) : NaN
  return Number.isFinite(value) ? value : fallback
}

const AI_MODEL = Deno.env.get('AI_MODEL') || 'openai/gpt-oss-120b'
const AI_API_BASE_URL = Deno.env.get('AI_API_BASE_URL') || 'https://api.groq.com/openai/v1'
// "groq" (default) or "dxgpt" (educational medical Q&A provider).
const AI_PROVIDER = (Deno.env.get('AI_PROVIDER') || 'groq').toLowerCase()
const DXGPT_API_BASE_URL = Deno.env.get('DXGPT_API_BASE_URL') || 'https://dxgpt-apim.azure-api.net/api'
const AI_TIMEOUT_SECONDS = numEnv('AI_TIMEOUT_SECONDS', 30)
const AI_MAX_INPUT_CHARS = numEnv('AI_MAX_INPUT_CHARS', 2000)
const AI_MAX_HISTORY_MESSAGES = numEnv('AI_MAX_HISTORY_MESSAGES', 20)
const AI_RATE_LIMIT_PER_MINUTE = numEnv('AI_RATE_LIMIT_PER_MINUTE', 10)
const AI_MAX_MESSAGES_PER_CONVERSATION = numEnv('AI_MAX_MESSAGES_PER_CONVERSATION', 100)
const AI_MAX_CONVERSATIONS = numEnv('AI_MAX_CONVERSATIONS', 50)
const AI_MAX_OUTPUT_TOKENS = numEnv('AI_MAX_OUTPUT_TOKENS', 1024)

class ProviderUnavailable extends Error {}
class ProviderError extends Error {}

async function callGroq(messages: ChatTurn[] | { role: string; content: string }[]): Promise<string> {
  const key = Deno.env.get('GROQ_API_KEY')
  if (!key) throw new ProviderUnavailable()

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_SECONDS * 1000)
  let response: Response
  try {
    response = await fetch(`${AI_API_BASE_URL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: AI_MODEL,
        messages,
        temperature: 0.4,
        max_tokens: AI_MAX_OUTPUT_TOKENS,
      }),
      signal: controller.signal,
    })
  } catch {
    throw new ProviderUnavailable()
  } finally {
    clearTimeout(timer)
  }

  if (response.status === 429 || response.status >= 500) throw new ProviderUnavailable()
  if (response.status !== 200) throw new ProviderError()

  try {
    const data = await response.json()
    const content = data?.choices?.[0]?.message?.content
    if (typeof content !== 'string' || !content.trim()) throw new Error('empty')
    return content.trim()
  } catch {
    throw new ProviderError()
  }
}

/**
 * Educational medical Q&A through the DxGPT `/ask` endpoint.
 *
 * Only `/ask` is used. The diagnostic `/diagnose` endpoint is intentionally
 * NOT integrated: WellNest never diagnoses or predicts disease.
 */
async function callDxGpt(question: string): Promise<string> {
  const key = Deno.env.get('DXGPT_API_KEY')
  if (!key) throw new ProviderUnavailable()

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_SECONDS * 1000)
  try {
    const response = await fetch(`${DXGPT_API_BASE_URL.replace(/\/$/, '')}/ask`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        description: question,
        myuuid: crypto.randomUUID(),
        lang: 'en',
        timezone: 'UTC',
        countryCode: 'US',
        response_mode: 'direct',
      }),
      signal: controller.signal,
    })

    if (response.status === 429 || response.status >= 500) throw new ProviderUnavailable()
    if (!response.ok) throw new ProviderError()

    const data = await response.json()
    const answer = typeof data?.medicalAnswer === 'string' ? data.medicalAnswer.trim() : ''
    if (!answer) throw new ProviderError()
    // Remove dangling citation markers (the provider does not expose sources).
    return answer
      .replace(/\[\d+\]/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .trim()
  } catch (error) {
    if (error instanceof ProviderUnavailable || error instanceof ProviderError) throw error
    throw new ProviderUnavailable()
  } finally {
    clearTimeout(timer)
  }
}

function messageOut(row: Record<string, unknown>) {
  let references: unknown[] = []
  if (typeof row.references_json === 'string') {
    try {
      references = JSON.parse(row.references_json)
    } catch {
      references = []
    }
  }
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    safety_flag: row.safety_flag,
    references: Array.isArray(references) ? references : [],
    created_at: row.created_at,
  }
}

export async function chat(auth: AuthContext, body: Record<string, unknown>): Promise<Response> {
  const message = String(body.message ?? '').trim()
  if (!message) return fail(422, 'Message cannot be empty')
  if (message.length > 10000) return fail(422, 'Message is too long')
  if (message.length > AI_MAX_INPUT_CHARS) {
    return fail(400, `Message is too long (maximum ${AI_MAX_INPUT_CHARS} characters).`)
  }

  // Rate limit (database-based, shared across instances).
  const windowStart = new Date(Date.now() - 60_000).toISOString()
  const recent = await auth.client
    .from('ai_message').select('id', { count: 'exact', head: true })
    .eq('owner_id', auth.user.id).eq('role', 'user').gte('created_at', windowStart)
  if ((recent.count ?? 0) >= AI_RATE_LIMIT_PER_MINUTE) {
    return fail(429, 'Too many messages. Please wait a minute and try again.')
  }

  let conversationId = body.conversation_id == null ? null : Number(body.conversation_id)
  let title = ''
  if (conversationId !== null) {
    if (!Number.isInteger(conversationId) || conversationId < 1) return fail(422, 'Invalid conversation_id')
    const existing = await auth.client
      .from('ai_conversation').select('id, title')
      .eq('id', conversationId).eq('owner_id', auth.user.id).maybeSingle()
    if (existing.error) return fail(500, 'Could not load the conversation')
    if (!existing.data) return fail(404, 'Conversation not found')
    title = existing.data.title
  } else {
    const count = await auth.client
      .from('ai_conversation').select('id', { count: 'exact', head: true }).eq('owner_id', auth.user.id)
    if ((count.count ?? 0) >= AI_MAX_CONVERSATIONS) {
      return fail(400, 'You have reached the conversation limit. Please delete an older conversation first.')
    }
    const now = new Date().toISOString()
    const created = await auth.client
      .from('ai_conversation')
      .insert({ owner_id: auth.user.id, title: message.slice(0, 60) + (message.length > 60 ? '...' : ''), created_at: now, updated_at: now })
      .select('id, title').single()
    if (created.error) return fail(500, 'Could not create the conversation')
    conversationId = created.data.id
    title = created.data.title
  }

  const messageCount = await auth.client
    .from('ai_message').select('id', { count: 'exact', head: true }).eq('conversation_id', conversationId)
  if ((messageCount.count ?? 0) >= AI_MAX_MESSAGES_PER_CONVERSATION) {
    return fail(400, 'This conversation is full. Please start a new conversation.')
  }

  const historyResult = await auth.client
    .from('ai_message').select('role, content')
    .eq('conversation_id', conversationId)
    .order('id', { ascending: false })
    .limit(AI_MAX_HISTORY_MESSAGES)
  if (historyResult.error) return fail(500, 'Could not load the conversation')
  const history: ChatTurn[] = [...(historyResult.data || [])].reverse().map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.content,
  }))
  history.push({ role: 'user', content: message })

  const safety = detectSafetyConcern(message)
  let replyText = ''
  let references: ReturnType<typeof articleReferences> = []

  if (safety === EMERGENCY) {
    replyText = emergencyResponse()
  } else if (safety === CRISIS) {
    replyText = crisisResponse()
  } else {
    let articles: LibraryArticle[] = []
    try {
      articles = retrieveArticles(await loadPublishedArticles(), message)
      if (AI_PROVIDER === 'dxgpt') {
        const answer = await callDxGpt(message)
        replyText = `${answer}\n\nThis is general educational information, not a diagnosis. For personal concerns, consult a qualified healthcare professional.`
      } else {
        replyText = await callGroq(buildMessages(history, articles))
      }
      references = articleReferences(articles)
    } catch (error) {
      if (error instanceof ProviderUnavailable) {
        return fail(503, 'WellNest AI is temporarily unavailable. Please try again in a moment.')
      }
      if (error instanceof ProviderError) {
        return fail(502, 'WellNest AI returned an unexpected response. Please try again.')
      }
      return fail(500, 'WellNest AI could not respond. Please try again.')
    }
  }

  const now = new Date().toISOString()
  const userInsert = await auth.client
    .from('ai_message')
    .insert({ owner_id: auth.user.id, conversation_id: conversationId, role: 'user', content: message, created_at: now })
    .select().single()
  if (userInsert.error) return fail(500, 'Could not save your message')

  const assistantInsert = await auth.client
    .from('ai_message')
    .insert({
      owner_id: auth.user.id,
      conversation_id: conversationId,
      role: 'assistant',
      content: replyText,
      safety_flag: safety,
      references_json: references.length ? JSON.stringify(references) : null,
      created_at: new Date().toISOString(),
    })
    .select().single()
  if (assistantInsert.error) {
    await auth.client.from('ai_message').delete().eq('id', userInsert.data.id)
    return fail(500, 'Could not save the reply')
  }

  await auth.client.from('ai_conversation').update({ updated_at: new Date().toISOString() }).eq('id', conversationId)

  return json({
    conversation_id: conversationId,
    title,
    user_message: messageOut(userInsert.data),
    assistant_message: messageOut(assistantInsert.data),
    references,
    safety,
  })
}

export async function listConversations(auth: AuthContext): Promise<Response> {
  const result = await auth.client
    .from('ai_conversation').select('id, title, created_at, updated_at')
    .eq('owner_id', auth.user.id)
    .order('updated_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(100)
  if (result.error) return fail(500, 'Could not load conversations')

  const messages = await auth.client
    .from('ai_message').select('conversation_id').eq('owner_id', auth.user.id)
  const counts: Record<number, number> = {}
  for (const row of messages.data || []) counts[row.conversation_id] = (counts[row.conversation_id] || 0) + 1

  return json({
    conversations: (result.data || []).map((c) => ({
      id: c.id,
      title: c.title,
      message_count: counts[c.id] || 0,
      created_at: c.created_at,
      updated_at: c.updated_at,
    })),
    total: (result.data || []).length,
  })
}

export async function getConversation(auth: AuthContext, id: number): Promise<Response> {
  const conversation = await auth.client
    .from('ai_conversation').select('id, title, created_at, updated_at')
    .eq('id', id).eq('owner_id', auth.user.id).maybeSingle()
  if (conversation.error) return fail(500, 'Could not load the conversation')
  if (!conversation.data) return fail(404, 'Conversation not found')

  const messages = await auth.client
    .from('ai_message').select('*').eq('conversation_id', id).eq('owner_id', auth.user.id)
    .order('id', { ascending: true }).limit(AI_MAX_MESSAGES_PER_CONVERSATION + 10)
  if (messages.error) return fail(500, 'Could not load messages')

  return json({
    id: conversation.data.id,
    title: conversation.data.title,
    created_at: conversation.data.created_at,
    updated_at: conversation.data.updated_at,
    messages: (messages.data || []).map(messageOut),
  })
}

export async function deleteConversation(auth: AuthContext, id: number): Promise<Response> {
  const conversation = await auth.client
    .from('ai_conversation').select('id').eq('id', id).eq('owner_id', auth.user.id).maybeSingle()
  if (conversation.error) return fail(500, 'Could not delete the conversation')
  if (!conversation.data) return fail(404, 'Conversation not found')

  const deletedMessages = await auth.client
    .from('ai_message').delete().eq('conversation_id', id).eq('owner_id', auth.user.id)
  if (deletedMessages.error) return fail(500, 'Could not delete the conversation')
  const deleted = await auth.client
    .from('ai_conversation').delete().eq('id', id).eq('owner_id', auth.user.id)
  if (deleted.error) return fail(500, 'Could not delete the conversation')
  return json({ message: 'Conversation deleted', conversation_id: id })
}

export async function clearConversations(auth: AuthContext): Promise<Response> {
  const messages = await auth.client.from('ai_message').delete().eq('owner_id', auth.user.id)
  if (messages.error) return fail(500, 'Could not clear history')
  const conversations = await auth.client.from('ai_conversation').delete().eq('owner_id', auth.user.id)
  if (conversations.error) return fail(500, 'Could not clear history')
  return json({ message: 'Conversation history cleared' })
}

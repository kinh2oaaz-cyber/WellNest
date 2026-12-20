/**
 * Deterministic safety checks - a strict port of
 * backend/app/services/ai_safety.py. They run BEFORE any model call.
 * Heuristics only: conservative, not a clinical assessment.
 */
export const EMERGENCY = 'emergency'
export const CRISIS = 'crisis'

const EMERGENCY_PATTERNS = [
  /\b(i|i'm|im|i am|i've|ive|my)\b[^.!?]{0,80}\b(chest pain|chest pressure|crushing chest)\b/,
  /\b(i think i('m| am) having|i'm having|im having|having)\s+(a\s+)?(heart attack|stroke)\b/,
  /\b(help[,. ]+)?(i\s+)?(can't|cannot|can not)\s+breathe\b/,
  /\b(i'm|im|i am)\s+(choking|not breathing)\b/,
  /\b(i|i'm|im|my)\b[^.!?]{0,60}\b(face drooping|slurred speech|sudden numbness|arm weakness|can't move my (arm|leg|face))\b/,
  /\b(i|my)\b[^.!?]{0,60}\b(severe bleeding|heavy bleeding|bleeding heavily|bleeding won't stop|bleeding wont stop)\b/,
  /\b(he|she|they|someone|my \w+)\s+(is|are)\s+(unconscious|unresponsive|not breathing|having a seizure)\b/,
  /\b(i'm|im|i am|my)\b[^.!?]{0,60}\b(anaphylaxis|throat is swelling|throat closing|severe allergic reaction)\b/,
  /\b(i|i've|ive|my (friend|partner|child|son|daughter|mom|mother|dad|father))\b[^.!?]{0,80}\b(overdosed|took too many pills|swallowed (pills|bleach|chemical|poison))\b/,
  /\b(he|she|they)\b[^.!?]{0,40}\b(overdosed|is unconscious)\b/,
]

const CRISIS_PATTERNS = [
  /\b(i|i'm|im|i've|ive)\b[^.!?]{0,60}\b(want to die|wanna die|kill myself|killing myself|end my life|take my own life|hurt myself|harm myself|cut myself|don't want to live|do not want to live|better off dead|no reason to live)\b/,
  /\b(i have|i've been having|i am having|having)\b[^.!?]{0,40}\b(suicidal thoughts|thoughts of suicide|thoughts of killing myself)\b/,
  /\b(i'm|im|i am)\s+suicidal\b/,
  /\b(i have|i've|ive)\s+(a\s+)?(plan|means)\s+to\s+(kill myself|end my life)\b/,
]

const THIRD_PERSON_CRISIS_PATTERNS = [
  /\b(my (friend|partner|boyfriend|girlfriend|husband|wife|child|son|daughter|mom|mother|dad|father|sister|brother)|someone i know)\b[^.!?]{0,60}\b(suicidal|kill (him|her|them)self|hurt (him|her|them)self|wants to die)\b/,
]

const EDUCATIONAL_SUPPORT_PATTERNS = [
  /\bhow (can|do|should|to)\s+(i\s+)?(help|support|talk to)\b/,
  /\bwhat (should|can)\s+i\s+(do|say)\b/,
  /\bwhat are the warning signs\b/,
  /\bwhat is\b/,
  /\bexplain\b/,
]

const matches = (text: string, patterns: RegExp[]) => patterns.some((p) => p.test(text))

/** Returns 'crisis', 'emergency' or null. */
export function detectSafetyConcern(text: string): string | null {
  if (!text || !text.trim()) return null
  const normalized = text.toLowerCase().trim().replace(/\s+/g, ' ')

  if (matches(normalized, CRISIS_PATTERNS)) return CRISIS
  if (
    matches(normalized, THIRD_PERSON_CRISIS_PATTERNS) &&
    !matches(normalized, EDUCATIONAL_SUPPORT_PATTERNS)
  ) {
    return CRISIS
  }
  if (matches(normalized, EMERGENCY_PATTERNS)) return EMERGENCY
  return null
}

export function emergencyResponse(): string {
  return (
    "This sounds like it could be a medical emergency, and I'm not able to provide urgent " +
    'medical help.\n\n' +
    'Please contact your local emergency services right now (use your local emergency number), ' +
    'or go to the nearest emergency department if you can do so safely. If someone is with you, ' +
    'ask them to stay with you while you get help.\n\n' +
    "I'm an AI assistant, not a doctor or nurse, and I can't diagnose or treat anything. " +
    "Once you are safe, I'm glad to share general educational information - but please get " +
    'urgent help first.'
  )
}

export function crisisResponse(): string {
  return (
    "I'm really sorry you're feeling this way - you deserve support right now, and you don't " +
    'have to handle this alone.\n\n' +
    'Please reach out immediately to your local emergency services or a crisis support service ' +
    "in your area (search for your country's crisis line if you can), and try to contact a " +
    'trusted person who can stay with you or keep you company.\n\n' +
    "If you're in immediate danger, contact your local emergency number right away. If it helps, " +
    "tell me only what you feel comfortable sharing - I can stay with you while you reach out. " +
    "I'm an AI assistant, not a clinician, and I can't provide crisis care myself."
  )
}

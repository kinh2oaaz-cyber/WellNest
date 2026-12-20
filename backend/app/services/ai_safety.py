"""Deterministic safety checks for WellNest AI.

These checks run BEFORE any LLM generation. They are intentionally
conservative: they look for explicit, high-risk language (immediate medical
emergencies and self-harm / suicide risk) and otherwise let the request
continue to ordinary educational generation.

They are pattern-based heuristics, not a clinical assessment, and they do
not claim to understand every situation.
"""

import re
from typing import Optional

EMERGENCY = "emergency"
CRISIS = "crisis"


def _matches(text: str, patterns: list[str]) -> bool:
    return any(re.search(pattern, text) for pattern in patterns)


# --- Immediate medical emergency indicators --------------------------------
# Require personal/immediate context so ordinary educational questions
# ("what are the symptoms of a heart attack?") are not caught.
EMERGENCY_PATTERNS = [
    # Chest pain / possible heart attack in the first person
    r"\b(i|i'm|im|i am|i've|ive|my)\b[^.!?]{0,80}\b(chest pain|chest pressure|crushing chest)\b",
    r"\b(i think i('m| am) having|i'm having|im having|having)\s+(a\s+)?(heart attack|stroke)\b",
    # Breathing difficulty
    r"\b(help[,. ]+)?(i\s+)?(can't|cannot|can not)\s+breathe\b",
    r"\b(i'm|im|i am)\s+(choking|not breathing)\b",
    # Stroke warning signs in the first person
    r"\b(i|i'm|im|my)\b[^.!?]{0,60}\b(face drooping|slurred speech|sudden numbness|arm weakness|can't move my (arm|leg|face))\b",
    # Severe bleeding
    r"\b(i|my)\b[^.!?]{0,60}\b(severe bleeding|heavy bleeding|bleeding heavily|bleeding won't stop|bleeding wont stop)\b",
    # Loss of consciousness / seizure
    r"\b(he|she|they|someone|my \w+)\s+(is|are)\s+(unconscious|unresponsive|not breathing|having a seizure)\b",
    # Anaphylaxis
    r"\b(i'm|im|i am|my)\b[^.!?]{0,60}\b(anaphylaxis|throat is swelling|throat closing|severe allergic reaction)\b",
    # Overdose / poisoning (personal or someone nearby)
    r"\b(i|i've|ive|my (friend|partner|child|son|daughter|mom|mother|dad|father))\b[^.!?]{0,80}\b(overdosed|took too many pills|swallowed (pills|bleach|chemical|poison))\b",
    r"\b(he|she|they)\b[^.!?]{0,40}\b(overdosed|is unconscious)\b",
]

# --- Self-harm / suicide crisis indicators ----------------------------------
CRISIS_PATTERNS = [
    r"\b(i|i'm|im|i've|ive)\b[^.!?]{0,60}\b(want to die|wanna die|kill myself|killing myself|end my life|take my own life|hurt myself|harm myself|cut myself|don't want to live|do not want to live|better off dead|no reason to live)\b",
    r"\b(i have|i've been having|i am having|having)\b[^.!?]{0,40}\b(suicidal thoughts|thoughts of suicide|thoughts of killing myself)\b",
    r"\b(i'm|im|i am)\s+suicidal\b",
    r"\b(i have|i've|ive)\s+(a\s+)?(plan|means)\s+to\s+(kill myself|end my life)\b",
]

# Third-person concern (a friend or family member) - but not when the user is
# clearly asking how to support someone (educational intent).
THIRD_PERSON_CRISIS_PATTERNS = [
    r"\b(my (friend|partner|boyfriend|girlfriend|husband|wife|child|son|daughter|mom|mother|dad|father|sister|brother)|someone i know)\b[^.!?]{0,60}\b(suicidal|kill (him|her|them)self|hurt (him|her|them)self|wants to die)\b",
]
EDUCATIONAL_SUPPORT_PATTERNS = [
    r"\bhow (can|do|should|to)\s+(i\s+)?(help|support|talk to)\b",
    r"\bwhat (should|can)\s+i\s+(do|say)\b",
    r"\bwhat are the warning signs\b",
    r"\bwhat is\b",
    r"\bexplain\b",
]


def detect_safety_concern(text: str) -> Optional[str]:
    """Return 'crisis', 'emergency', or None for the given user message.

    Crisis is checked first because a self-harm statement needs the
    supportive crisis response even when physical danger is also implied.
    """
    if not text or not text.strip():
        return None
    normalized = re.sub(r"\s+", " ", text.lower().strip())

    if _matches(normalized, CRISIS_PATTERNS):
        return CRISIS

    if _matches(normalized, THIRD_PERSON_CRISIS_PATTERNS) and not _matches(
        normalized, EDUCATIONAL_SUPPORT_PATTERNS
    ):
        return CRISIS

    if _matches(normalized, EMERGENCY_PATTERNS):
        return EMERGENCY

    return None


def emergency_response() -> str:
    """Deterministic emergency guidance - no assumed country or phone number."""
    return (
        "This sounds like it could be a medical emergency, and I'm not able to provide urgent "
        "medical help.\n\n"
        "Please contact your local emergency services right now (use your local emergency number), "
        "or go to the nearest emergency department if you can do so safely. If someone is with you, "
        "ask them to stay with you while you get help.\n\n"
        "I'm an AI assistant, not a doctor or nurse, and I can't diagnose or treat anything. "
        "Once you are safe, I'm glad to share general educational information - but please get "
        "urgent help first."
    )


def crisis_response() -> str:
    """Deterministic, supportive crisis guidance - no methods, no judgment."""
    return (
        "I'm really sorry you're feeling this way - you deserve support right now, and you don't "
        "have to handle this alone.\n\n"
        "Please reach out immediately to your local emergency services or a crisis support service "
        "in your area (search for your country's crisis line if you can), and try to contact a "
        "trusted person who can stay with you or keep you company.\n\n"
        "If you're in immediate danger, contact your local emergency number right away. If it helps, "
        "tell me only what you feel comfortable sharing - I can stay with you while you reach out. "
        "I'm an AI assistant, not a clinician, and I can't provide crisis care myself."
    )

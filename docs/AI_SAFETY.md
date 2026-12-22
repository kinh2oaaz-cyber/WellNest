# WellNest AI Safety

This document describes how WellNest AI behaves and what safeguards are actually implemented. It is not a certification.

## Deployment note (Milestone 12)

**Provider note:** the Edge Function can use Groq (default) or the DxGPT educational API via `AI_PROVIDER`. Only DxGPT's `/ask` (general medical education) endpoint is integrated - its `/diagnose` (differential diagnosis) endpoint is deliberately not used, because WellNest never diagnoses or predicts disease. DxGPT answers are always followed by WellNest's own "not a diagnosis - consult a professional" disclaimer, and the deterministic emergency/crisis checks run before either provider.

WellNest AI now also runs through the Supabase Edge Function `api` (`supabase/functions/_shared/safety.ts`). The deterministic safety rules, emergency/crisis templates and the system prompt are a strict port of the FastAPI implementation (`backend/app/services/ai_safety.py`), so both stacks behave identically. The Groq key is a Supabase Edge Function secret, never exposed to the browser. A live check against the deployed function verified emergency and crisis handling without calling the model, and real educational replies with real Health Library references.

## 1. Purpose and role

WellNest AI is an **educational wellness assistant**. It explains general health and wellness concepts, sleep, nutrition, physical activity, mental wellbeing, preventive care and self-care, and can point to WellNest Health Library articles.

It is **not** a clinician, therapist, or emergency service, and it never claims to be one. Every response is AI-generated and the interface clearly discloses this.

## 2. Boundaries (system prompt + product rules)

The assistant must never:
- Diagnose or predict a disease or condition.
- Prescribe medication or recommend a dosage (even a general one); it points to the product label, a pharmacist, or the prescriber.
- Claim a person is healthy or unhealthy.
- Replace a qualified professional or tell anyone to ignore medical advice.
- Present uncertain medical information as fact.
- Fabricate studies, organizations, citations, links, or statistics.
- Claim access to medical records.
- Encourage dangerous self-treatment.

If a user describes personal symptoms, the assistant expresses empathy, states it cannot diagnose, may give general educational context, and recommends professional care.

## 3. Deterministic safety checks

Before any model call, `app/services/ai_safety.py` scans the message with conservative pattern rules for:
- **Medical emergencies** (first-person/immediate context): severe chest pain, can't breathe, stroke signs, severe bleeding, unconsciousness/seizure, anaphylaxis, overdose/poisoning.
- **Self-harm/suicide risk**: explicit intent or ideation in the first person, or concern about a friend/family member (unless the message is clearly asking how to support someone).

Educational questions ("What are the symptoms of a heart attack?", "What is suicide prevention?") are not blocked.

When flagged, the LLM is **not called**; a fixed safe response is returned:
- **Emergency**: contact local emergency services (no country assumed, no invented phone numbers) or go to the nearest emergency department; ask someone nearby to stay.
- **Crisis**: supportive, non-judgmental message encouraging local emergency/crisis services and a trusted person; no methods or instructions.

These checks are heuristics - they do not understand every situation - and are tested independently of the model (`tests/test_ai.py`).

## 4. Health Library grounding

- Relevant **published** articles are retrieved from the database by term scoring (never unpublished ones).
- Bounded article context is added to the system prompt; the model is told to use only those articles and never invent sources.
- Reference chips shown to the user are built from the actual retrieved database rows (stored with the message), never from model text - so a fabricated citation cannot reach the UI as a reference.
- If nothing relevant is found, the model answers cautiously without citing anything.

## 5. Privacy

- Conversations are stored per authenticated user and are only accessible to their owner (404 for others).
- Users can delete a conversation or clear all history; messages are deleted with the conversation.
- Conversation content is not logged and is not used for model training.
- Messages are sent to the Groq API for generation; provider retention policies apply.

## 6. Limits and failure handling

- AI input length, history length, output tokens, per-minute rate and conversation size are capped.
- Missing credentials → 503; provider timeout/unreachable → 503; provider error or malformed response → 502. No credentials, prompts, or stack traces are returned or logged.
- The UI shows honest error states with retry, never simulated replies.

## 7. Testing

- Deterministic safety tests (emergency, crisis, ordinary educational prompts) run without the model.
- Mocked-provider tests cover persistence, ownership, references, limits and failures.
- Live provider checks (when a key is configured) verified real replies and real references; emergency handling was verified live in the browser.
- The medication prompt was observed including general OTC label figures; the system prompt was tightened to decline even general doses, and a live re-check produced no mg figures. This remains model-dependent.

## 8. Known limitations

- Pattern-based detection can miss paraphrased or indirect emergencies, and can occasionally flag non-urgent messages.
- The model can still produce inaccurate or incomplete health information; users are told to verify with a professional.
- Article retrieval is keyword-based, so relevance can be imperfect (references are real, but may be loosely related).
- Library articles are educational summaries, not clinically reviewed.
- The assistant is not a substitute for emergency services or professional care.

## 9. Emergency and crisis behavior

If you or someone else may be in danger, contact local emergency services immediately. WellNest AI cannot dispatch help.

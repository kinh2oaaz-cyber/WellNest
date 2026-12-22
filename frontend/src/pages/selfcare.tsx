import { useEffect, useMemo, useRef, useState } from 'react'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { BotanicalImage } from '../components/common/BotanicalImage'
import wellnessLeaves from '../assets/wellness-leaves.jpg'
import {
  Wind,
  Flower2,
  Heart,
  Sparkles,
  Clock,
  Play,
  Pause,
  Square,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  Sun,
  BookOpen,
  X,
  Accessibility,
} from 'lucide-react'
import { apiFetch } from '../services/api'

type Category = 'All' | 'Breathing' | 'Mindfulness' | 'Relaxation' | 'Stress Management' | 'Daily Self-Care'

type Activity = {
  id: string
  title: string
  category: Exclude<Category, 'All'>
  duration: string
  description: string
  benefits: string[]
  steps: string[]
  caution?: string
  breathing?: {
    pattern: { label: string; seconds: number; scale: number }[]
    suggestedMinutes: number[]
    defaultMinutes: number
  }
}

const ACTIVITIES: Activity[] = [
  {
    id: 'box-breathing',
    title: 'Box Breathing',
    category: 'Breathing',
    duration: '2–5 minutes',
    description: 'A steady breathing rhythm with gentle holds to help you feel centered.',
    benefits: ['Calm focus', 'Simple rhythm', 'Easy to follow'],
    steps: [
      'Sit comfortably and relax your shoulders.',
      'Breathe in slowly through your nose.',
      'Hold gently only if it feels comfortable.',
      'Breathe out slowly through your mouth.',
      'Rest briefly, then repeat at your own pace.',
    ],
    caution: 'Breathe comfortably. Never force a breath hold. Stop if you feel dizzy or uncomfortable.',
    breathing: {
      pattern: [
        { label: 'Inhale', seconds: 4, scale: 1.25 },
        { label: 'Hold (gentle)', seconds: 4, scale: 1.25 },
        { label: 'Exhale', seconds: 4, scale: 0.85 },
        { label: 'Rest', seconds: 4, scale: 0.85 },
      ],
      suggestedMinutes: [2, 4, 5],
      defaultMinutes: 2,
    },
  },
  {
    id: 'relaxing-breathing',
    title: 'Relaxing Breathing',
    category: 'Breathing',
    duration: '2–4 minutes',
    description: 'A longer exhale pattern that can support a sense of calm.',
    benefits: ['Longer exhale', 'Unwinding pace', 'Evening-friendly'],
    steps: [
      'Get comfortable and soften your jaw.',
      'Inhale gently through your nose.',
      'If comfortable, pause briefly.',
      'Exhale slowly and fully.',
      'Repeat without straining.',
    ],
    caution: 'If holding your breath feels uncomfortable, skip the hold and just breathe in and out slowly. Stop if you feel dizzy or uncomfortable.',
    breathing: {
      pattern: [
        { label: 'Inhale', seconds: 4, scale: 1.25 },
        { label: 'Hold (optional)', seconds: 2, scale: 1.25 },
        { label: 'Exhale', seconds: 6, scale: 0.82 },
      ],
      suggestedMinutes: [2, 3, 4],
      defaultMinutes: 2,
    },
  },
  {
    id: 'simple-deep-breathing',
    title: 'Simple Deep Breathing',
    category: 'Breathing',
    duration: '1–5 minutes',
    description: 'An easy inhale-and-exhale exercise with no breath holds.',
    benefits: ['No holds', 'Beginner-friendly', 'Go at your pace'],
    steps: [
      'Place a hand on your belly if you like.',
      'Inhale slowly and comfortably.',
      'Exhale slowly and comfortably.',
      'Keep the rhythm gentle and natural.',
    ],
    caution: 'Breathe comfortably and naturally. Stop if you feel dizzy or uncomfortable.',
    breathing: {
      pattern: [
        { label: 'Inhale', seconds: 4, scale: 1.25 },
        { label: 'Exhale', seconds: 6, scale: 0.85 },
      ],
      suggestedMinutes: [1, 2, 3, 5],
      defaultMinutes: 2,
    },
  },
  {
    id: 'five-senses-grounding',
    title: 'Five Senses Grounding',
    category: 'Mindfulness',
    duration: '3–5 minutes',
    description: 'Use your senses to gently bring attention to the present moment.',
    benefits: ['Present-moment focus', 'Simple steps', 'Can be done anywhere'],
    steps: [
      'Notice 5 things you can see around you.',
      'Notice 4 things you can feel (texture, temperature, contact).',
      'Notice 3 things you can hear.',
      'Notice 2 things you can smell (or name 2 smells you enjoy).',
      'Notice 1 thing you can taste (or take a sip of water).',
    ],
  },
  {
    id: 'mindful-observation',
    title: 'Mindful Observation',
    category: 'Mindfulness',
    duration: '3 minutes',
    description: 'Choose one object and observe it with curiosity and care.',
    benefits: ['Focus practice', 'Gentle attention', 'No special tools'],
    steps: [
      'Pick a nearby object (a plant, cup, or anything simple).',
      'Look at its color, shape, and texture.',
      'Notice details you usually overlook.',
      'If your mind wanders, gently return to the object.',
      'Take one slow breath before you finish.',
    ],
  },
  {
    id: 'short-mindfulness-pause',
    title: 'Short Mindfulness Pause',
    category: 'Mindfulness',
    duration: '1–2 minutes',
    description: 'A quick reset you can use during a busy day.',
    benefits: ['Quick reset', 'Easy to repeat', 'Desk-friendly'],
    steps: [
      'Pause what you are doing and sit comfortably.',
      'Take one slow breath in and out.',
      'Notice how your body feels right now.',
      'Name one thing you need in this moment (water, stretch, rest).',
      'Return to your day with that small intention.',
    ],
  },
  {
    id: 'body-awareness',
    title: 'Body Awareness',
    category: 'Mindfulness',
    duration: '4 minutes',
    description: 'A gentle head-to-toe check-in to notice sensations without judgment.',
    benefits: ['Body check-in', 'Gentle pace', 'No pressure'],
    steps: [
      'Sit or lie down comfortably.',
      'Notice your forehead and face, then soften them.',
      'Notice your shoulders and arms, letting them rest.',
      'Notice your chest and belly as you breathe naturally.',
      'Notice your legs and feet, then take one easy breath.',
    ],
    caution: 'Move gently and only in ways that feel comfortable for you.',
  },
  {
    id: 'progressive-relaxation',
    title: 'Gentle Progressive Relaxation',
    category: 'Relaxation',
    duration: '5 minutes',
    description: 'Gently tense and release muscle groups to invite relaxation.',
    benefits: ['Release tension', 'Body-based', 'Step-by-step'],
    steps: [
      'Sit or lie down in a comfortable position.',
      'Gently squeeze your shoulders for 3 seconds, then release.',
      'Gently clench your hands for 3 seconds, then release.',
      'Tense your legs gently for 3 seconds, then release.',
      'Notice the feeling of softness and take a slow breath.',
    ],
    caution: 'Keep tension gentle. Skip any body area that feels sore or uncomfortable.',
  },
  {
    id: 'mindful-break',
    title: 'Take a Mindful Break',
    category: 'Relaxation',
    duration: '3 minutes',
    description: 'Step away from what you are doing and reset with a small break.',
    benefits: ['Quick break', 'Screen-free moment', 'Simple routine'],
    steps: [
      'Step away from your screen or task for a moment.',
      'Drink a sip of water or stretch gently.',
      'Look at something far away to rest your eyes.',
      'Take three slow, comfortable breaths.',
      'Choose the next small thing to do.',
    ],
  },
  {
    id: 'calmer-environment',
    title: 'Create a Calmer Environment',
    category: 'Stress Management',
    duration: '5 minutes',
    description: 'Small changes to your space that can make it feel more peaceful.',
    benefits: ['Practical tips', 'Your own space', 'Small steps'],
    steps: [
      'Tidy one small area within reach.',
      'Soften lighting or reduce noise if you can.',
      'Keep water or a comforting item nearby.',
      'Silence non-urgent notifications for a short time.',
      'Take one slow breath and notice the difference.',
    ],
  },
  {
    id: 'everyday-stress-tips',
    title: 'Managing Everyday Stress',
    category: 'Stress Management',
    duration: '4 minutes',
    description: 'Practical, everyday ways to respond to stress with care.',
    benefits: ['Educational', 'Actionable', 'Non-judgmental'],
    steps: [
      'Name what feels stressful right now (one sentence).',
      'Break the next task into one small step.',
      'Take a short pause before responding.',
      'Reach out to someone you trust if it helps.',
      'Do one kind thing for yourself today.',
    ],
    caution: 'This is general wellness education, not clinical treatment. If stress feels overwhelming or persistent, consider reaching out to a qualified professional.',
  },
  {
    id: 'daily-self-care-routine',
    title: 'Build a Simple Daily Self-Care Routine',
    category: 'Daily Self-Care',
    duration: '5–10 minutes',
    description: 'Choose a few small activities to support your day.',
    benefits: ['Personalized choices', 'Small habits', 'Flexible'],
    steps: [
      'Pick one body-care action (water, stretch, rest).',
      'Pick one mind-care action (breathing, pause, journaling).',
      'Pick one connection or joy action (message someone, music, nature).',
      'Choose a time that feels realistic for you.',
      'Keep it small—consistency matters more than perfection.',
    ],
  },
]

const CATEGORIES: Category[] = ['All', 'Breathing', 'Mindfulness', 'Relaxation', 'Stress Management', 'Daily Self-Care']

const categoryMeta: Record<Exclude<Category, 'All'>, { icon: any; color: string; bg: string }> = {
  'Breathing': { icon: Wind, color: 'text-primary-green', bg: 'bg-soft-sage/20' },
  'Mindfulness': { icon: Flower2, color: 'text-secondary-green', bg: 'bg-soft-sage' },
  'Relaxation': { icon: Heart, color: 'text-primary-green', bg: 'bg-soft-mint' },
  'Stress Management': { icon: BookOpen, color: 'text-primary-green', bg: 'bg-soft-sage' },
  'Daily Self-Care': { icon: Sun, color: 'text-green-900', bg: 'bg-soft-mint' },
}

function usePrefersReducedMotion() {
  const [prefers, setPrefers] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setPrefers(mq.matches)
    update()
    mq.addEventListener?.('change', update)
    return () => mq.removeEventListener?.('change', update)
  }, [])
  return prefers
}

export const SelfCare = () => {
  const [selectedCategory, setSelectedCategory] = useState<Category>('All')
  const [activeActivity, setActiveActivity] = useState<Activity | null>(null)
  const [sessionSelections, setSessionSelections] = useState<string[]>([])
  const [completedThisSession, setCompletedThisSession] = useState<string[]>([])
  const [userName, setUserName] = useState<string | null>(null)

  // Optional auth: personalize when signed in, but allow public access per spec.
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await apiFetch(('/api/v1/dashboard'), { credentials: 'include' })
        if (res.ok) {
          const data = await res.json()
          setUserName(data.user?.full_name || null)
        }
      } catch {
        // Public access allowed; no redirect.
      }
    }
    checkAuth()
  }, [])

  const filtered = useMemo(
    () => (selectedCategory === 'All' ? ACTIVITIES : ACTIVITIES.filter(a => a.category === selectedCategory)),
    [selectedCategory]
  )

  const featured = ACTIVITIES.filter(a => ['box-breathing', 'five-senses-grounding', 'mindful-break'].includes(a.id))

  const toggleSelection = (id: string) => {
    setSessionSelections(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  const markCompleted = (id: string) => {
    setCompletedThisSession(prev => (prev.includes(id) ? prev : [...prev, id]))
  }

  return (
    <main className="bg-background-soft min-h-screen">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
        {/* Decorative banner with a botanical gradient overlay */}
        <BotanicalImage
          src={wellnessLeaves}
          alt=""
          variant="gradient"
          reveal
          className="mb-8 h-24 w-full md:h-32"
          imgClassName="h-full"
          overlay={<p className="text-body-sm font-medium text-white">A calmer moment, at your pace.</p>}
        />
        {/* Header */}
        <div className="mb-10">
          <p className="text-primary-green font-medium mb-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            Self-Care Center
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-primary-text mb-3">
            Take a moment for yourself{userName ? `, ${userName.split(' ')[0]}` : ''}
          </h1>
          <p className="text-secondary-text max-w-2xl text-lg">
            Simple breathing, mindfulness, and relaxation activities you can do at your own pace.
            Choose what feels right for you today.
          </p>
          <p className="text-sm text-secondary-text mt-3 max-w-2xl">
            These activities are for general wellness and self-care education. They are not medical or mental health treatment.
          </p>
        </div>

        {/* Current session plan (local only, no fabricated history) */}
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-soft-border mb-10" aria-labelledby="session-plan-heading">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 id="session-plan-heading" className="font-serif text-xl font-bold text-primary-text">Your self-care session (this visit)</h2>
              <p className="text-secondary-text text-sm mt-1">
                Select activities to try now. This list resets when you leave the page and is not saved as medical or personal health history.
              </p>
            </div>
            <div className="flex gap-4 text-sm">
              <div className="bg-background-soft rounded-xl px-4 py-2">
                <span className="text-secondary-text">Selected: </span>
                <span className="font-semibold text-primary-text">{sessionSelections.length}</span>
              </div>
              <div className="bg-background-soft rounded-xl px-4 py-2">
                <span className="text-secondary-text">Completed this visit: </span>
                <span className="font-semibold text-primary-green">{completedThisSession.length}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Featured */}
        <section className="mb-12" aria-labelledby="featured-heading">
          <div className="flex items-center justify-between mb-5">
            <h2 id="featured-heading" className="font-serif text-2xl font-bold text-primary-text">Featured activities</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((a) => (
              <ActivityCard
                key={a.id}
                activity={a}
                selected={sessionSelections.includes(a.id)}
                completed={completedThisSession.includes(a.id)}
                onToggleSelect={() => toggleSelection(a.id)}
                onStart={() => setActiveActivity(a)}
              />
            ))}
          </div>
        </section>

        {/* Categories */}
        <section aria-labelledby="all-activities-heading">
          <h2 id="all-activities-heading" className="font-serif text-2xl font-bold text-primary-text mb-2">Browse activities</h2>
          <p className="text-secondary-text mb-5">Find an activity by category.</p>
          <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Activity categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 ${
                  selectedCategory === cat
                    ? 'bg-primary-green text-white'
                    : 'bg-white text-primary-text border border-soft-border hover:border-soft-sage hover:bg-soft-sage/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((a) => (
              <ActivityCard
                key={a.id}
                activity={a}
                selected={sessionSelections.includes(a.id)}
                completed={completedThisSession.includes(a.id)}
                onToggleSelect={() => toggleSelection(a.id)}
                onStart={() => setActiveActivity(a)}
              />
            ))}
          </div>
        </section>

        {/* Gentle note */}
        <section className="mt-12 bg-soft-mint/40 border border-soft-mint rounded-2xl p-6">
          <h2 className="font-serif text-lg font-bold text-primary-text mb-2">A gentle reminder</h2>
          <p className="text-secondary-text">
            Self-care looks different for everyone. Go at your own pace, skip anything that doesn't feel right, and take breaks when you need them.
            If you're feeling overwhelmed or in crisis, consider reaching out to a trusted person or a qualified professional in your area.
          </p>
        </section>
      </div>

      {/* Activity runner modal */}
      {activeActivity && (
        <ActivityRunner
          activity={activeActivity}
          onClose={() => setActiveActivity(null)}
          onComplete={() => {
            markCompleted(activeActivity.id)
            setActiveActivity(null)
          }}
        />
      )}
    </main>
  )
}

function ActivityCard({
  activity,
  selected,
  completed,
  onToggleSelect,
  onStart,
}: {
  activity: Activity
  selected: boolean
  completed: boolean
  onToggleSelect: () => void
  onStart: () => void
}) {
  const meta = categoryMeta[activity.category]
  const Icon = meta.icon
  return (
    <article className="bg-white rounded-2xl p-6 shadow-sm border border-soft-border flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className={`w-12 h-12 rounded-xl ${meta.bg} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-6 h-6 ${meta.color}`} aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2">
          {completed && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-secondary-green bg-background-soft px-2 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Done this visit
            </span>
          )}
          <span className="text-xs text-secondary-text bg-background-soft px-2 py-1 rounded-full">{activity.category}</span>
        </div>
      </div>
      <h3 className="font-serif text-lg font-bold text-primary-text mb-2">{activity.title}</h3>
      <p className="text-secondary-text text-sm mb-4 flex-1">{activity.description}</p>
      <div className="flex items-center gap-2 text-sm text-secondary-text mb-4">
        <Clock className="w-4 h-4" aria-hidden="true" />
        <span>{activity.duration}</span>
      </div>
      <div className="flex flex-wrap gap-2 mb-5">
        {activity.benefits.map((b) => (
          <span key={b} className="text-xs bg-background-soft text-primary-text px-2 py-1 rounded-full">{b}</span>
        ))}
      </div>
      <div className="flex items-center gap-3 mt-auto">
        <button
          onClick={onStart}
          className="flex-1 inline-flex items-center justify-center gap-2 bg-primary-green text-white px-4 py-2.5 rounded-xl font-medium hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
        >
          <Play className="w-4 h-4" aria-hidden="true" /> Start
        </button>
        <button
          onClick={onToggleSelect}
          className={`px-4 py-2.5 rounded-xl border font-medium text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 ${
            selected ? 'border-primary-green text-primary-green bg-soft-sage/10' : 'border-soft-border text-secondary-text hover:border-soft-sage'
          }`}
          aria-pressed={selected}
          aria-label={selected ? `Remove ${activity.title} from session` : `Add ${activity.title} to session`}
        >
          {selected ? 'Selected' : 'Add to session'}
        </button>
      </div>
    </article>
  )
}
function ActivityRunner({
  activity,
  onClose,
  onComplete,
}: {
  activity: Activity
  onClose: () => void
  onComplete: () => void
}) {
  const reduceMotion = usePrefersReducedMotion()
  const [reduceMotionManual, setReduceMotionManual] = useState(false)
  const effectiveReduceMotion = reduceMotion || reduceMotionManual
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose)

  return (
    <div
      className="fixed inset-0 z-50 bg-primary-text/40 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={activity.title}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-white rounded-3xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto focus:outline-none"
      >
        <div className="sticky top-0 bg-white rounded-t-3xl border-b border-soft-border px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-primary-green font-medium uppercase tracking-wide">{activity.category}</p>
            <h2 className="font-serif text-2xl font-bold text-primary-text">{activity.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-soft-mint text-secondary-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
            aria-label="Close activity"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 md:p-8">
          <p className="text-secondary-text mb-4">{activity.description}</p>
          {activity.caution && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-sm text-amber-900">
              <strong className="font-semibold">Gentle note: </strong>{activity.caution}
            </div>
          )}

          {activity.breathing ? (
            <BreathingExercise
              activity={activity}
              reduceMotion={effectiveReduceMotion}
              onToggleReduceMotion={() => setReduceMotionManual(v => !v)}
              systemReduceMotion={reduceMotion}
              manualReduceMotion={reduceMotionManual}
              onComplete={onComplete}
            />
          ) : (
            <GuidedSteps
              activity={activity}
              onComplete={onComplete}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function BreathingExercise({
  activity,
  reduceMotion,
  onToggleReduceMotion,
  systemReduceMotion,
  manualReduceMotion,
  onComplete,
}: {
  activity: Activity
  reduceMotion: boolean
  onToggleReduceMotion: () => void
  systemReduceMotion: boolean
  manualReduceMotion: boolean
  onComplete: () => void
}) {
  const config = activity.breathing!
  const pattern = config.pattern
  const [durationMin, setDurationMin] = useState(config.defaultMinutes)
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [phaseRemaining, setPhaseRemaining] = useState(config.pattern[0].seconds)
  const [totalRemaining, setTotalRemaining] = useState(config.defaultMinutes * 60)

  // Timestamp-based timing (accurate when tab is throttled/inactive)
  const intervalRef = useRef<number | null>(null)
  const sessionEndRef = useRef<number | null>(null)
  const phaseEndRef = useRef<number | null>(null)
  const phaseIndexRef = useRef(0)
  const totalRemainingRef = useRef(config.defaultMinutes * 60)
  const completedRef = useRef(false)
  const pausedRemainingRef = useRef<{ totalLeftMs: number; phaseLeftMs: number; phaseIdx: number } | null>(null)

  const phase = pattern[phaseIndex]

  const clearTick = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }

  const completeOnce = () => {
    if (completedRef.current) return
    completedRef.current = true
    clearTick()
    sessionEndRef.current = null
    phaseEndRef.current = null
    pausedRemainingRef.current = null
    setRunning(false)
    setPaused(false)
    setCompleted(true)
    setPhaseRemaining(0)
    setTotalRemaining(0)
    totalRemainingRef.current = 0
  }

  const syncFromClock = () => {
    if (completedRef.current) return
    const now = Date.now()
    const sessionEnd = sessionEndRef.current
    const phaseEnd = phaseEndRef.current
    if (sessionEnd == null || phaseEnd == null) return

    const totalLeft = Math.max(0, Math.ceil((sessionEnd - now) / 1000))
    totalRemainingRef.current = totalLeft
    setTotalRemaining(totalLeft)

    if (totalLeft <= 0 || now >= sessionEnd) {
      completeOnce()
      return
    }

    // Advance phases across boundaries (handles throttled tabs / missed ticks)
    let idx = phaseIndexRef.current
    let pEnd = phaseEnd
    let guard = 0
    while (now >= pEnd && guard < 5000) {
      idx = (idx + 1) % pattern.length
      pEnd = pEnd + pattern[idx].seconds * 1000
      guard += 1
    }
    if (idx !== phaseIndexRef.current) {
      phaseIndexRef.current = idx
      setPhaseIndex(idx)
    }
    phaseEndRef.current = pEnd
    const phaseLeft = Math.max(0, Math.ceil((pEnd - now) / 1000))
    // Clamp phaseLeft so it doesn't exceed totalLeft
    setPhaseRemaining(Math.min(phaseLeft, totalLeft))
  }

  // Cleanup on unmount
  useEffect(() => () => clearTick(), [])

  // Resync when tab becomes visible/focused (throttled timers)
  useEffect(() => {
    const onVis = () => {
      if (running && !paused && !completedRef.current) syncFromClock()
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', onVis)
    }
  }, [running, paused])

  useEffect(() => {
    if (!running || paused || completed) return
    clearTick() // ensure exactly one active interval
    syncFromClock()
    intervalRef.current = window.setInterval(syncFromClock, 250)
    return clearTick
  }, [running, paused, completed])

  const start = () => {
    clearTick()
    completedRef.current = false
    pausedRemainingRef.current = null
    phaseIndexRef.current = 0
    const now = Date.now()
    const totalMs = durationMin * 60 * 1000
    sessionEndRef.current = now + totalMs
    phaseEndRef.current = now + pattern[0].seconds * 1000
    totalRemainingRef.current = durationMin * 60
    setCompleted(false)
    setPhaseIndex(0)
    setPhaseRemaining(pattern[0].seconds)
    setTotalRemaining(durationMin * 60)
    setRunning(true)
    setPaused(false)
  }

  const pause = () => {
    if (!running || paused || completedRef.current) return
    // Capture remaining based on timestamps before clearing them
    const now = Date.now()
    const sessionEnd = sessionEndRef.current ?? (now + totalRemainingRef.current * 1000)
    const phaseEnd = phaseEndRef.current ?? (now + phaseRemaining * 1000)
    const totalLeftMs = Math.max(0, sessionEnd - now)
    const phaseLeftMs = Math.max(0, phaseEnd - now)
    pausedRemainingRef.current = { totalLeftMs, phaseLeftMs, phaseIdx: phaseIndexRef.current }
    totalRemainingRef.current = Math.max(0, Math.ceil(totalLeftMs / 1000))
    clearTick()
    sessionEndRef.current = null
    phaseEndRef.current = null
    setPaused(true)
    // Keep displayed remaining/phase as-is (already accurate)
    setTotalRemaining(Math.max(0, Math.ceil(totalLeftMs / 1000)))
    setPhaseRemaining(Math.max(0, Math.ceil(phaseLeftMs / 1000)))
  }

  const resume = () => {
    if (!running || !paused || completedRef.current) return
    const snap = pausedRemainingRef.current
    const now = Date.now()
    const totalLeftMs = snap ? snap.totalLeftMs : totalRemainingRef.current * 1000
    const phaseLeftMs = snap ? snap.phaseLeftMs : phaseRemaining * 1000
    phaseIndexRef.current = snap ? snap.phaseIdx : phaseIndexRef.current
    sessionEndRef.current = now + Math.max(0, totalLeftMs)
    phaseEndRef.current = now + Math.max(0, phaseLeftMs)
    pausedRemainingRef.current = null
    setPaused(false)
  }

  const stop = () => {
    clearTick()
    completedRef.current = false
    pausedRemainingRef.current = null
    sessionEndRef.current = null
    phaseEndRef.current = null
    phaseIndexRef.current = 0
    totalRemainingRef.current = durationMin * 60
    setRunning(false)
    setPaused(false)
    setCompleted(false)
    setPhaseIndex(0)
    setPhaseRemaining(pattern[0].seconds)
    setTotalRemaining(durationMin * 60)
  }

  const handleDurationChange = (minutes: number) => {
    if (running) return // disabled while running; prevents stale timer state
    clearTick()
    completedRef.current = false
    pausedRemainingRef.current = null
    sessionEndRef.current = null
    phaseEndRef.current = null
    phaseIndexRef.current = 0
    totalRemainingRef.current = minutes * 60
    setDurationMin(minutes)
    setPhaseIndex(0)
    setPhaseRemaining(pattern[0].seconds)
    setTotalRemaining(minutes * 60)
    setRunning(false)
    setPaused(false)
    setCompleted(false)
  }

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${String(sec).padStart(2, '0')}`
  }

  const phaseProgress = ((phase.seconds - phaseRemaining) / Math.max(1, phase.seconds)) * 100
  const totalSeconds = durationMin * 60
  const totalProgress = ((totalSeconds - totalRemaining) / Math.max(1, totalSeconds)) * 100
  const scale = !running || paused || completed ? 1 : phase.scale

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor="duration" className="text-sm font-medium text-primary-text">Session length</label>
          <select
            id="duration"
            value={durationMin}
            onChange={(e) => handleDurationChange(Number(e.target.value))}
            disabled={running}
            className="border border-input-border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green disabled:opacity-60"
          >
            {config.suggestedMinutes.map((m) => (
              <option key={m} value={m}>{m} minute{m === 1 ? '' : 's'}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={onToggleReduceMotion}
          className="inline-flex items-center gap-2 text-sm text-secondary-text hover:text-primary-text px-3 py-2 rounded-lg border border-soft-border focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
          aria-pressed={reduceMotion}
        >
          <Accessibility className="w-4 h-4" aria-hidden="true" />
          {reduceMotion ? 'Reduced motion: On' : 'Reduced motion: Off'}
          {systemReduceMotion && !manualReduceMotion ? ' (system)' : ''}
        </button>
      </div>

      {/* Visual breathing indicator */}
      <div className="bg-background-soft rounded-3xl p-8 md:p-10 flex flex-col items-center justify-center min-h-[320px]">
        <div className="relative flex items-center justify-center w-64 h-64">
          <div className="absolute inset-0 rounded-full border-2 border-soft-sage/30" aria-hidden="true" />
          <div
            className="absolute rounded-full bg-soft-sage/20 border border-soft-sage/40"
            style={{
              width: '16rem',
              height: '16rem',
              transform: `scale(${scale})`,
              transition: reduceMotion ? 'none' : `transform ${Math.max(0.3, phase.seconds)}s ease-in-out`,
            }}
            aria-hidden="true"
          />
          <div
            className="absolute rounded-full bg-soft-sage/40"
            style={{
              width: '10rem',
              height: '10rem',
              transform: `scale(${scale})`,
              transition: reduceMotion ? 'none' : `transform ${Math.max(0.3, phase.seconds)}s ease-in-out`,
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 text-center">
            <p className="text-sm text-secondary-text mb-1">{running && !completed ? 'Current phase' : completed ? 'Session' : 'Ready'}</p>
            <p className="font-serif text-3xl font-bold text-primary-text" aria-live="polite">
              {completed ? 'Complete' : running ? phase.label : 'Breathe'}
            </p>
            {running && !completed && (
              <p className="text-2xl font-semibold text-primary-green mt-2" aria-label={`${phaseRemaining} seconds remaining in phase`}>{phaseRemaining}s</p>
            )}
          </div>
        </div>

        <div className="mt-6 text-center" aria-live="polite">
          {!completed && running && !paused && (
            <p className="text-secondary-text">
              {phase.label} — <span className="font-medium text-primary-text">{phaseRemaining} second{phaseRemaining === 1 ? '' : 's'}</span> remaining in this phase
            </p>
          )}
          {!completed && running && paused && (
            <p className="text-amber-700 font-medium">Paused — resume when you are ready.</p>
          )}
          {completed && (
            <p className="text-secondary-green font-medium">Well done. You completed your breathing session.</p>
          )}
          {!running && !completed && (
            <p className="text-secondary-text">Press Start when you're ready. Breathe gently and comfortably.</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm text-secondary-text">
          <span>Session progress</span>
          <span>{formatTime(totalRemaining)} remaining</span>
        </div>
        <div className="w-full bg-soft-mint rounded-full h-2 overflow-hidden" aria-hidden="true">
          <div className="h-full bg-primary-green rounded-full transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, totalProgress))}%` }} />
        </div>
        {running && !completed && (
          <div className="flex justify-between text-xs text-secondary-text">
            <span>Phase progress</span>
            <span>{Math.round(Math.min(100, Math.max(0, phaseProgress)))}%</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        {!running && !completed && (
          <button onClick={start} className="inline-flex items-center gap-2 bg-primary-green text-white px-6 py-3 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2">
            <Play className="w-4 h-4" aria-hidden="true" /> Start
          </button>
        )}
        {running && !paused && !completed && (
          <button onClick={pause} className="inline-flex items-center gap-2 bg-white border border-soft-border text-primary-text px-6 py-3 rounded-xl font-medium hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2">
            <Pause className="w-4 h-4" aria-hidden="true" /> Pause
          </button>
        )}
        {running && paused && !completed && (
          <button onClick={resume} className="inline-flex items-center gap-2 bg-primary-green text-white px-6 py-3 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2">
            <Play className="w-4 h-4" aria-hidden="true" /> Resume
          </button>
        )}
        {(running || completed) && (
          <button onClick={stop} className="inline-flex items-center gap-2 bg-white border border-soft-border text-primary-text px-6 py-3 rounded-xl font-medium hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2">
            {completed ? <RotateCcw className="w-4 h-4" aria-hidden="true" /> : <Square className="w-4 h-4" aria-hidden="true" />}
            {completed ? 'Restart' : 'Stop'}
          </button>
        )}
        {completed && (
          <button onClick={onComplete} className="inline-flex items-center gap-2 bg-secondary-green text-white px-6 py-3 rounded-xl font-medium hover:bg-secondary-green focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Mark complete & close
          </button>
        )}
      </div>

      <p className="text-xs text-secondary-text">
        This breathing exercise is for general wellness only. It does not treat or diagnose any medical or mental health condition.
      </p>
    </div>
  )
}

function GuidedSteps({ activity, onComplete }: { activity: Activity; onComplete: () => void }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [started, setStarted] = useState(false)
  const [done, setDone] = useState(false)

  const total = activity.steps.length
  const step = activity.steps[stepIndex]

  const start = () => { setStarted(true); setPaused(false); setDone(false); setStepIndex(0) }
  const next = () => {
    if (stepIndex < total - 1) setStepIndex(stepIndex + 1)
    else { setDone(true); setStarted(false) }
  }
  const prev = () => { if (stepIndex > 0) setStepIndex(stepIndex - 1) }
  const exit = () => { setStarted(false); setPaused(false); setDone(false); setStepIndex(0) }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div>
        <div className="flex justify-between text-sm text-secondary-text mb-2">
          <span>Progress</span>
          <span>{done ? 'Complete' : started ? `Step ${stepIndex + 1} of ${total}` : `${total} steps`}</span>
        </div>
        <div className="w-full bg-soft-mint rounded-full h-2 overflow-hidden">
          <div className="h-full bg-primary-green rounded-full transition-all duration-300" style={{ width: `${done ? 100 : started ? ((stepIndex) / total) * 100 : 0}%` }} />
        </div>
      </div>

      {!started && !done && (
        <div className="bg-background-soft rounded-2xl p-6">
          <h3 className="font-serif text-lg font-bold text-primary-text mb-3">What you'll do</h3>
          <ol className="space-y-3">
            {activity.steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-secondary-text">
                <span className="w-6 h-6 rounded-full bg-soft-sage/30 text-primary-green text-sm font-semibold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <button onClick={start} className="mt-6 inline-flex items-center gap-2 bg-primary-green text-white px-6 py-3 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2">
            <Play className="w-4 h-4" aria-hidden="true" /> Start activity
          </button>
        </div>
      )}

      {started && !done && (
        <div className="bg-background-soft rounded-2xl p-8 text-center min-h-[220px] flex flex-col items-center justify-center">
          <p className="text-sm text-primary-green font-medium mb-2">Step {stepIndex + 1} of {total}</p>
          <p className="font-serif text-2xl text-primary-text mb-6 max-w-xl" aria-live="polite">{step}</p>
          {paused && <p className="text-sm text-amber-700 bg-amber-50 px-3 py-1 rounded-full mb-4">Paused — take your time.</p>}
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={prev} disabled={stepIndex === 0} className="px-5 py-2.5 rounded-xl border border-soft-border text-primary-text font-medium disabled:opacity-40 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green">
              Back
            </button>
            <button onClick={() => setPaused(p => !p)} className="px-5 py-2.5 rounded-xl border border-soft-border text-primary-text font-medium hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green">
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button onClick={next} className="inline-flex items-center gap-2 bg-primary-green text-white px-6 py-2.5 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green">
              {stepIndex === total - 1 ? 'Finish' : 'Next step'} <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <button onClick={exit} className="mt-4 text-sm text-secondary-text hover:text-primary-text underline underline-offset-2">Exit activity</button>
        </div>
      )}

      {done && (
        <div className="bg-soft-sage/40 border border-soft-sage rounded-2xl p-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-secondary-green mx-auto mb-3" aria-hidden="true" />
          <h3 className="font-serif text-2xl font-bold text-primary-text mb-2">Activity complete</h3>
          <p className="text-secondary-text mb-6">Nice work taking time for yourself. You can return to this activity any time.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={start} className="inline-flex items-center gap-2 bg-white border border-soft-border text-primary-text px-5 py-2.5 rounded-xl font-medium hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green">
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Do again
            </button>
            <button onClick={onComplete} className="inline-flex items-center gap-2 bg-primary-green text-white px-6 py-2.5 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Mark complete & close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

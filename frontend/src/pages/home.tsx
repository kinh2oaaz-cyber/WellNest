import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  HeartPulse,
  Leaf,
  ShieldCheck,
  Smile,
  Sparkles,
  Wind,
} from 'lucide-react'
import heroImage from '../assets/wellnest-hero.jpg'
import leaves from '../assets/wellness-leaves.jpg'
import { useScrollReveal } from '../hooks/useScrollReveal'

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Health Library',
    text: 'Plain-language wellness articles from public health sources, free to read.',
    to: '/library',
  },
  {
    icon: Smile,
    title: 'Mood Tracker',
    text: 'Notice how you feel over time with simple daily check-ins and trends.',
    to: '/moods',
  },
  {
    icon: HeartPulse,
    title: 'Healthy Habits',
    text: 'Set your own goals and keep a gentle record of the habits that matter.',
    to: '/habits',
  },
  {
    icon: Wind,
    title: 'Self-Care Center',
    text: 'Short breathing, grounding and relaxation activities you can do right now.',
    to: '/self-care',
  },
]

const HERO_NOTES = [
  { icon: Leaf, title: 'Nature-inspired', text: 'Calm, grounded design' },
  { icon: BookOpen, title: 'Evidence-informed', text: 'Health Library from public health sources' },
  { icon: ShieldCheck, title: 'Private by default', text: 'Your records stay yours' },
]

/** #30 - reveal a section once when it enters the viewport. */
const ScrollReveal = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => {
  const ref = useScrollReveal<HTMLDivElement>()
  return (
    <div ref={ref} className={`wn-scroll-reveal ${className}`}>
      {children}
    </div>
  )
}

/** #2 - one gentle wave divider. */
const HeroWave = () => (
  <div className="wn-wave-divider" aria-hidden="true">
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
      <path
        d="M0,55 C240,120 480,0 720,55 C960,110 1200,15 1440,65 L1440,120 L0,120 Z"
        fill="currentColor"
      />
    </svg>
  </div>
)

export const Home = () => {
  // The full-bleed video respects reduced motion and small screens.
  const [showVideo, setShowVideo] = useState(false)
  const fullBleedRef = useRef<HTMLElement | null>(null)
  const [fullBleedSeen, setFullBleedSeen] = useState(false)

  useEffect(() => {
    const element = fullBleedRef.current
    if (!element || !('IntersectionObserver' in window)) {
      setFullBleedSeen(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setFullBleedSeen(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px' }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!fullBleedSeen) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.matchMedia('(max-width: 767px)').matches) return
    const timer = window.setTimeout(() => setShowVideo(true), 400)
    return () => window.clearTimeout(timer)
  }, [fullBleedSeen])

  return (
    <main className="min-h-screen">
      {/* Hero: flex/svh layout (#4), dual images (#1), gradient atmosphere (#10), image motion (#8) */}
      <section className="page-container pb-2 pt-2">
        <div className="wn-hero">
          <div className="wn-hero-content">
            <span className="badge badge-neutral mb-5">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              A sanctuary for your mind and body
            </span>
            <h1 className="hero-title mb-4">
              Feel better.
              <br />
              <span className="italic text-primary-green">Live better.</span>
            </h1>
            <p className="body-text mb-7 max-w-xl">
              WellNest brings reliable wellness information, personal tools and supportive AI
              guidance together in one calm place - so you can understand your health and build
              everyday habits at your own pace.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/library" className="btn btn-primary px-6 py-3">
                Explore the Health Library
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/self-care" className="btn btn-secondary bg-white/80 px-6 py-3">
                Try a self-care moment
              </Link>
            </div>
            <p className="caption mt-6">Free educational content · No account needed to read</p>
          </div>

          <div className="wn-hero-images">
            <img
              className="wn-hero-image wn-hero-image-main"
              src={heroImage}
              alt="WellNest watercolor brand illustration with green botanical leaves"
              width={1200}
              height={800}
              loading="eager"
            />
            <img
              className="wn-hero-image wn-hero-image-secondary"
              src={leaves}
              alt="Soft green botanical leaf illustration"
              width={600}
              height={274}
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <div className="page-container">
        <HeroWave />
      </div>

      {/* Features */}
      <ScrollReveal>
        <section className="page-container py-12" aria-labelledby="home-features">
          <h2 id="home-features" className="section-title mb-6">
            What you can do here
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text, to }) => (
              <Link
                key={to}
                to={to}
                className="card group card-pad flex flex-col transition-shadow duration-200 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
              >
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-soft-mint text-primary-green" aria-hidden="true">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mb-1 text-body font-semibold text-primary-text">{title}</h3>
                <p className="mb-4 flex-1 text-body-sm text-secondary-text">{text}</p>
                <span className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-green">
                  Open <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* #20 - one immersive full-bleed section using the supplied background video */}
      <section
        ref={fullBleedRef}
        className="wn-full-bleed"
        aria-labelledby="home-pause"
      >
        {showVideo ? (
          <video
            className="wn-full-bleed-media"
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            poster={leaves}
            aria-hidden="true"
          >
            <source src={`${import.meta.env.BASE_URL}media/wellnest-background.mp4`} type="video/mp4" />
          </video>
        ) : (
          <img src={leaves} alt="" aria-hidden="true" className="wn-full-bleed-media" loading="lazy" />
        )}
        <div className="wn-full-bleed-content">
          <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-soft-sage">
            A moment for you
          </p>
          <h2 id="home-pause" className="mb-3 font-serif text-title font-semibold text-white">
            Let your shoulders drop.
          </h2>
          <p className="mb-6 text-body-sm text-white/85">
            A short breathing or grounding exercise takes two minutes and asks nothing of you but
            attention.
          </p>
          <Link to="/self-care" className="btn bg-white px-6 py-3 text-primary-green hover:bg-soft-mint focus-visible:ring-white">
            Pause with a breathing exercise <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* AI invitation */}
      <ScrollReveal>
        <section className="page-container py-16" aria-labelledby="home-ai">
          <div className="relative overflow-hidden rounded-card bg-primary-green p-7 text-white sm:p-10">
            <div className="relative max-w-2xl">
              <h2 id="home-ai" className="mb-3 text-title font-bold text-white">
                Have a wellness question?
              </h2>
              <p className="mb-6 text-body text-white/90">
                WellNest AI explains general health topics in plain language, suggests relevant
                Health Library articles and points you to professional help when it matters.
                It is educational support - not a doctor.
              </p>
              <Link
                to="/ai"
                className="btn bg-white text-primary-green hover:bg-soft-mint focus-visible:ring-white focus-visible:ring-offset-primary-green"
              >
                Meet WellNest AI <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <Sparkles className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 text-white/10" aria-hidden="true" />
          </div>
        </section>
      </ScrollReveal>

      {/* Trust notes */}
      <ScrollReveal>
        <section className="page-container pb-16" aria-label="Why WellNest">
          <div className="rounded-card border border-soft-border bg-white/75 p-5 backdrop-blur sm:p-6">
            <ul className="grid gap-4 sm:grid-cols-3">
              {HERO_NOTES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-soft-mint text-primary-green" aria-hidden="true">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-body-sm font-semibold text-primary-text">{title}</p>
                    <p className="text-caption text-secondary-text">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </ScrollReveal>
    </main>
  )
}

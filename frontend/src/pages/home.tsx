import { useEffect, useState } from 'react'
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
import leaves from '../assets/wellness-leaves.jpg'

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

export const Home = () => {
  // Respect reduced motion: the poster image is used instead of the video.
  const [showVideo, setShowVideo] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Small screens keep the lightweight poster instead of the video.
    if (window.matchMedia('(max-width: 767px)').matches) return
    const timer = window.setTimeout(() => setShowVideo(true), 400)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <main className="min-h-screen">
      {/* Editorial hero canvas inside a forest frame (reference design) */}
      <section className="page-container pb-12 pt-2">
        <div className="rounded-[2.75rem] bg-primary-green p-2 shadow-soft sm:p-3">
        <div className="relative overflow-hidden rounded-[2.25rem]">
          {showVideo ? (
            <video
              className="absolute inset-0 h-full w-full object-cover"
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
            <img
              src={leaves}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
              loading="eager"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-ivory/85 via-ivory/70 to-ivory/95" aria-hidden="true" />

          <div className="relative px-5 py-14 text-center sm:px-10 sm:py-20">
            <span className="badge badge-neutral mb-6">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              A sanctuary for your mind and body
            </span>
            <h1 className="hero-title mx-auto mb-4 max-w-3xl">
              Feel better.
              <br />
              <span className="italic text-primary-green">Live better.</span>
            </h1>
            <p className="mx-auto mb-8 max-w-xl text-body text-secondary-text">
              WellNest brings reliable wellness information, personal tools and supportive AI
              guidance together in one calm place - so you can understand your health and build
              everyday habits at your own pace.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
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

          {/* Translucent feature strip */}
          <div className="relative mx-4 mb-4 rounded-[1.5rem] border border-white/70 bg-white/75 p-5 backdrop-blur sm:mx-6 sm:mb-6">
            <ul className="grid gap-4 sm:grid-cols-3">
              {HERO_NOTES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-3 text-left">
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
        </div>
        </div>
      </section>

      {/* What you can do */}
      <section className="page-container pb-16" aria-labelledby="home-features">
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

      {/* AI invitation */}
      <section className="page-container pb-16" aria-labelledby="home-ai">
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
          <Sparkles
            className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 text-white/10"
            aria-hidden="true"
          />
        </div>
      </section>
    </main>
  )
}

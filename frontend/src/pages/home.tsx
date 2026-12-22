import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, HeartPulse, Sparkles, Smile, Wind } from 'lucide-react'
import heroImage from '../assets/wellnest-hero.jpg'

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

export const Home = () => {
  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="page-container pb-14 pt-8 sm:pt-14">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className="animate-fade-up">
            <span className="badge badge-neutral mb-4">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              A calmer way to care for yourself
            </span>
            <h1 className="page-title mb-4">
              Feel better.<br />
              <span className="italic text-primary-green">Live better.</span>
            </h1>
            <p className="body-text mb-7 max-w-xl">
              WellNest brings reliable wellness information, personal tools and supportive AI
              guidance together in one calm place - so you can understand your health and build
              everyday habits at your own pace.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/library" className="btn btn-primary">
                Explore the Health Library <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/self-care" className="btn btn-secondary">
                Try a self-care moment
              </Link>
            </div>
            <p className="caption mt-6">Free educational content · No account needed to read</p>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 -z-10 rounded-[3rem] bg-soft-mint/70 blur-2xl" aria-hidden="true" />
            <div className="overflow-hidden rounded-[2rem] border border-soft-border bg-surface-white shadow-soft">
              <img
                src={heroImage}
                alt="WellNest watercolor brand illustration with green leaves"
                className="h-full w-full object-cover"
                width={1200}
                height={800}
                loading="eager"
              />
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

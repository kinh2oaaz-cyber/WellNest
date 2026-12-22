export const HeroSection = () => {
  return (
    <section className="py-16 text-center">
      <h1 className="font-serif text-5xl font-bold text-[var(--wellnest-primaryText)] mb-4">
        Feel better. Live better.
      </h1>
      <p className="font-serif text-lg text-[var(--wellnest-secondaryText)] max-w-2xl mx-auto mb-6">
        A global, AI-powered healthcare and wellness platform designed for the general population.
      </p>
    </section>
  )
}

export const FeaturesSection = () => {
  return (
    <section className="py-12">
      <h2 className="font-serif text-2xl font-semibold text-[var(--wellnest-primaryText)] text-center mb-6">Wellness Features</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto">
        <article className="bg-[var(--wellnest-surface-white)] rounded-lg p-4 hover:shadow-md transition-shadow">
          <h3 className="font-serif font-semibold text-[var(--wellnest-primaryText)] mb-2">Mood Tracking</h3>
          <p className="font-serif text-[var(--wellnest-secondaryText)]">
            Record and reflect on your daily mood.
          </p>
        </article>

        <article className="bg-[var(--wellnest-surface-white)] rounded-lg p-4 hover:shadow-md transition-shadow">
          <h3 className="font-serif font-medium text-[var(--wellnest-primaryText)] mb-2">Healthy Habits</h3>
          <p className="font-serif text-[var(--wellnest-secondaryText)]">
            Create and track everyday wellness habits.
          </p>
        </article>

        <article className="bg-[var(--wellnest-surface-white)] rounded-lg p-4 hover:shadow-md transition-shadow">
          <h3 className="font-serif font-medium text-[var(--wellnest-primaryText)] mb-2">Self-Care Center</h3>
          <p className="font-serif text-[var(--wellnest-secondaryText)]">
            Guided breathing and relaxation exercises.
          </p>
        </article>
      </div>
    </section>
  )
}

export const CtaSection = () => {
  return (
    <section className="py-12 bg-gradient-to-b from-[var(--wellnest-primaryGreen)] to-[var(--wellnest-secondaryGreen)] text-white">
      <h2 className="font-serif text-2.5xl font-bold mb-2">Start Your Wellness Journey</h2>
      <p className="font-serif text-lg opacity-90 max-w-2xl mx-auto mb-6">
        Join millions of people worldwide who are already improving their wellbeing.
      </p>
      <div className="flex gap-3 flex-col sm:flex-row justify-center flex-wrap">
        <a href="/signup" className="font-semibold px-4 py-2.5 rounded-lg bg-white text-[var(--wellnest-primaryGreen)] text-sm hover:bg-background-soft transition-colors">
          Sign Up Free
        </a>
        <a href="/library" className="font-semibold px-4 py-2.5 rounded-lg bg-white text-white border-2 border-white hover:text-white hover:bg-[rgba(255,255,255,0.2)] transition-colors">
          Explore Library
        </a>
      </div>
    </section>
  )
}
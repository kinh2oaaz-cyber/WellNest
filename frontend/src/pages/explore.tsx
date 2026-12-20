export const Explore = () => {
  return (
    <main className="min-h-screen bg-background-soft">
      <section className="py-12 px-2 max-w-7xl mx-auto">
        <h2 className="font-serif text-2xl font-semibold text-[var(--wellnest-primaryText)] mb-4">Explore</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto">
          <article className="bg-[var(--wellnest-surface-white)] rounded-lg p-6 hover:shadow-md transition-shadow">
            <h3 className="font-serif font-medium text-[var(--wellnest-primaryText)] mb-2">Mood Tracker</h3>
            <p className="font-serif text-[var(--wellnest-secondaryText)]">
              Record and reflect on your daily mood.
            </p>
          </article>
          <article className="bg-[var(--wellnest-surface-white)] rounded-lg p-6 hover:shadow-md transition-shadow">
            <h3 className="font-serif font-medium text-[var(--wellnest-primaryText)] mb-2">Healthy Habits</h3>
            <p className="font-serif text-[var(--wellnest-secondaryText)]">
              Create and track wellness habits.
            </p>
          </article>
          <article className="bg-[var(--wellnest-surface-white)] rounded-lg p-6 hover:shadow-md transition-shadow">
            <h3 className="font-serif font-medium text-[var(--wellnest-primaryText)] mb-2">Self-Care Center</h3>
            <p className="font-serif text-[var(--wellnest-secondaryText)]">
              Guided breathing and relaxation exercises.
            </p>
          </article>
        </div>
      </section>
    </main>
  )
}
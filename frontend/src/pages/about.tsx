export const About = () => {
  return (
    <main className="min-h-screen bg-background-soft">
      <section className="py-12 px-2 max-w-7xl mx-auto">
        <h2 className="font-serif text-2xl font-semibold text-[var(--wellnest-primaryText)] mb-3">About WellNest</h2>
        <h3 className="font-serif text-xl font-medium text-[var(--wellnest-secondaryGreen)] mb-2">Mission</h3>
        <p className="font-serif text-[var(--wellnest-secondaryText)] leading-relaxed">
          Our mission is to make everyday wellness information and self-care tools accessible, understandable, and useful to everyone.
        </p>
        <h3 className="font-serif text-xl font-medium text-[var(--wellnest-secondaryGreen)] mt-6 mb-2">Vision</h3>
        <p className="font-serif text-[var(--wellnest-secondaryText)] leading-relaxed">
          Build a trustworthy global digital wellness ecosystem where individuals can learn about their health.
        </p>
      </section>
    </main>
  )
}
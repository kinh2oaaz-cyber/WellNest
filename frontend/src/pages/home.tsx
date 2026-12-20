import heroImage from '../assets/wellnest-hero.jpg'

export const Home = () => {
  return (
    <main className="min-h-screen bg-background-soft">
      <section className="py-12 px-4 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-left">
            <h1 className="font-serif text-5xl font-bold text-[var(--wellnest-primaryText)] mb-4">
              Feel better. Live better.
            </h1>
            <p className="font-serif text-lg text-[var(--wellnest-secondaryText)] max-w-2xl mx-auto md:mx-0 mb-6">
              A global, AI-powered healthcare and wellness platform designed for the general population.
            </p>
          </div>
          <img
            src={heroImage}
            alt="WellNest watercolor brand illustration with green leaves"
            className="w-full h-auto rounded-2xl shadow-sm"
            width={1200}
            height={800}
            loading="eager"
          />
        </div>
      </section>
    </main>
  )
}

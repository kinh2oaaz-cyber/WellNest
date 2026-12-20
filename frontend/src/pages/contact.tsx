import { ExternalLink, Globe, ShieldCheck } from 'lucide-react'

export const Contact = () => {
  return (
    <main className="min-h-screen">
      <div className="page-container">
        <header className="page-header">
          <span className="eyebrow">Contact</span>
          <h1 className="page-title">We would love to hear from you</h1>
          <p className="body-text max-w-2xl">
            Questions, feedback or ideas for WellNest are welcome. The project is open source, and the
            repository is the best place to reach the team.
          </p>
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          <a
            href="https://github.com/kinh2oaaz-cyber/WellNest"
            target="_blank"
            rel="noopener noreferrer"
            className="card card-pad group flex flex-col transition-shadow duration-200 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
          >
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-control bg-soft-mint text-primary-green" aria-hidden="true">
              <Globe className="h-5 w-5" />
            </span>
            <h2 className="mb-1 text-body font-semibold text-primary-text">Project repository</h2>
            <p className="mb-4 flex-1 text-body-sm text-secondary-text">
              Browse the source, open an issue or follow the project on GitHub.
            </p>
            <span className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-green">
              github.com/kinh2oaaz-cyber/WellNest
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </span>
          </a>

          <div className="card card-pad">
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-control bg-soft-mint text-primary-green" aria-hidden="true">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h2 className="mb-1 text-body font-semibold text-primary-text">A note on medical questions</h2>
            <p className="text-body-sm text-secondary-text">
              WellNest cannot answer personal medical questions or provide emergency help. For
              personal health concerns, contact a qualified healthcare professional; in an emergency,
              contact your local emergency services.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}

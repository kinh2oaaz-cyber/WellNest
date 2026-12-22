import { Link } from 'react-router-dom'
import { Compass, Home } from 'lucide-react'

export const NotFound = () => {
  return (
    <main className="min-h-screen">
      <div className="page-container py-16 text-center">
        <span className="badge badge-neutral mb-5">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Page not found
        </span>
        <h1 className="hero-title mb-3">This path has grown over.</h1>
        <p className="body-text mx-auto mb-8 max-w-xl">
          The page you are looking for does not exist or may have moved. Let's guide you back to
          something useful.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">
            <Home className="h-4 w-4" aria-hidden="true" /> Back to home
          </Link>
          <Link to="/library" className="btn btn-secondary">Browse the Health Library</Link>
          <Link to="/self-care" className="btn btn-ghost">Take a self-care moment</Link>
        </div>
      </div>
    </main>
  )
}

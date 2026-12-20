import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../services/api'

export const Dashboard = () => {
  const navigate = useNavigate()

  useEffect(() => {
    // Verify authentication on dashboard access
    const checkAuth = async () => {
      try {
        const response = await apiFetch(('/api/v1/dashboard'), {
          credentials: 'include',
        })

        if (!response.ok) {
          // Not authenticated - redirect to sign in
          navigate('/signin', { replace: true })
        }

        const data = await response.json()
        ;(document.getElementById('user-name') as HTMLElement).textContent =
          data.user?.full_name || 'Wellness'
      } catch (err) {
        navigate('/signin', { replace: true })
      }
    }

    checkAuth()
  }, [navigate])

  return (
    <main className="bg-background-soft min-h-screen p-8">
      <div className="max-w-3xl mx-auto">
        <h2 className="font-serif text-3xl font-bold text-gray-900 mb-4" id="user-name">
          Wellness
        </h2>
        <p className="font-serif text-lg text-gray-600 mb-8">
          Welcome back to your wellness dashboard
        </p>
        <nav className="space-y-4">
          <Link to="/moods" className="font-medium text-green-800 hover:text-green-900 transition-colors block bg-white px-4 py-3 rounded-lg shadow-sm border border-gray-200 hover:bg-green-50">
            Mood Tracker
          </Link>
          <Link to="/habits" className="font-medium text-green-800 hover:text-green-900 transition-colors block bg-white px-4 py-3 rounded-lg shadow-sm border border-gray-200 hover:bg-green-50">
            Healthy Habits
          </Link>
          <Link to="/self-care" className="font-medium text-green-800 hover:text-green-900 transition-colors block bg-white px-4 py-3 rounded-lg shadow-sm border border-gray-200 hover:bg-green-50">
            Self-Care Center
          </Link>
          <Link to="/ai" className="font-medium text-green-800 hover:text-green-900 transition-colors block bg-white px-4 py-3 rounded-lg shadow-sm border border-gray-200 hover:bg-green-50">
            WellNest AI
          </Link>
          <Link to="/analytics" className="font-medium text-green-800 hover:text-green-900 transition-colors block bg-white px-4 py-3 rounded-lg shadow-sm border border-gray-200 hover:bg-green-50">
            Progress Analytics
          </Link>
          <Link to="/explore" className="font-medium text-green-800 hover:text-green-900 transition-colors block bg-white px-4 py-3 rounded-lg shadow-sm border border-gray-200 hover:bg-green-50">
            Explore Wellness Library
          </Link>
          <Link to="/signin" className="font-medium text-gray-600 hover:text-red-600 transition-colors block bg-white px-4 py-3 rounded-lg shadow-sm border border-gray-200 hover:bg-green-50 mt-4">
            Sign Out
          </Link>
        </nav>
      </div>
    </main>
  )
}
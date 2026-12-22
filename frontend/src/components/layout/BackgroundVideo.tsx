import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import poster from '../../assets/wellness-leaves.jpg'

// The calm background is used everywhere except focused authentication forms.
const AUTH_ROUTES = ['/signin', '/signup', '/forgot-password', '/reset-password']

/**
 * Site-wide background video for public pages.
 *
 * - Never loads on small screens (bandwidth) or with reduced motion.
 * - Loads after first paint so it cannot block rendering.
 * - A poster image is shown until (or instead of) the video.
 * - A gradient overlay keeps text contrast high.
 */
export const BackgroundVideo = () => {
  const location = useLocation()
  const [allowed, setAllowed] = useState(false)
  const [loadVideo, setLoadVideo] = useState(false)

  // The home page embeds the video inside its hero, so skip the fixed layer there.
  const isPublicBackground = !AUTH_ROUTES.includes(location.pathname) && location.pathname !== '/'

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const small = window.matchMedia('(max-width: 767px)')
    const update = () => setAllowed(!motion.matches && !small.matches)
    update()
    motion.addEventListener?.('change', update)
    small.addEventListener?.('change', update)
    return () => {
      motion.removeEventListener?.('change', update)
      small.removeEventListener?.('change', update)
    }
  }, [])

  useEffect(() => {
    if (!isPublicBackground || !allowed) {
      setLoadVideo(false)
      return
    }
    const timer = window.setTimeout(() => setLoadVideo(true), 1200)
    return () => window.clearTimeout(timer)
  }, [isPublicBackground, allowed])

  if (!isPublicBackground) return null

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {loadVideo ? (
        <video
          className="h-full w-full object-cover opacity-40"
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster={poster}
        >
          <source src={`${import.meta.env.BASE_URL}media/wellnest-background.mp4`} type="video/mp4" />
        </video>
      ) : (
        <img src={poster} alt="" className="h-full w-full object-cover opacity-20" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-background-soft/75 via-background-soft/60 to-background-soft/85" />
    </div>
  )
}

import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export type PageMeta = {
  title: string
  description: string
  noindex?: boolean
}

const SITE_NAME = 'WellNest'

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attribute, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function upsertLink(rel: string, href: string) {
  let tag = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!tag) {
    tag = document.createElement('link')
    tag.setAttribute('rel', rel)
    document.head.appendChild(tag)
  }
  tag.setAttribute('href', href)
}

/** Apply per-route title, description, social preview, canonical and robots tags. */
export function applyPageMeta(meta: PageMeta) {
  const canonical = window.location.origin + window.location.pathname
  const ogImage = `${window.location.origin}${import.meta.env.BASE_URL}og-image.png`

  document.title = meta.title
  upsertMeta('name', 'description', meta.description)
  upsertMeta('name', 'robots', meta.noindex ? 'noindex, nofollow' : 'index, follow')

  upsertMeta('property', 'og:site_name', SITE_NAME)
  upsertMeta('property', 'og:type', 'website')
  upsertMeta('property', 'og:title', meta.title)
  upsertMeta('property', 'og:description', meta.description)
  upsertMeta('property', 'og:url', canonical)
  upsertMeta('property', 'og:image', ogImage)

  upsertMeta('name', 'twitter:card', 'summary_large_image')
  upsertMeta('name', 'twitter:title', meta.title)
  upsertMeta('name', 'twitter:description', meta.description)
  upsertMeta('name', 'twitter:image', ogImage)

  upsertLink('canonical', canonical)
}

export const ROUTE_META: Record<string, PageMeta> = {
  '/': {
    title: 'WellNest - Feel better. Live better.',
    description: 'Accessible wellness information, self-care tools, mood and habit tracking, a Health Library and supportive AI guidance in one calm place.',
  },
  '/about': {
    title: 'About WellNest',
    description: 'Our mission, vision and the principles behind WellNest - a trustworthy digital wellness ecosystem.',
  },
  '/explore': {
    title: 'Explore WellNest',
    description: 'Discover the Wellness tools in WellNest: mood tracking, healthy habits and the Self-Care Center.',
  },
  '/library': {
    title: 'Health Library - WellNest',
    description: 'Plain-language health and wellness education with source attribution, searchable by topic and category.',
  },
  '/contact': {
    title: 'Contact WellNest',
    description: 'Get in touch with the WellNest team.',
  },
  '/self-care': {
    title: 'Self-Care Center - WellNest',
    description: 'Guided breathing, mindfulness, relaxation and stress-management activities you can do at your own pace.',
  },
  '/signin': { title: 'Sign In - WellNest', description: 'Sign in to your WellNest account.', noindex: true },
  '/signup': { title: 'Create Account - WellNest', description: 'Create a WellNest account.', noindex: true },
  '/forgot-password': { title: 'Reset Password - WellNest', description: 'Request a password reset link.', noindex: true },
  '/reset-password': { title: 'Choose a New Password - WellNest', description: 'Set a new password for your account.', noindex: true },
  '/dashboard': { title: 'Dashboard - WellNest', description: 'Your personal wellness dashboard.', noindex: true },
  '/moods': { title: 'Mood Tracker - WellNest', description: 'Track and reflect on your daily mood.', noindex: true },
  '/habits': { title: 'Healthy Habits - WellNest', description: 'Build and track personal wellness habits.', noindex: true },
  '/ai': { title: 'WellNest AI', description: 'Educational wellness assistant with medical safety guardrails.', noindex: true },
  '/analytics': { title: 'Progress Analytics - WellNest', description: 'Your personal mood and habit summaries.', noindex: true },
}

/** Keeps document metadata in sync with the current route. */
export function usePageMeta() {
  const location = useLocation()
  useEffect(() => {
    const exact = ROUTE_META[location.pathname]
    if (exact) {
      applyPageMeta(exact)
      return
    }
    if (location.pathname.startsWith('/library/')) {
      applyPageMeta({
        title: 'Health Library Article - WellNest',
        description: 'An educational article from the WellNest Health Library.',
      })
      return
    }
    applyPageMeta({
      title: 'WellNest - Feel better. Live better.',
      description: 'Accessible wellness information and self-care tools.',
      noindex: true,
    })
  }, [location.pathname])
}

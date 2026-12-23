import type { AppIconName } from '../components/common/AppIcon'

export type NavItem = {
  to: string
  label: string
  icon: AppIconName
  requiresAuth?: boolean
}

/** Public website navigation (marketing/education surfaces). */
export const PUBLIC_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/library', label: 'Health Library', icon: 'library' },
  { to: '/self-care', label: 'Self-Care', icon: 'selfcare' },
  { to: '/about', label: 'About', icon: 'info' },
  { to: '/explore', label: 'Explore', icon: 'compass' },
]

/** Authenticated application navigation (its own navigation system). */
export const APP_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard', requiresAuth: true },
  { to: '/moods', label: 'Mood Tracker', icon: 'mood', requiresAuth: true },
  { to: '/habits', label: 'Healthy Habits', icon: 'habits', requiresAuth: true },
  { to: '/ai', label: 'WellNest AI', icon: 'ai', requiresAuth: true },
  { to: '/analytics', label: 'Progress Analytics', icon: 'analytics', requiresAuth: true },
]

/** Personal tracking tools grouped under the public "Wellness" menu. */
export const WELLNESS_NAV: NavItem[] = APP_NAV.filter((item) => item.to !== '/dashboard')

/** Public secondary pages. */
export const DISCOVER_NAV: NavItem[] = [
  { to: '/explore', label: 'Explore', icon: 'compass' },
  { to: '/about', label: 'About', icon: 'info' },
  { to: '/contact', label: 'Contact', icon: 'mail' },
]

export const ALL_NAV: NavItem[] = [...PUBLIC_NAV, ...APP_NAV, ...DISCOVER_NAV]

/** Routes that belong to the authenticated application area. */
export const APP_PATHS = ['/dashboard', '/moods', '/habits', '/ai', '/analytics']
export const isAppPath = (pathname: string) => APP_PATHS.includes(pathname)

import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  BookOpen,
  Compass,
  HeartPulse,
  Home,
  Info,
  LayoutDashboard,
  Mail,
  Smile,
  Sparkles,
  Wind,
} from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  requiresAuth?: boolean
}

/** Public website navigation (marketing/education surfaces). */
export const PUBLIC_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/library', label: 'Health Library', icon: BookOpen },
  { to: '/self-care', label: 'Self-Care', icon: Wind },
  { to: '/about', label: 'About', icon: Info },
  { to: '/explore', label: 'Explore', icon: Compass },
]

/** Authenticated application navigation (its own navigation system). */
export const APP_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, requiresAuth: true },
  { to: '/moods', label: 'Mood Tracker', icon: Smile, requiresAuth: true },
  { to: '/habits', label: 'Healthy Habits', icon: HeartPulse, requiresAuth: true },
  { to: '/ai', label: 'WellNest AI', icon: Sparkles, requiresAuth: true },
  { to: '/analytics', label: 'Progress Analytics', icon: BarChart3, requiresAuth: true },
]

/** Personal tracking tools grouped under the public "Wellness" menu. */
export const WELLNESS_NAV: NavItem[] = APP_NAV.filter((item) => item.to !== '/dashboard')

/** Public secondary pages. */
export const DISCOVER_NAV: NavItem[] = [
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/about', label: 'About', icon: Info },
  { to: '/contact', label: 'Contact', icon: Mail },
]

export const ALL_NAV: NavItem[] = [...PUBLIC_NAV, ...APP_NAV, ...DISCOVER_NAV]

/** Routes that belong to the authenticated application area. */
export const APP_PATHS = ['/dashboard', '/moods', '/habits', '/ai', '/analytics']
export const isAppPath = (pathname: string) => APP_PATHS.includes(pathname)

/** True when the path is public (no authentication required). */
export const isPublicPath = (pathname: string) =>
  [
    '/',
    '/about',
    '/explore',
    '/library',
    '/contact',
    '/self-care',
    '/signin',
    '/signup',
    '/forgot-password',
    '/reset-password',
  ].includes(pathname) || pathname.startsWith('/library/')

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

/** Five primary destinations shared by every navigation surface. */
export const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/library', label: 'Library', icon: BookOpen },
  { to: '/self-care', label: 'Self-Care', icon: Wind },
  { to: '/ai', label: 'WellNest AI', icon: Sparkles, requiresAuth: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, requiresAuth: true },
]

/** Personal tracking tools, grouped under one secondary menu. */
export const WELLNESS_NAV: NavItem[] = [
  { to: '/moods', label: 'Mood Tracker', icon: Smile, requiresAuth: true },
  { to: '/habits', label: 'Healthy Habits', icon: HeartPulse, requiresAuth: true },
  { to: '/analytics', label: 'Progress Analytics', icon: BarChart3, requiresAuth: true },
]

/** Public secondary pages. */
export const DISCOVER_NAV: NavItem[] = [
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/about', label: 'About', icon: Info },
  { to: '/contact', label: 'Contact', icon: Mail },
]

export const ALL_NAV: NavItem[] = [...PRIMARY_NAV, ...WELLNESS_NAV, ...DISCOVER_NAV]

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

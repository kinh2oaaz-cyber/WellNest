import { defineTheme } from '@astryxdesign/core/theme'
import { matchaTheme } from '@astryxdesign/theme-matcha/built'

/**
 * WellNest Botanical - the WellNest identity built on Astryx Matcha.
 *
 * The slug stays "matcha" so the imported Matcha stylesheet
 * (`[data-astryx-theme="matcha"]`) applies; the tokens below replace Matcha's
 * olive palette and handwriting fonts with WellNest's botanical system.
 */
export const wellnestTheme = defineTheme({
  name: 'matcha',
  extends: matchaTheme,
  tokens: {
    // Brand greens
    '--color-accent': ['#183F32', '#86EFAC'],
    '--color-text-accent': ['#183F32', '#86EFAC'],
    '--color-icon-accent': ['#183F32', '#86EFAC'],
    '--color-on-accent': ['#FFFFFF', '#052E16'],
    // Surfaces and text
    '--color-background-body': ['#F6F4E9', '#0B120D'],
    '--color-background-muted': ['#E5EDE2', '#111A13'],
    '--color-background-surface': ['#FFFFFF', '#111A13'],
    '--color-background-card': ['#FFFFFF', '#131D15'],
    '--color-background-popover': ['#FFFFFF', '#161F18'],
    '--color-text-primary': ['#1F2937', '#E5F0E7'],
    '--color-text-secondary': ['#475569', '#A7B7A9'],
    '--color-text-disabled': ['#94A3B8', '#5B6B5E'],
    // Borders and icons
    '--color-border': ['#E3DED0', '#2A3A2E'],
    '--color-border-emphasized': ['#D9CBB5', '#3A4C3E'],
    '--color-border-control': ['#6B7F70', '#7A9180'],
    '--color-icon-primary': ['#183F32', '#86EFAC'],
    '--color-icon-secondary': ['#64748B', '#94A3B8'],
    // Typography
    '--font-family-body': 'Inter, -apple-system, "Segoe UI", Roboto, sans-serif',
    '--font-family-heading': '"Playfair Display", Georgia, serif',
  },
  radius: { base: 14, multiplier: 1 },
})

import { defineTheme } from '@astryxdesign/core/theme'
import { matchaTheme } from '@astryxdesign/theme-matcha/built'

/**
 * WellNest identity built on Astryx Matcha.
 *
 * The slug stays "matcha" so the imported Matcha stylesheet
 * (`[data-astryx-theme="matcha"]`) applies; the tokens below replace Matcha's
 * olive palette and handwriting fonts with WellNest's green-and-white system.
 */
export const wellnestTheme = defineTheme({
  name: 'matcha',
  extends: matchaTheme,
  tokens: {
    // Brand greens
    '--color-accent': ['#166534', '#4ade80'],
    '--color-text-accent': ['#166534', '#86efac'],
    '--color-icon-accent': ['#166534', '#86efac'],
    '--color-on-accent': ['#ffffff', '#052e16'],
    // Surfaces and text
    '--color-background-body': ['#F0F7F1', '#0b120d'],
    '--color-background-muted': ['#E6F2E9', '#111a13'],
    '--color-background-surface': ['#FFFFFF', '#111a13'],
    '--color-background-card': ['#FFFFFF', '#131d15'],
    '--color-background-popover': ['#FFFFFF', '#161f18'],
    '--color-text-primary': ['#1F2937', '#E5F0E7'],
    '--color-text-secondary': ['#475569', '#A7B7A9'],
    '--color-text-disabled': ['#94A3B8', '#5B6B5E'],
    // Borders and icons
    '--color-border': ['#DCE8DE', '#2A3A2E'],
    '--color-border-emphasized': ['#C7D8CC', '#3A4C3E'],
    '--color-border-control': ['#6B7F70', '#7A9180'],
    '--color-icon-primary': ['#166534', '#86EFAC'],
    '--color-icon-secondary': ['#64748B', '#94A3B8'],
    // WellNest typography
    '--font-family-body': 'Inter, -apple-system, "Segoe UI", Roboto, sans-serif',
    '--font-family-heading': '"Plus Jakarta Sans", Inter, sans-serif',
  },
  radius: { base: 12, multiplier: 1 },
})

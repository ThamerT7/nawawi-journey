import { useStore } from '@/store'

/**
 * True when the family switched movement off, or the page was opened with `?still`.
 * Screens use it to skip scripted motion; CSS motion is switched off by the `reduce-motion` class.
 */
export const useStill = () => useStore((s) => s.settings.reduceMotion) || window.location.search.includes('still')

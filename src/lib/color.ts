// Colour helpers for user-supplied hex colours (timeline accents, category colours).

function channels(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  const full = value.length === 3 ? [...value].map((c) => c + c).join('') : value
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as [number, number, number]
}

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export const GILT = '#f7e9b4'
export const INK = '#1b2233'
export const HOUSE = '#2d4a7a'

/** The lettering on a spine of this colour: gilt on dark cloth, ink on light cloth (whichever reads better). */
export const spineInk = (cloth: string) => (contrast(cloth, GILT) >= contrast(cloth, INK) ? GILT : INK)

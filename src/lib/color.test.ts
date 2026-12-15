import { oklchToRgb, toMuiColor } from './color'

describe('toMuiColor', () => {
  it('converts oklch white and black', () => {
    expect(toMuiColor('oklch(1 0 0)')).toBe('rgb(255, 255, 255)')
    expect(toMuiColor('oklch(0 0 0)')).toBe('rgb(0, 0, 0)')
  })

  it('converts a chromatic oklch value close to its sRGB equivalent', () => {
    // oklch(0.6279 0.2577 29.23) is sRGB red
    const [r, g, b] = oklchToRgb('oklch(0.6279 0.2577 29.23)')!
    expect(r).toBeGreaterThan(250)
    expect(g).toBeLessThan(5)
    expect(b).toBeLessThan(5)
  })

  it('keeps alpha and passes hex/rgb through', () => {
    expect(toMuiColor('oklch(1 0 0 / 0.5)')).toBe('rgba(255, 255, 255, 0.5)')
    expect(toMuiColor('#2a78d6')).toBe('#2a78d6')
    expect(toMuiColor('rgb(1, 2, 3)')).toBe('rgb(1, 2, 3)')
  })

  it('returns undefined for empty or unknown values', () => {
    expect(toMuiColor('')).toBeUndefined()
    expect(toMuiColor('var(--x)')).toBeUndefined()
  })
})

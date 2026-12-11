// How the pages turn the ten output totals into percentages that add up to 100% (softmax).
// The highest percentage is always the same digit as the highest output score, so the guess is unchanged.
import { argmax, forward, type ForwardResult, type Network } from '../engine/network'

/** The totals as shares of 1: a bigger total gets a bigger share, and only how they compare matters. */
export function shares(totals: ArrayLike<number>): number[] {
  const max = Math.max(...Array.from(totals))
  const e = Array.from(totals, (z) => Math.exp(z - max))
  const sum = e.reduce((s, v) => s + v, 0)
  return e.map((v) => v / sum)
}

/**
 * A share as a percentage: 10.4%. Never rounds to a flat 100% or 0%, which would claim more certainty than there is:
 * those show as >99.9% and <0.1%.
 */
export function percent(p: number, digits = 1): string {
  const step = 10 ** -digits
  if (p * 100 > 100 - step / 2) return `>${(100 - step).toFixed(digits)}%`
  if (p * 100 < step / 2) return `<${step.toFixed(digits)}%`
  return `${(p * 100).toFixed(digits)}%`
}

/** A forward pass's ten percentages. */
export const percentsOf = (fwd: ForwardResult) => shares(fwd.layers[2].z)

/** The ten percentages a network gives an image. */
export const percentsFor = (net: Network, x: ArrayLike<number>) => percentsOf(forward(net, x))

/**
 * The guess, the runner-up, and how many decimals to show them with: when the top two would round to the same
 * percentage, two decimals, enough to see which is ahead.
 */
export function topTwo(pct: number[]): { guess: number; second: number; digits: number } {
  const guess = argmax(pct)
  let second = guess === 0 ? 1 : 0
  for (let k = 0; k < pct.length; k++) if (k !== guess && pct[k] > pct[second]) second = k
  return { guess, second, digits: pct[guess] - pct[second] < 0.001 ? 2 : 1 }
}

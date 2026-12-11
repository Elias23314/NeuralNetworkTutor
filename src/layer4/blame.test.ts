import { describe, expect, it } from 'vitest'
import { PIXELS, createNetwork, createRng } from '../engine/network'
import { backwardPass, tiltAt } from '../lib/error'
import { heardBy, pixelBlame } from './blame'

/** A made-up digit: a few inked pixels on blank paper. */
function image() {
  const rng = createRng(3)
  const x = new Float32Array(PIXELS)
  for (let k = 0; k < 90; k++) x[200 + Math.floor(rng() * 400)] = 0.2 + 0.8 * rng()
  return x
}

describe('the backward pass', () => {
  const net = createNetwork()
  const x = image()
  const bp = backwardPass(net, x, 7)

  it('matches testing one weight at a time, in every layer', () => {
    const rng = createRng(11)
    net.layers.forEach((l, layer) => {
      for (let n = 0; n < 40; n++) {
        const k = Math.floor(rng() * l.weights.length)
        const c = { layer, from: k % l.inSize, to: Math.floor(k / l.inSize) }
        expect(tiltAt(net, x, 7, c, l.weights[k])).toBeCloseTo(bp.tilts.layers[layer].weights[k], 4)
      }
    })
  })

  it('tells the right answer to be higher', () => {
    expect(bp.messages[2][7]).toBeGreaterThan(0)
    for (let k = 0; k < 10; k++) if (k !== 7) expect(bp.messages[2][k]).toBeLessThanOrEqual(0)
  })

  it('has each hidden neuron add up what it hears, and silent ones pass nothing back', () => {
    for (const l of [0, 1] as const) {
      for (let i = 0; i < 16; i++) {
        const h = heardBy(net, bp, l, i)
        expect(bp.messages[l][i]).toBeCloseTo(h.fires ? h.total : 0, 12)
      }
    }
  })

  it('gives blank pixels no blame', () => {
    const blame = pixelBlame(bp.tilts)
    for (let i = 0; i < PIXELS; i++) if (x[i] === 0) expect(blame[i]).toBe(0)
  })
})

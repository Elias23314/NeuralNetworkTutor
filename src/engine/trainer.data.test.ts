// The trainer on the real MNIST data: practice, scoring, and the step sizes the playground offers.
import { beforeAll, describe, expect, it } from 'vitest'
import { loadMnistFromDisk } from '../test/mnistFiles'
import type { Mnist } from './mnist'
import { Trainer } from './trainer'

let mnist: Mnist

beforeAll(async () => {
  mnist = await loadMnistFromDisk()
})

describe('Trainer', () => {
  it('starts at round 0 with a test score, and practices one batch per round', () => {
    const t = new Trainer(mnist)
    expect(t.round).toBe(0)
    expect(t.roundsPerPass).toBe(1_875)
    expect(t.accuracyHistory).toHaveLength(1)
    expect(t.practiceOnce()).toBeGreaterThan(0)
    t.practiceOnce()
    expect(t.round).toBe(2)
  })

  it('scoring twice in the same round keeps one point', () => {
    const t = new Trainer(mnist)
    t.practiceOnce()
    t.test()
    t.test()
    expect(t.accuracyHistory.map((p) => p.round)).toEqual([0, 1])
  })

  it('learns at the playground’s medium step size', () => {
    const t = new Trainer(mnist)
    for (let r = 0; r < 200; r++) t.practiceOnce()
    expect(t.test().accuracy).toBeGreaterThan(0.5)
  })

  it('stays stuck near guessing at the huge step size, as the playground says', () => {
    const t = new Trainer(mnist)
    t.eta = 40
    for (let r = 0; r < 100; r++) t.practiceOnce()
    expect(t.test().accuracy).toBeLessThan(0.3)
  })

  it('starts over from the same network on reset', () => {
    const t = new Trainer(mnist)
    const first = t.initialNetwork.layers[2].weights[0]
    for (let r = 0; r < 5; r++) t.practiceOnce()
    t.reset()
    expect(t.round).toBe(0)
    expect(t.network.layers[2].weights[0]).toBe(first)
    expect(t.accuracyHistory).toHaveLength(1)
  })
})

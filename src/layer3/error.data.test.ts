// Part 3's story on the real data: the error, the knob's valley, the step sizes, and one update of every knob.
import { describe, expect, it } from 'vitest'
import { applyGradients, createNetwork } from '../engine/network'
import { getSample } from '../engine/mnist'
import { Practice } from '../engine/trainer'
import { percentsFor } from '../lib/percents'
import { loadMnistFromDisk } from '../test/mnistFiles'
import { averageCurve, averageError, averageGradients, averageTiltAt, averageWalk, errorFor, errorGradients, errorOf, tiltAt } from '../lib/error'
import { ALL_KNOBS_ETA, KNOB, KNOB_ROUND, RATES } from './knob'

describe('part 3 on real data', () => {
  it('has a knob with a valley, and step sizes that crawl, settle, bounce and fly off', { timeout: 120_000 }, async () => {
    const mnist = await loadMnistFromDisk()
    const samples = Array.from({ length: 100 }, (_, k) => getSample(mnist.train, k))
    const set = { images: samples.map((s) => s.x), labels: samples.map((s) => s.label) }

    // The error's gradients match nudging, for a random network and one image.
    const random = createNetwork()
    const x7 = getSample(mnist.test, 0).x
    for (const c of [KNOB, { layer: 2, from: 5, to: 7 }, { layer: 0, from: 14 * 28 + 14, to: 3 }]) {
      const l = random.layers[c.layer]
      const g = errorGradients(random, x7, 7).layers[c.layer].weights[c.to * l.inSize + c.from]
      expect(g).toBeCloseTo(tiltAt(random, x7, 7, c, l.weights[c.to * l.inSize + c.from]), 6)
    }
    // A random guess sits near 0.9.
    expect(errorOf(percentsFor(random, x7), 7)).toBeGreaterThan(0.85)

    const t = new Practice(mnist.train)
    while (t.round < KNOB_ROUND) t.practiceOnce()
    const net = t.network
    const l = net.layers[KNOB.layer]
    const w0 = l.weights[KNOB.to * l.inSize + KNOB.from]

    // A valley: the lowest point is inside the range, and the current setting tilts downhill to the right.
    const curve = averageCurve(net, set, KNOB, -6, 6, 49)
    const low = curve.reduce((b, p) => (p.e < b.e ? p : b))
    expect(low.w).toBeGreaterThan(w0)
    expect(low.w).toBeLessThan(3)
    expect(curve[0].e - low.e).toBeGreaterThan(0.05)
    expect(curve.at(-1)!.e - low.e).toBeGreaterThan(0.05)
    expect(averageTiltAt(net, set, KNOB, w0)).toBeLessThan(0)

    // Small crawls (still short of the bottom after 12 steps), medium settles, big overshoots, huge flies off.
    const [small, medium, big, huge] = RATES.map((r) => averageWalk(net, set, KNOB, w0, r.eta, 12))
    expect(small.at(-1)!.w).toBeLessThan(low.w - 0.05)
    expect(Math.abs(medium.at(-1)!.w - low.w)).toBeLessThan(0.3)
    expect(big[1].w).toBeGreaterThan(low.w)
    expect(Math.min(...huge.map((p) => p.w))).toBeLessThan(-6)

    // One small update of every knob lowers the average error.
    const before = averageError(net, set)
    const after = averageError(applyGradients(net, averageGradients(net, set), ALL_KNOBS_ETA), set)
    expect(after).toBeLessThan(before)
    expect(errorFor(net, set.images[0], set.labels[0])).toBeGreaterThanOrEqual(0)
  })
})

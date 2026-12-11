// Part 4's story on the real data: the partly trained network reads the sloppy 7 as a 1, and a couple of rounds of
// the full loop on it fix that.
import { describe, expect, it } from 'vitest'
import { getSample } from '../engine/mnist'
import { argmax } from '../engine/network'
import { Practice } from '../engine/trainer'
import { backwardPass } from '../lib/error'
import { loadMnistFromDisk } from '../test/mnistFiles'
import { BLAME_ROUND, LABEL, SEVEN_INDEX, oneRound } from './blame'

/** The digit the partly trained network wrongly reads the 7 as, which part 4's text describes. */
const WRONG = 1

describe('part 4 on real data', () => {
  it('follows a 7 read as a 1, and fixes it in a couple of rounds', { timeout: 120_000 }, async () => {
    const mnist = await loadMnistFromDisk()
    const { x, label } = getSample(mnist.test, SEVEN_INDEX)
    expect(label).toBe(LABEL)
    const t = new Practice(mnist.train)
    while (t.round < BLAME_ROUND) t.practiceOnce()

    const bp = backwardPass(t.network, x, LABEL)
    expect(argmax(bp.pct)).toBe(WRONG)
    // The wrong answer hears "be lower" and the right one "be higher"; every other output only a faint "be higher",
    // since rising would take share from the wrong answer.
    const out = bp.messages[2]
    expect(out[LABEL]).toBeGreaterThan(0)
    expect(out[WRONG]).toBeLessThan(0)
    for (let k = 0; k < 10; k++) {
      if (k === LABEL || k === WRONG) continue
      expect(out[k]).toBeGreaterThanOrEqual(0)
      expect(out[k]).toBeLessThan(0.2 * Math.min(out[LABEL], -out[WRONG]))
    }

    // One round lifts the 7 without fixing it yet; the second makes it the guess.
    const one = oneRound(t.network, x, LABEL)
    const after1 = backwardPass(one, x, LABEL)
    expect(after1.pct[LABEL]).toBeGreaterThan(bp.pct[LABEL] + 0.05)
    expect(argmax(after1.pct)).toBe(WRONG)
    expect(argmax(backwardPass(oneRound(one, x, LABEL), x, LABEL).pct)).toBe(LABEL)
  })
})

// Part 4's helpers: the digit it follows, what one node hears, the blame on each pixel, and one round of training.
// The backward pass itself is in part 3's error.ts.
import { applyGradients, type Connection, type Gradients, type Network } from '../engine/network'
import { backwardPass, type BackwardPass } from '../lib/error'
import { KNOB_ROUND } from '../layer3/knob'

/** The digit part 4 follows: a sloppy 7, the 112th test digit. */
export const SEVEN_INDEX = 111
export const LABEL = 7
/** Part 3's network partway through training, which reads that 7 as a 1 (the data test checks this). */
export const BLAME_ROUND = KNOB_ROUND

/**
 * The learning rate for part 4's one-image rounds. Tilts on a single image are much bigger than tilts averaged over
 * many, so part 3's 0.5 would throw the 7 straight to 100%; at 0.005 it takes a couple of rounds.
 */
const ONE_IMAGE_ETA = 0.005

/** How far back the blame has reached: 0 the outputs, 1 hidden layer 2, 2 hidden layer 1, 3 the pixels. */
export type Stage = 0 | 1 | 2 | 3

export const STAGE_NAMES = ['the outputs', 'hidden layer 2', 'hidden layer 1', 'the pixels'] as const

/** What flowed in along a connection: the pixel's ink, or the source neuron's firing. */
export const inputAlong = (bp: BackwardPass, c: Connection) => (c.layer === 0 ? bp.fwd.x[c.from] : bp.fwd.layers[c.layer - 1].a[c.from])

/** A connection's tilt, from the backward pass. */
export const tiltOf = (bp: BackwardPass, c: Connection) => {
  const t = bp.tilts.layers[c.layer]
  return t.weights[c.to * t.inSize + c.from]
}

/** What one neuron in layer `l` (0: hidden layer 1, 1: hidden layer 2) hears from each neuron it feeds. */
export function heardBy(net: Network, bp: BackwardPass, l: 0 | 1, i: number) {
  const next = net.layers[l + 1]
  const parts = Array.from({ length: next.outSize }, (_, j) => {
    const w = next.weights[j * next.inSize + i]
    const message = bp.messages[l + 1][j]
    return { to: j, w, message, part: w * message }
  })
  const total = parts.reduce((s, p) => s + p.part, 0)
  const fires = bp.fwd.layers[l].a[i] > 0
  return { parts, total, fires }
}

/** For each pixel, the size of the blame its 16 connections get, added up. 0 for every blank pixel. */
export function pixelBlame(tilts: Gradients): Float64Array {
  const { inSize, outSize, weights } = tilts.layers[0]
  const blame = new Float64Array(inSize)
  for (let j = 0; j < outSize; j++) for (let i = 0; i < inSize; i++) blame[i] += Math.abs(weights[j * inSize + i])
  return blame
}

/** The network after one round of the full loop on this image: forward, error, backward, nudge every knob. */
export const oneRound = (net: Network, x: ArrayLike<number>, label: number, eta = ONE_IMAGE_ETA): Network =>
  applyGradients(net, backwardPass(net, x, label).tilts, eta)

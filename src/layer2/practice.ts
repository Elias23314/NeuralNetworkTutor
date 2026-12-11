// Shared pieces for part 2: the digit it follows, how a single update is made, and the training checkpoints.
import { argmax, type ForwardResult, type Network } from '../engine/network'
import { correct } from './correction'

/** The digit part 2 follows, as part 1 did. */
export const LABEL = 7

/**
 * The learning rate for part 2's single-image demos. Real practice uses 2 averaged over 32 images, so each image
 * moves the weights far less; 0.5 on one image keeps each update small enough to watch the 7 grow step by step.
 */
const DEMO_ETA = 0.5

/** Rounds at which the background run reports the network (one pass is 1,875 rounds of 32 images). */
export const CHECKPOINTS = [0, 10, 25, 50, 80, 120, 160, 220, 300, 450, 600, 900, 1300, 1875]

/** How many unseen test digits the "whole task" grid shows. */
export const GRID = 100

/** One update on one labeled image: every weight that played a part is nudged so `label` would score higher. */
export const update = (net: Network, x: ArrayLike<number>, label: number) => correct(net, x, label, DEMO_ETA)

/**
 * Part 2's hands-on knob: the weight from hidden layer 1's strongest neuron into the firing hidden-layer-2 neuron
 * with the biggest connection to the 7 output, so turning it can reach the 7.
 */
export function rippleKnob(network: Network, fwd: ForwardResult): { j0: number; m0: number } {
  const a1 = fwd.layers[0].a
  const a2 = fwd.layers[1].a
  const out = network.layers[2]
  let m = argmax(a2)
  for (let k = 0; k < a2.length; k++) {
    if (a2[k] > 0 && Math.abs(out.weights[LABEL * out.inSize + k]) > Math.abs(out.weights[LABEL * out.inSize + m])) m = k
  }
  return { j0: argmax(a1), m0: m }
}

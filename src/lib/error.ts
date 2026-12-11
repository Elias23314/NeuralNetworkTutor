// Part 3's error: how far the ten percentages are from the targets (100% on the right digit, 0% on the rest).
// Everything in part 3 — the curve, the tilt, the steps — is measured with this one number.
import { cloneNetwork, forward, zeroGradients, type Connection, type ForwardResult, type Gradients, type Network } from '../engine/network'
import { percentsOf } from './percents'

/** A copy of the network with one weight set to `w`. */
export function withStrength(net: Network, c: Connection, w: number): Network {
  const copy = cloneNetwork(net)
  const l = copy.layers[c.layer]
  l.weights[c.to * l.inSize + c.from] = w
  return copy
}

/**
 * The error for one image: each percentage's gap from its target, squared, added up. 0 is perfect; a confident
 * right answer is close to 0, and a confident wrong one is close to 2.
 */
export function errorOf(pct: ArrayLike<number>, label: number): number {
  let e = 0
  for (let k = 0; k < pct.length; k++) e += (pct[k] - (k === label ? 1 : 0)) ** 2
  return e
}

export const errorFor = (net: Network, x: ArrayLike<number>, label: number) => errorOf(percentsOf(forward(net, x)), label)

/** The error with one knob set to `w` and every other knob held still. */
const errorAt = (net: Network, x: ArrayLike<number>, label: number, c: Connection, w: number) =>
  errorFor(withStrength(net, c, w), x, label)

/**
 * The tilt of the error at setting `w`: how much the error changes per unit of turning the knob up. Negative means
 * turning it up goes downhill.
 */
export function tiltAt(net: Network, x: ArrayLike<number>, label: number, c: Connection, w: number): number {
  const h = 1e-4
  return (errorAt(net, x, label, c, w + h) - errorAt(net, x, label, c, w - h)) / (2 * h)
}

/** Repeated steps downhill on one knob: each step moves it by −(learning rate) × tilt. */
export function walk(net: Network, x: ArrayLike<number>, label: number, c: Connection, w0: number, eta: number, steps: number) {
  const points = [{ w: w0, e: errorAt(net, x, label, c, w0) }]
  let w = w0
  for (let s = 0; s < steps; s++) {
    w -= eta * tiltAt(net, x, label, c, w)
    if (!Number.isFinite(w) || Math.abs(w) > 1e6) break
    points.push({ w, e: errorAt(net, x, label, c, w) })
  }
  return points
}

export interface BackwardPass {
  fwd: ForwardResult
  /** The ten percentages. */
  pct: number[]
  error: number
  /**
   * What each neuron hears, by layer: messages[0] for hidden layer 1, [1] for hidden layer 2, [2] for the outputs.
   * Positive means "be higher": raising that neuron's weighted sum would lower the error, by this much per unit.
   * Negative means "be lower". Silent neurons hear 0, since nudging them a little changes nothing.
   */
  messages: Float64Array[]
  /** Every weight's (and bias's) tilt: how much the error changes per unit of turning it up. */
  tilts: Gradients
}

/** The backward pass for one image: the messages, layer by layer, and every weight's tilt. */
export function backwardPass(net: Network, x: ArrayLike<number>, label: number): BackwardPass {
  const fwd = forward(net, x)
  const pct = percentsOf(fwd)
  const last = net.layers.length - 1
  const messages: Float64Array[] = new Array(net.layers.length)
  // At the outputs: the error is Σ (p − target)², and each percentage depends on every output's total.
  const g = pct.map((p, k) => 2 * (p - (k === label ? 1 : 0)))
  const mean = g.reduce((s, gi, i) => s + gi * pct[i], 0)
  messages[last] = Float64Array.from(pct, (p, k) => -p * (g[k] - mean))
  // Back one layer at a time: each firing neuron adds up the messages it feeds into, weighted by its connections.
  for (let l = last; l > 0; l--) {
    const { inSize, outSize, weights } = net.layers[l]
    const z = fwd.layers[l - 1].z
    const heard = new Float64Array(inSize)
    for (let i = 0; i < inSize; i++) {
      if (z[i] <= 0) continue
      let s = 0
      for (let j = 0; j < outSize; j++) s += weights[j * inSize + i] * messages[l][j]
      heard[i] = s
    }
    messages[l - 1] = heard
  }
  // A weight's tilt: minus (the message at the node it feeds) × (what flowed in along it).
  const tilts = zeroGradients(net)
  net.layers.forEach(({ inSize, outSize }, l) => {
    const input = l === 0 ? fwd.x : fwd.layers[l - 1].a
    const t = tilts.layers[l]
    for (let j = 0; j < outSize; j++) {
      const m = messages[l][j]
      if (m === 0) continue
      t.biases[j] = -m
      for (let i = 0; i < inSize; i++) if (input[i] !== 0) t.weights[j * inSize + i] = -m * input[i]
    }
  })
  return { fwd, pct, error: errorOf(pct, label), messages, tilts }
}

/** Every weight's tilt at once, from one backward pass. */
export const errorGradients = (net: Network, x: ArrayLike<number>, label: number): Gradients => backwardPass(net, x, label).tilts

/** A set of labeled images to average the error over. */
export interface Labeled {
  images: ArrayLike<number>[]
  labels: number[]
}

/** The error averaged over a set of images: what training actually makes smaller. */
export function averageError(net: Network, set: Labeled): number {
  let e = 0
  for (let k = 0; k < set.images.length; k++) e += errorFor(net, set.images[k], set.labels[k])
  return e / set.images.length
}

/** The average error with one knob set to `w`. */
export const averageErrorAt = (net: Network, set: Labeled, c: Connection, w: number) => averageError(withStrength(net, c, w), set)

/** The tilt of the average error at setting `w`. */
export function averageTiltAt(net: Network, set: Labeled, c: Connection, w: number): number {
  const h = 1e-4
  return (averageErrorAt(net, set, c, w + h) - averageErrorAt(net, set, c, w - h)) / (2 * h)
}

/** The average error at `n` evenly spaced settings of one knob. */
export function averageCurve(net: Network, set: Labeled, c: Connection, from: number, to: number, n = 121) {
  return Array.from({ length: n }, (_, i) => {
    const w = from + ((to - from) * i) / (n - 1)
    return { w, e: averageErrorAt(net, set, c, w) }
  })
}

/** Steps downhill on one knob for the average error. Stops early if a step flies far off. */
export function averageWalk(net: Network, set: Labeled, c: Connection, w0: number, eta: number, steps: number) {
  const points = [{ w: w0, e: averageErrorAt(net, set, c, w0) }]
  let w = w0
  for (let s = 0; s < steps; s++) {
    w -= eta * averageTiltAt(net, set, c, w)
    if (!Number.isFinite(w)) break
    points.push({ w, e: averageErrorAt(net, set, c, w) })
    if (Math.abs(w) > 1000) break
  }
  return points
}

/** Every knob's tilt for the average error over a set (the gradients, averaged). */
export function averageGradients(net: Network, set: Labeled): Gradients {
  const total = zeroGradients(net)
  const n = set.images.length
  for (let k = 0; k < n; k++) {
    const g = errorGradients(net, set.images[k], set.labels[k])
    g.layers.forEach((l, li) => {
      const t = total.layers[li]
      for (let i = 0; i < l.weights.length; i++) if (l.weights[i] !== 0) t.weights[i] += l.weights[i] / n
      for (let i = 0; i < l.biases.length; i++) t.biases[i] += l.biases[i] / n
    })
  }
  return total
}

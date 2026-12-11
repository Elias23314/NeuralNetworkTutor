// Part 3, step 5: every weight has its own tilt, and one update nudges all the weights downhill together.
import { useMemo, useState } from 'react'
import { WEIGHT_COUNT, applyGradients, argmax, forward, neuronName, type Network } from '../engine/network'
import { fmt, signed, thousands } from '../lib/format'
import { averageError, averageGradients, type Labeled } from '../lib/error'
import { ALL_KNOBS_ETA, KNOB } from './knob'

/** How many of a set the network reads correctly. */
const rightOf = (net: Network, set: Labeled) =>
  set.images.reduce((n, x, k) => n + (argmax(forward(net, x).layers[2].z) === set.labels[k] ? 1 : 0), 0)

export function AllKnobs({ net, set }: { net: Network; set: Labeled }) {
  const grads = useMemo(() => averageGradients(net, set), [net, set])
  const [eta, setEta] = useState<number | null>(null)
  const before = useMemo(() => ({ e: averageError(net, set), right: rightOf(net, set) }), [net, set])
  const after = useMemo(() => {
    if (eta === null) return null
    const next = applyGradients(net, grads, eta)
    return { e: averageError(next, set), right: rightOf(next, set) }
  }, [net, set, grads, eta])

  // The 16 knobs into neuron C, each with its own tilt.
  const into = grads.layers[KNOB.layer]
  const tilts = Array.from({ length: into.inSize }, (_, j) => into.weights[KNOB.to * into.inSize + j])
  const maxTilt = Math.max(...tilts.map(Math.abs), 1e-9)
  let up = 0
  let down = 0
  let flat = 0
  for (const l of grads.layers) for (const g of l.weights) {
    if (g === 0) flat++
    else if (g < 0) up++
    else down++
  }

  return (
    <div>
      <div className="allk-row">
        <div>
          <div className="sub" style={{ marginBottom: 6 }}>
            The tilt of each weight into node {neuronName(2, KNOB.to)}
          </div>
          <div className="tilts" role="list">
            {tilts.map((t, j) => (
              <div key={j} role="listitem" className={`tilt${j === KNOB.from ? ' on' : ''}`}>
                <span className="mono nm">
                  {neuronName(1, j)} → {neuronName(2, KNOB.to)}
                </span>
                <span className="tb">
                  <i className={t < 0 ? 'neg' : 'pos'} style={{ width: `${(50 * Math.abs(t)) / maxTilt}%`, [t < 0 ? 'right' : 'left']: '50%' }} />
                </span>
                <span className="mono tvv">{t === 0 ? '0' : signed(t, 4)}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="sub" style={{ marginBottom: 6 }}>
            All {thousands(up + down + flat)} weights
          </div>
          <div className="kv">
            <span>Downhill is turning up</span>
            <span className="m">{thousands(up)}</span>
          </div>
          <div className="kv">
            <span>Downhill is turning down</span>
            <span className="m">{thousands(down)}</span>
          </div>
          <div className="kv">
            <span>Flat (played no part)</span>
            <span className="m">{thousands(flat)}</span>
          </div>
          <div className="btns" style={{ marginTop: 14 }}>
            <button className="btn sm" onClick={() => setEta(ALL_KNOBS_ETA)}>
              Nudge all of them downhill
            </button>
            <button className="btn sec sm" onClick={() => setEta(ALL_KNOBS_ETA * 4)}>
              Try a nudge 4 times bigger
            </button>
          </div>
          <div className="allk-result" aria-live="polite">
            <div className="kv">
              <span>Average error on the 100 practice images</span>
              <span className="m">
                {fmt(before.e, 3)}
                {after && <> → {fmt(after.e, 3)}</>}
              </span>
            </div>
            <div className="kv">
              <span>Read correctly</span>
              <span className="m">
                {before.right} of 100
                {after && <> → {after.right}</>}
              </span>
            </div>
            {after && (
              <p className="body" style={{ marginTop: 8 }}>
                {after.e < before.e
                  ? `One small nudge, with every weight moving its own little way downhill, and the error drops from ${fmt(before.e, 3)} to ${fmt(after.e, 3)}.`
                  : `Too big: with ${thousands(WEIGHT_COUNT)} weights all moving at once, a big nudge overshoots, and the error jumps from ${fmt(before.e, 3)} to ${fmt(after.e, 3)}. That is why the learning rate stays small.`}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

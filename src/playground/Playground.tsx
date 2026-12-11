// The playground: train the real network, then test it on your own handwriting. One column, two steps.
import { useMemo, useState } from 'react'
import { hasInk } from '../engine/drawing'
import { PIXELS, argmax } from '../engine/network'
import { percent, percentsFor } from '../lib/percents'
import { PercentBars } from '../layer2/PercentBars'
import { AccuracyChart } from './Charts'
import { DrawPad } from './DrawPad'
import { thousands } from '../lib/format'
import type { Snapshot } from '../lib/protocol'
import { useTrainer, type Send } from '../lib/useTrainer'

/** Step sizes (learning rates) to train with. Medium is the one the lessons use. */
const STEP_SIZES = [
  { name: 'Small', eta: 0.5 },
  { name: 'Medium', eta: 2 },
  { name: 'Big', eta: 10 },
  { name: 'Huge', eta: 40 },
]
const HUGE = STEP_SIZES[STEP_SIZES.length - 1].eta

export function Playground() {
  const { status, send } = useTrainer()
  return (
    <main className="pg pg-simple">
      <div className="pg-head">
        <div>
          <h1>Playground</h1>
          <p className="lede">Train the network yourself, then test it on your own handwriting.</p>
        </div>
      </div>
      {status.kind === 'loading' && <p className="notice">Loading 70,000 handwritten digits…</p>}
      {status.kind === 'error' && (
        <p className="notice" role="alert">
          Couldn&rsquo;t start the network: {status.message}
        </p>
      )}
      {status.kind === 'ready' && (
        <>
          <Train state={status.state} send={send} />
          <Test state={status.state} sample7={status.samples[7]} />
        </>
      )}
    </main>
  )
}

function Train({ state, send }: { state: Snapshot; send: Send }) {
  const busy = state.playing || state.pending > 0
  const accuracy = state.lastTest?.accuracy ?? null
  // Huge steps fly off: after a while of training it's still no better than guessing.
  const overshooting = state.eta >= HUGE && state.round >= 100 && accuracy !== null && accuracy < 0.5
  const sizeIndex = Math.max(0, STEP_SIZES.findIndex((s) => s.eta === state.eta))
  return (
    <section className="panel pg-step">
      <h2 className="h3">
        <span className="fnum-lg">1</span> Train it
      </h2>
      <div className="pg-train">
        <div className="btns">
          <button className="btn" onClick={() => send({ type: busy ? 'pause' : 'play' })}>
            {busy ? 'Pause' : state.round === 0 ? 'Train ▶' : 'Keep training ▶'}
          </button>
          <button className="btn sec" disabled={state.round === 0} onClick={() => send({ type: 'reset' })}>
            Reset
          </button>
        </div>
        <p className="pg-score" aria-live="polite">
          <span className="mono">{accuracy === null ? '–' : `${(accuracy * 100).toFixed(1)}%`}</span> of test digits right
          <span className="pg-sub">
            {state.round === 0
              ? 'Untrained: it’s just guessing.'
              : `After ${thousands(state.round * 32)} practice images.`}
          </span>
        </p>
      </div>
      <div className="pg-rate">
        <label className="sub" htmlFor="nudge-size">
          Nudge size
        </label>
        <input
          id="nudge-size"
          type="range"
          min={0}
          max={STEP_SIZES.length - 1}
          step={1}
          value={sizeIndex}
          aria-valuetext={`${STEP_SIZES[sizeIndex].name}, ${STEP_SIZES[sizeIndex].eta}`}
          onChange={(e) => send({ type: 'setEta', eta: STEP_SIZES[Number(e.target.value)].eta })}
        />
        <span className="pg-rate-value">
          {STEP_SIZES[sizeIndex].name} <span className="mono">{STEP_SIZES[sizeIndex].eta}</span>
        </span>
      </div>
      <div className="chart">
        <AccuracyChart points={state.accuracyHistory} roundsPerPass={state.roundsPerPass} />
      </div>
      {overshooting && (
        <p className="pg-note" aria-live="polite">
          Nudges this big overshoot, so it can&rsquo;t settle and stays stuck near guessing. Pick a smaller nudge size and
          press Reset. Part 3, step 4 shows why.
        </p>
      )}
    </section>
  )
}

function Test({ state, sample7 }: { state: Snapshot; sample7: Float32Array }) {
  const [seed, setSeed] = useState(sample7)
  const [image, setImage] = useState(sample7)
  const pct = useMemo(() => percentsFor(state.network, image), [state.network, image])
  const inked = hasInk(image)
  const guess = argmax(pct)
  return (
    <section className="panel pg-step">
      <h2 className="h3">
        <span className="fnum-lg">2</span> Test it
      </h2>
      <div className="pg-test">
        <div className="pg-draw">
          <DrawPad seed={seed} onChange={setImage} />
          <button
            className="btn sec sm"
            onClick={() => {
              const blank = new Float32Array(PIXELS)
              setSeed(blank)
              setImage(blank)
            }}
          >
            Clear
          </button>
        </div>
        <div>
          <p className="pg-guess" aria-live="polite">
            {inked ? (
              <>
                It reads this as a <b>{guess}</b> <span className="mono">({percent(pct[guess])})</span>
              </>
            ) : (
              'Draw a digit in the box.'
            )}
          </p>
          {inked && <PercentBars pct={pct} answer={-1} />}
        </div>
      </div>
    </section>
  )
}

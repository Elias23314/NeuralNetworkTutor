// Part 2, step 6: why updates make the network better, from one image, to the whole task, to why it carries over.
import { useMemo, useState } from 'react'
import { WEIGHT_COUNT, argmax, type Network } from '../engine/network'
import { thousands } from '../lib/format'
import { PixelImage } from '../components/PixelImage'
import { percent, percentsFor } from '../lib/percents'
import { PercentBars } from './PercentBars'
import { LABEL } from './practice'
import type { Checkpoint } from '../lib/useCheckpoints'

/** View 1: the loop run on the same 7 over and over. */
export function OneImage({
  start,
  net,
  image,
  history,
  onUpdate,
  onReset,
}: {
  start: Network
  net: Network
  image: Float32Array
  /** The 7's percentage before any update, then after each one. */
  history: number[]
  onUpdate: (times: number) => void
  onReset: () => void
}) {
  const pct = useMemo(() => percentsFor(net, image), [net, image])
  const pct0 = useMemo(() => percentsFor(start, image), [start, image])
  const n = history.length - 1
  return (
    <div>
      <div className="view-row">
        <figure className="loop2-img">
          <PixelImage image={image} size={96} label={`The training ${LABEL}`} />
          <figcaption>the same {LABEL}, every time</figcaption>
        </figure>
        <div className="view-main">
          <div className="btns">
            <button className="btn sm" onClick={() => onUpdate(1)}>
              Run the loop once
            </button>
            <button className="btn sec sm" onClick={() => onUpdate(5)}>
              Run it 5 times
            </button>
            {n > 0 && (
              <button className="lnk" style={{ fontSize: 14 }} onClick={onReset}>
                Start over
              </button>
            )}
          </div>
          <div className="hist mono" aria-live="polite">
            {history.slice(-9).map((p, i, shown) => (
              <span key={history.length - shown.length + i} className={i === shown.length - 1 ? 'now' : undefined}>
                {i > 0 && <span className="arrow">→</span>}
                {percent(p)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <PercentBars pct={pct} answer={LABEL} before={n > 0 ? pct0 : undefined} />
      <p className="body" style={{ marginTop: 10 }}>
        {n === 0 ? (
          <>Each run is a forward pass, then an update. Run it a few times and watch the {LABEL} bar.</>
        ) : (
          <>
            After {n} update{n === 1 ? '' : 's'}, the {LABEL} gets <span className="mono">{percent(pct[LABEL])}</span>, up
            from <span className="mono">{percent(pct0[LABEL])}</span>. Every update makes the right answer score a little
            higher next time, and the gains add up. The light bars show where each digit started.
          </>
        )}
      </p>
    </div>
  )
}

/** View 2: 100 digits it never practiced on, right or wrong, along one pass of real training. */
export function TaskGrid({
  grid,
  checkpoints,
  total,
  idx: controlled,
  setIdx: setControlled,
}: {
  grid: { images: Float32Array[]; labels: number[] }
  checkpoints: Checkpoint[]
  total: number
  /** Which checkpoint to show, when another part of the page shares the slider. */
  idx?: number
  setIdx?: (i: number) => void
}) {
  const [own, setOwn] = useState(0)
  const idx = controlled ?? own
  const setIdx = setControlled ?? setOwn
  const i = Math.min(idx, checkpoints.length - 1)
  const cp = checkpoints[i]
  if (!cp) return <p className="notice">Training a network in the background so you can scrub through it…</p>
  const right = cp.correct.filter(Boolean).length
  const loading = checkpoints.length < total
  const preds = cp.correct
  return (
    <div>
      <div className="task-control">
        <label className="sub" htmlFor="task-slider">
          Training so far
        </label>
        <input
          id="task-slider"
          type="range"
          min={0}
          max={checkpoints.length - 1}
          step={1}
          value={i}
          onChange={(e) => setIdx(Number(e.target.value))}
        />
        <span className="task-read" aria-live="polite">
          <b>{thousands(cp.round * 32)}</b> images practiced · <b>{right} of 100</b> right
        </span>
      </div>
      {loading && (
        <p className="small">
          Still training in the background: {checkpoints.length} of {total} points ready. The slider grows as they arrive.
        </p>
      )}
      <div className="task-grid" role="list" aria-label={`${right} of 100 test digits read correctly`}>
        {grid.images.map((img, k) => (
          <div key={k} role="listitem" className={`tile${preds[k] ? ' ok' : ''}`} title={`A ${grid.labels[k]}: ${preds[k] ? 'read correctly' : 'read wrongly'}`}>
            <PixelImage image={img} size={34} label={`A ${grid.labels[k]}, ${preds[k] ? 'right' : 'wrong'}`} />
          </div>
        ))}
      </div>
    </div>
  )
}

/** View 3: updates on one 7 also lift other 7s, because every image goes through the same knobs. */
export function CarryOver({
  grid,
  start,
  net,
  updates,
}: {
  grid: { images: Float32Array[]; labels: number[] }
  start: Network
  net: Network
  updates: number
}) {
  const sevens = useMemo(() => grid.images.filter((_, k) => grid.labels[k] === LABEL), [grid])
  const rows = useMemo(
    () => sevens.map((x) => ({ x, before: percentsFor(start, x)[LABEL], after: percentsFor(net, x)[LABEL] })),
    [sevens, start, net],
  )
  const others = useMemo(() => {
    const xs = grid.images.filter((_, k) => grid.labels[k] !== LABEL)
    const avg = (n: Network) => xs.reduce((s, x) => s + percentsFor(n, x)[LABEL], 0) / xs.length
    return { before: avg(start), after: avg(net) }
  }, [grid, start, net])
  const avgBefore = rows.reduce((s, r) => s + r.before, 0) / rows.length
  const avgAfter = rows.reduce((s, r) => s + r.after, 0) / rows.length
  const nowSaid7 = useMemo(() => grid.images.filter((x) => argmax(percentsFor(net, x)) === LABEL).length, [grid, net])

  return (
    <div>
      {updates === 0 ? (
        <p className="body">
          Run the loop on the {LABEL} a few times in &ldquo;One image&rdquo; above, then come back here to see what it did to
          other {LABEL}s.
        </p>
      ) : (
        <>
          <div className="sub" style={{ marginBottom: 8 }}>
            The other {rows.length} {LABEL}s in the grid: their {LABEL} percentage before → after your {updates} update
            {updates === 1 ? '' : 's'}
          </div>
          <div className="carry">
            {rows.map((r, k) => (
              <figure key={k} className="carry-tile">
                <PixelImage image={r.x} size={44} label={`Another ${LABEL}`} />
                <figcaption className="mono">
                  {percent(r.before, 0)}
                  <span className="arrow">→</span>
                  <b>{percent(r.after, 0)}</b>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="carry-sum">
            <div className="kv">
              <span>Other {LABEL}s, on average</span>
              <span className="m">
                {percent(avgBefore)} → {percent(avgAfter)}
              </span>
            </div>
            <div className="kv">
              <span>Digits that aren&rsquo;t {LABEL}s, on average</span>
              <span className="m">
                {percent(others.before)} → {percent(others.after)}
              </span>
            </div>
          </div>
        </>
      )}
      <p className="body" style={{ marginTop: 12 }}>
        Every image goes through the same {thousands(WEIGHT_COUNT)} weights. A nudge that helps one {LABEL} also helps other {LABEL}s that look
        like it: their ink lands on many of the same pixels, so it flows through many of the same weights. That&rsquo;s how
        practice on examples becomes skill at the task.
      </p>
      {updates > 0 && (
        <p className="body">
          Notice the second line too. Practicing on nothing but one {LABEL} also nudges other digits toward &ldquo;{LABEL}
          &rdquo; ({nowSaid7} of the 100 grid digits are now read as {LABEL}s). Real training mixes all ten digits, so the
          updates for 2s, 3s and the rest pull those back. After thousands of mixed updates, what&rsquo;s left is what
          actually sets each digit apart.
        </p>
      )}
    </div>
  )
}

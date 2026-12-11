// Part 3, steps 3 and 4: one weight's error curve. Step 3 turns the weight and reads the tilt; step 4 takes steps downhill.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Network } from '../engine/network'
import { fmt, signed } from '../lib/format'
import { averageErrorAt, averageTiltAt, averageWalk, type Labeled } from '../lib/error'
import { KNOB, KNOB_NAME, KNOB_RANGE, RATES } from './knob'

const CW = 600
const CH = 320
const PAD = { l: 56, r: 20, t: 18, b: 46 }

interface Point {
  w: number
  e: number
}

/** The curve, shared by steps 3 and 4. Draws the setting's dot and tilt line, or a walk's steps. */
function Chart({
  curve: full,
  w,
  tilt,
  walk,
  shown,
  range = KNOB_RANGE,
}: {
  curve: Point[]
  w?: number
  tilt?: number
  walk?: Point[]
  shown?: number
  /** The settings shown; step 4 zooms in on the valley. */
  range?: [number, number]
}) {
  const [lo, hi] = range
  const curve = full.filter((p) => p.w >= lo - 1e-9 && p.w <= hi + 1e-9)
  const es = curve.map((p) => p.e)
  const yMin = Math.min(...es)
  const yMax = Math.max(...es)
  const pad = (yMax - yMin) * 0.12
  const y0 = yMin - pad
  const y1 = yMax + pad
  const sx = (v: number) => PAD.l + ((CW - PAD.l - PAD.r) * (Math.min(hi, Math.max(lo, v)) - lo)) / (hi - lo)
  const sy = (v: number) => CH - PAD.b - ((CH - PAD.t - PAD.b) * (Math.min(y1, Math.max(y0, v)) - y0)) / (y1 - y0)
  const span = hi - lo
  const tickStep = span > 8 ? 2 : 1
  const ticks = Array.from({ length: Math.floor(span / tickStep) + 1 }, (_, i) => Math.ceil(lo / tickStep) * tickStep + i * tickStep).filter((t) => t <= hi)
  const yTicks = [0, 1, 2, 3].map((i) => y0 + ((y1 - y0) * (i + 0.5)) / 4)
  const steps = walk ? walk.slice(0, (shown ?? walk.length - 1) + 1) : []
  const off = (p: Point) => p.w < lo || p.w > hi

  return (
    <svg className="kchart" viewBox={`0 0 ${CW} ${CH}`} role="img" aria-label={`The average error for every setting of ${KNOB_NAME}.`}>
      <defs>
        <marker id="k-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L8 4L0 8z" fill="var(--ink)" />
        </marker>
      </defs>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={CW - PAD.r} y1={sy(t)} y2={sy(t)} stroke="var(--track)" />
          <text x={PAD.l - 8} y={sy(t) + 4} fontSize={11.5} fill="var(--muted)" textAnchor="end">
            {fmt(t, 3)}
          </text>
        </g>
      ))}
      {ticks.map((t) => (
        <text key={t} x={sx(t)} y={CH - PAD.b + 18} fontSize={11.5} fill="var(--muted)" textAnchor="middle">
          {t > 0 ? `+${t}` : t}
        </text>
      ))}
      <polyline
        points={curve.map((p) => `${sx(p.w).toFixed(1)},${sy(p.e).toFixed(1)}`).join(' ')}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={2.3}
        strokeLinejoin="round"
      />
      <text x={(PAD.l + CW - PAD.r) / 2} y={CH - 8} fontSize={12} fill="var(--muted)" textAnchor="middle">
        Setting of the weight {KNOB_NAME}
      </text>
      <text x={14} y={(PAD.t + CH - PAD.b) / 2} fontSize={12} fill="var(--muted)" textAnchor="middle" transform={`rotate(-90 14 ${(PAD.t + CH - PAD.b) / 2})`}>
        Average error
      </text>

      {w !== undefined && tilt !== undefined && (
        <>
          {/* The tilt: a short straight line through the current point, sloping like the curve. */}
          <line
            x1={sx(w - 1)}
            y1={sy(averagePoint(curve, w) - tilt)}
            x2={sx(w + 1)}
            y2={sy(averagePoint(curve, w) + tilt)}
            stroke="var(--excite)"
            strokeWidth={2.5}
            strokeDasharray="6 3"
          />
          <circle cx={sx(w)} cy={sy(averagePoint(curve, w))} r={6.5} fill="var(--excite)" stroke="#fff" strokeWidth={2} />
        </>
      )}

      {/* Each step drawn as a hop, so even short jumps show, and which way it went. */}
      {steps.map((p, i) => {
        if (i === 0) return null
        const q = steps[i - 1]
        // Steps taken entirely off the chart can't be drawn on it; the label below says how far it went.
        if (off(p) && off(q)) return null
        const x1 = sx(q.w)
        const x2 = sx(p.w)
        const y1 = sy(q.e)
        const y2 = sy(p.e)
        const lift = 18 + Math.min(70, Math.abs(x2 - x1) * 0.35)
        return (
          <path
            key={`s${i}`}
            d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - lift} ${x2} ${y2}`}
            fill="none"
            stroke={off(p) ? 'var(--inhibit)' : 'var(--ink)'}
            strokeWidth={1.6}
            strokeDasharray={off(p) ? '4 3' : undefined}
            markerEnd="url(#k-head)"
          />
        )
      })}
      {steps.map((p, i) =>
        off(p) ? null : (
          <circle key={`p${i}`} cx={sx(p.w)} cy={sy(p.e)} r={i === steps.length - 1 ? 6 : 4} fill={i === 0 ? 'var(--excite)' : 'var(--ink)'} stroke="#fff" strokeWidth={1.5} />
        ),
      )}
      {(() => {
        // Label only the farthest point a walk flew off to.
        const far = steps.filter(off).reduce<Point | null>((f, p) => (!f || Math.abs(p.w) > Math.abs(f.w) ? p : f), null)
        if (!far) return null
        const left = far.w < lo
        return (
          <text x={left ? PAD.l + 6 : CW - PAD.r - 6} y={PAD.t + 14} fontSize={12.5} fontWeight={700} fill="var(--inhibit)" textAnchor={left ? 'start' : 'end'}>
            {left ? '← ' : ''}flew off the chart, as far as {fmt(far.w, 1)}
            {left ? '' : ' →'}
          </text>
        )
      })()}
    </svg>
  )
}

/** The curve's value at `w`, read off the computed points (close enough for drawing). */
function averagePoint(curve: Point[], w: number): number {
  const i = curve.findIndex((p) => p.w >= w)
  if (i <= 0) return curve[0].e
  const a = curve[i - 1]
  const b = curve[i]
  return a.e + ((b.e - a.e) * (w - a.w)) / (b.w - a.w)
}

/** Step 3: turn the knob, watch the error and the tilt. */
export function TurnKnob({ net, set, curve, w0, w, setW }: { net: Network; set: Labeled; curve: Point[]; w0: number; w: number; setW: (w: number) => void }) {
  const e = useMemo(() => averageErrorAt(net, set, KNOB, w), [net, set, w])
  const tilt = useMemo(() => averageTiltAt(net, set, KNOB, w), [net, set, w])
  const flat = Math.abs(tilt) < 0.002
  const downhill = tilt < 0 ? 'up' : 'down'
  return (
    <div>
      <div className="ripple-control">
        <label className="sub" htmlFor="knob-w">
          The weight {KNOB_NAME}
        </label>
        <input id="knob-w" type="range" min={KNOB_RANGE[0]} max={KNOB_RANGE[1]} step={0.01} value={w} onChange={(ev) => setW(Number(ev.target.value))} />
        <span className="mono ripple-w">{signed(w, 2)}</span>
        {Math.abs(w - w0) > 1e-9 && (
          <button className="lnk" style={{ fontSize: 14 }} onClick={() => setW(w0)}>
            Put it back ({signed(w0, 2)})
          </button>
        )}
      </div>
      <div className="knob-row">
        <Chart curve={curve} w={w} tilt={tilt} />
        <div className="knob-read" aria-live="polite">
          <div className="kv">
            <span>Average error here</span>
            <span className="m">{fmt(e, 3)}</span>
          </div>
          <div className="kv">
            <span>Tilt here</span>
            <span className="m">{signed(tilt, 4)}</span>
          </div>
          <p className="body" style={{ marginTop: 8 }}>
            {flat ? (
              <>
                The curve is <b>flat</b> here: turning this weight barely changes the error, so right now it hardly matters.
                {w < 0 && ' Turned down this far, node C stays silent, so nothing flows through the weight at all.'}
              </>
            ) : (
              <>
                The curve tilts {tilt < 0 ? 'down to the right' : 'down to the left'}, so <b>downhill is turning it {downhill}</b>.
                {Math.abs(tilt) > 0.05 ? ' It’s steep here: this weight matters a lot right now.' : ' The tilt is gentle: this weight matters only a little right now.'}
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}

/** Step 4: steps downhill on the same curve, at a chosen step size. */
export function StepSize({ net, set, curve, w0 }: { net: Network; set: Labeled; curve: Point[]; w0: number }) {
  const [eta, setEta] = useState(RATES[1].eta)
  const walk = useMemo(() => averageWalk(net, set, KNOB, w0, eta, 12), [net, set, w0, eta])
  const [shown, setShown] = useState(0)
  const timers = useRef<number[]>([])
  const run = () => {
    timers.current.forEach(clearTimeout)
    setShown(0)
    timers.current = walk.slice(1).map((_, i) => window.setTimeout(() => setShown(i + 1), 320 * (i + 1)))
  }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const last = walk[Math.min(shown, walk.length - 1)]
  const rate = RATES.find((r) => r.eta === eta) ?? RATES[1]
  const lowest = curve.reduce((b, p) => (p.e < b.e ? p : b))
  const outcome =
    shown < walk.length - 1
      ? null
      : rate.name === 'small'
        ? 'Small nudges crawl: after 12 nudges it is still on its way down.'
        : rate.name === 'medium'
          ? 'Medium nudges settle into the bottom of the valley in a few nudges.'
          : rate.name === 'big'
            ? 'Big nudges jump past the bottom, land on the other side, and bounce back and forth before settling.'
            : 'Huge nudges fly right off the curve. The tilt far out is almost flat, so it struggles to find its way back.'

  return (
    <div>
      <div className="sub" id="rate-q" style={{ marginBottom: 8 }}>
        Nudge size (learning rate)
      </div>
      <div className="chips" role="group" aria-labelledby="rate-q">
        {RATES.map((r) => (
          <button
            key={r.eta}
            className="chip"
            aria-pressed={eta === r.eta}
            onClick={() => {
              timers.current.forEach(clearTimeout)
              setEta(r.eta)
              setShown(0)
            }}
          >
            {r.name} <span className="rate-note">{r.eta}</span>
          </button>
        ))}
      </div>
      <div className="btns" style={{ margin: '12px 0' }}>
        <button className="btn sm" onClick={run}>
          Take 12 nudges downhill
        </button>
        <span className="small" aria-live="polite">
          {shown === 0 ? `Each nudge moves the weight by −(learning rate) × tilt, starting from ${signed(w0, 2)}.` : `Nudge ${shown}: setting ${signed(last.w, 2)}, error ${fmt(last.e, 3)}`}
        </span>
      </div>
      <Chart curve={curve} walk={walk} shown={shown} range={[-2.5, 3.5]} />
      {outcome && (
        <p className="body" style={{ marginTop: 8 }} aria-live="polite">
          {outcome} The bottom is at about {signed(lowest.w, 1)}.
        </p>
      )}
    </div>
  )
}

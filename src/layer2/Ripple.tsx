// Part 2, step 5: turn one weight between the hidden layers and follow the ripple all the way to the percentages.
import { useMemo, useState } from 'react'
import { FAINT, shade } from '../components/diagram'
import { DIGITS, HIDDEN, forward, neuronName, type Network } from '../engine/network'
import { percent, percentsOf } from '../lib/percents'
import { withStrength } from '../lib/error'
import { fmt, signed } from '../lib/format'
import { PercentBars } from './PercentBars'
import { LABEL, rippleKnob } from './practice'

const W = 720
const H = 420
const L1_X = 100
const L2_X = 360
const OUT_X = 610
const rowY = (j: number) => 28 + 24 * j
const outY = (k: number) => 40 + 38 * k
const RANGE = 5

const halo = { stroke: '#fff', strokeWidth: 4, paintOrder: 'stroke' as const }

export function Ripple({ network, image }: { network: Network; image: Float32Array }) {
  const start = useMemo(() => forward(network, image), [network, image])
  // The weight to turn: from hidden layer 1's strongest neuron into the firing layer-2 neuron that most affects the 7.
  const { j0, m0 } = useMemo(() => rippleKnob(network, start), [network, start])
  const second = network.layers[1]
  const w0 = second.weights[m0 * second.inSize + j0]
  const [w, setW] = useState(w0)

  const net = useMemo(() => withStrength(network, { layer: 1, from: j0, to: m0 }, w), [network, j0, m0, w])
  const fwd = useMemo(() => forward(net, image), [net, image])
  const pct0 = useMemo(() => percentsOf(start), [start])
  const pct = percentsOf(fwd)
  const a1 = fwd.layers[0].a
  const a2 = fwd.layers[1].a
  const maxA1 = Math.max(...a1, 1e-9)
  const maxA2 = Math.max(...a2, 1e-9)
  const third = network.layers[2]
  const outPush = Array.from({ length: DIGITS }, (_, k) => a2[m0] * third.weights[k * third.inSize + m0])
  const maxOut = Math.max(...outPush.map(Math.abs), 1e-9)
  const from = neuronName(1, j0)
  const to = neuronName(2, m0)
  const contrib = a1[j0] * w
  const z = fwd.layers[1].z[m0]
  const silent = a2[m0] === 0
  const moved = Math.abs(w - w0) > 1e-9

  return (
    <div>
      <div className="ripple-control">
        <label className="sub" htmlFor="ripple-w">
          The weight on {from} → {to}
        </label>
        <input
          id="ripple-w"
          type="range"
          min={-RANGE}
          max={RANGE}
          step={0.01}
          value={w}
          onChange={(e) => setW(Number(e.target.value))}
        />
        <span className="mono ripple-w">{signed(w, 2)}</span>
        {moved && (
          <button className="lnk" style={{ fontSize: 14 }} onClick={() => setW(w0)}>
            Put it back ({signed(w0, 2)})
          </button>
        )}
      </div>

      <div className="flow2" aria-live="polite">
        <span className="fb">
          <span className="fl">{from} passes on</span>
          <span className="mono">{fmt(a1[j0], 2)}</span>
        </span>
        <span className="fo">×</span>
        <span className="fb on">
          <span className="fl">weight</span>
          <span className="mono">{signed(w, 2)}</span>
        </span>
        <span className="fo">=</span>
        <span className={`fb${moved ? ' changed' : ''}`}>
          <span className="fl">its contribution</span>
          <span className="mono">{signed(contrib, 2)}</span>
        </span>
        <span className="fo">→</span>
        <span className={`fb${moved ? ' changed' : ''}`}>
          <span className="fl">{to}&rsquo;s total</span>
          <span className="mono">{signed(z, 2)}</span>
        </span>
        <span className="fo">→</span>
        <span className={`fb${moved ? ' changed' : ''}`}>
          <span className="fl">{to} passes on</span>
          <span className="mono">{silent ? '0 (silent)' : fmt(a2[m0], 2)}</span>
        </span>
        <span className="fo">→</span>
        <span className={`fb${moved ? ' changed' : ''}`}>
          <span className="fl">{LABEL} gets</span>
          <span className="mono">{percent(pct[LABEL])}</span>
        </span>
      </div>

      <div className="inputs-scroll" style={{ marginTop: 12 }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The weight from ${from} to ${to} is ${fmt(w, 2)}. ${to} ${silent ? 'is silent' : `passes on ${fmt(a2[m0], 2)}`}, and the 7 gets ${percent(pct[LABEL])}.`}>
          {Array.from({ length: HIDDEN }, (_, j) =>
            Array.from({ length: HIDDEN }, (_, m) =>
              j === j0 && m === m0 ? null : <line key={`a${j}-${m}`} x1={L1_X + 11} y1={rowY(j)} x2={L2_X - 11} y2={rowY(m)} stroke={FAINT} strokeWidth={0.6} />,
            ),
          )}
          {Array.from({ length: HIDDEN }, (_, m) =>
            m === m0
              ? null
              : Array.from({ length: DIGITS }, (_, k) => <line key={`b${m}-${k}`} x1={L2_X + 11} y1={rowY(m)} x2={OUT_X - 15} y2={outY(k)} stroke={FAINT} strokeWidth={0.6} />),
          )}

          {/* The path: the one weight, then everything after it. */}
          <line x1={L1_X + 11} y1={rowY(j0)} x2={L2_X - 13} y2={rowY(m0)} stroke="var(--ink)" strokeWidth={6.5} />
          <line
            x1={L1_X + 11}
            y1={rowY(j0)}
            x2={L2_X - 13}
            y2={rowY(m0)}
            stroke={w >= 0 ? 'var(--excite)' : 'var(--inhibit)'}
            strokeWidth={3.5}
            strokeDasharray={w < 0 ? '6 3' : undefined}
          />
          {outPush.map((p, k) => (
            <line
              key={`o${k}`}
              x1={L2_X + 13}
              y1={rowY(m0)}
              x2={OUT_X - 17}
              y2={outY(k)}
              stroke={p === 0 ? '#B9BCC1' : p > 0 ? 'var(--excite)' : 'var(--inhibit)'}
              strokeWidth={p === 0 ? 1 : 0.9 + 3 * Math.sqrt(Math.abs(p) / maxOut)}
              strokeDasharray={p <= 0 ? '5 3' : undefined}
            />
          ))}

          {[
            [L1_X, 'hidden layer 1'],
            [L2_X, 'hidden layer 2'],
            [OUT_X, '10 outputs'],
          ].map(([x, t]) => (
            <text key={t} x={x} y={12} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
              {t}
            </text>
          ))}
          {Array.from(a1, (a, j) => (
            <g key={`l1${j}`}>
              {j === j0 && <circle cx={L1_X} cy={rowY(j)} r={13.5} fill="none" stroke="var(--excite)" strokeWidth={3} />}
              <circle cx={L1_X} cy={rowY(j)} r={9} fill={a > 0 ? shade(a / maxA1) : '#fff'} stroke={a > 0 ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
              <text x={L1_X - 18} y={rowY(j) + 4} fontSize={12} textAnchor="end" fontFamily="var(--mono)" fill={j === j0 ? 'var(--excite)' : 'var(--muted)'} fontWeight={j === j0 ? 700 : 400} {...halo}>
                {neuronName(1, j)} = {a > 0 ? fmt(a, 2) : '0'}
              </text>
            </g>
          ))}
          {Array.from(a2, (a, m) => (
            <g key={`l2${m}`}>
              {m === m0 && <circle cx={L2_X} cy={rowY(m)} r={13.5} fill="none" stroke="var(--excite)" strokeWidth={3} />}
              <circle cx={L2_X} cy={rowY(m)} r={9} fill={a > 0 ? shade(a / maxA2) : '#fff'} stroke={a > 0 ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
              <text x={L2_X - 18} y={rowY(m) + 4} fontSize={12} textAnchor="end" fontFamily="var(--mono)" fill={m === m0 ? 'var(--excite)' : 'var(--muted)'} fontWeight={m === m0 ? 700 : 400} {...halo}>
                {neuronName(2, m)} = {a > 0 ? fmt(a, 2) : '0'}
              </text>
            </g>
          ))}
          {Array.from({ length: DIGITS }, (_, k) => {
            const d = pct[k] - pct0[k]
            return (
              <g key={`out${k}`}>
                <circle cx={OUT_X} cy={outY(k)} r={13} fill={shade(pct[k])} stroke="var(--ink)" strokeWidth={1.4} />
                <text x={OUT_X} y={outY(k) + 4.5} fontSize={13} fontWeight={700} textAnchor="middle" fill={pct[k] > 0.55 ? '#fff' : 'var(--ink)'}>
                  {k}
                </text>
                <text x={OUT_X + 22} y={outY(k) + 4.5} fontSize={12} fontFamily="var(--mono)" fill={k === LABEL ? 'var(--ink)' : 'var(--muted)'} fontWeight={k === LABEL ? 700 : 400}>
                  {percent(pct[k])}
                  {Math.abs(d) >= 0.0005 ? ` (${d > 0 ? '+' : '−'}${(Math.abs(d) * 100).toFixed(1)})` : ''}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="ripple-bars">
        <div className="sub" style={{ marginBottom: 6 }}>
          The output bars for the {LABEL} (the light bar is where each started)
        </div>
        <PercentBars pct={pct} answer={LABEL} before={pct0} />
      </div>

      <div className="h2h-text" aria-live="polite">
        <p className="body">
          Drag the slider and follow the highlighted path. The weight multiplies what {from} passes on, so{' '}
          <b>its contribution changes</b>. That changes <b>{to}&rsquo;s total</b>, so {to} passes on a different number.
          Every output is connected to {to}, so <b>every output gets a different input</b>, their totals shift, and{' '}
          <b>the percentages move</b>. One weight, and the change ripples all the way to the guess.
        </p>
        <p className="body">
          {silent ? (
            <>
              Right now {to}&rsquo;s total is below zero, so it&rsquo;s <b>silent</b>: it passes on 0, and the ripple
              stops there. However you turn other weights into a silent node, nothing reaches the outputs through it
              until its total goes back above zero.
            </>
          ) : (
            <>
              Push the weight far enough the other way and {to}&rsquo;s total drops below zero. Then {to} goes{' '}
              <b>silent</b>, passes on 0, and the ripple stops there.
            </>
          )}
        </p>
        <p className="callout">
          This is why updates work. Training nudges thousands of weights at once, each a tiny amount, each in the direction
          whose ripple raises the right answer&rsquo;s percentage.
        </p>
      </div>
    </div>
  )
}

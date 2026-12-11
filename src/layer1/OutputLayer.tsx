// Part 1, step 4: the output layer. Ten neurons multiply and add like every other one; their totals become percentages.
import type { ReactNode } from 'react'
import { shade } from '../components/diagram'
import { DIGITS, HIDDEN, neuronName, type ForwardResult, type Network } from '../engine/network'
import { percent, percentsOf, topTwo } from '../lib/percents'

const W = 720
const H = 420
const L1_X = 100
const L2_X = 360
const OUT_X = 610
const rowY = (j: number) => 28 + 24 * j
const outY = (k: number) => 40 + 38 * k

export function OutputLayer({
  network,
  fwd,
  digit,
  pickOut,
  setPickOut,
  note,
}: {
  network: Network
  fwd: ForwardResult
  /** The digit shown, for the text. */
  digit: number
  /** The output neuron whose connections are colored. */
  pickOut: number
  setPickOut: (k: number) => void
  /** More explanation, placed after the rest. */
  note?: ReactNode
}) {
  const layer = network.layers[2]
  const a1 = fwd.layers[0].a
  const a2 = fwd.layers[1].a
  const pct = percentsOf(fwd)
  const { guess, digits } = topTwo(pct)
  const weight = (m: number) => layer.weights[pickOut * layer.inSize + m]
  const pushes = Array.from(a2, (a, m) => a * weight(m))
  const maxPush = Math.max(...pushes.map(Math.abs), 1e-9)
  const maxA1 = Math.max(...a1, 1e-9)
  const maxA2 = Math.max(...a2, 1e-9)
  const firing2 = Array.from(a2).filter((v) => v > 0).length

  return (
    <div>
      <div className="sub" id="out-q">
        Pick an output node
      </div>
      <div className="chips neuron-chips" role="group" aria-labelledby="out-q">
        {Array.from({ length: DIGITS }, (_, k) => (
          <button key={k} className="chip" aria-pressed={k === pickOut} aria-label={`Output node ${k}`} onClick={() => setPickOut(k)}>
            {k}
          </button>
        ))}
      </div>

      <div className="inputs" style={{ marginTop: 14 }}>
        <div>
        <div className="inputs-scroll">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Hidden layer 2's 16 nodes, ${firing2} firing, all connected to output node ${pickOut}. Its guess is ${guess} at ${percent(pct[guess], digits)}.`}>
            {/* Hidden layer 1 into hidden layer 2: covered in step 3, so all gray. */}
            {Array.from({ length: HIDDEN }, (_, j) =>
              Array.from({ length: HIDDEN }, (_, m) => (
                <line key={`a${j}-${m}`} x1={L1_X + 11} y1={rowY(j)} x2={L2_X - 11} y2={rowY(m)} stroke="#EAEAEE" strokeWidth={0.6} />
              )),
            )}
            {/* Hidden layer 2 into the outputs: faint, except the 16 into the picked output. */}
            {Array.from({ length: HIDDEN }, (_, m) =>
              Array.from({ length: DIGITS }, (_, k) =>
                k === pickOut ? null : <line key={`b${m}-${k}`} x1={L2_X + 11} y1={rowY(m)} x2={OUT_X - 15} y2={outY(k)} stroke="#EAEAEE" strokeWidth={0.6} />,
              ),
            )}
            {pushes.map((p, m) => (
              <line
                key={`p${m}`}
                x1={L2_X + 11}
                y1={rowY(m)}
                x2={OUT_X - 17}
                y2={outY(pickOut)}
                stroke={a2[m] === 0 ? '#B9BCC1' : p > 0 ? 'var(--excite)' : 'var(--inhibit)'}
                strokeWidth={a2[m] === 0 ? 1 : 0.9 + 3.2 * Math.sqrt(Math.abs(p) / maxPush)}
                strokeDasharray={a2[m] === 0 || p < 0 ? '5 3' : undefined}
              />
            ))}

            <text x={L1_X} y={12} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
              hidden layer 1
            </text>
            {Array.from(a1, (a, j) => (
              <g key={`l1${j}`}>
                <circle cx={L1_X} cy={rowY(j)} r={9} fill={a > 0 ? shade(a / maxA1) : '#fff'} stroke={a > 0 ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
                <text x={L1_X - 16} y={rowY(j) + 4} fontSize={12} textAnchor="end" fill="var(--muted)">
                  {neuronName(1, j)}
                </text>
              </g>
            ))}

            <text x={L2_X} y={12} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
              hidden layer 2
            </text>
            {Array.from(a2, (a, m) => (
              <g key={`l2${m}`}>
                <circle cx={L2_X} cy={rowY(m)} r={9} fill={a > 0 ? shade(a / maxA2) : '#fff'} stroke={a > 0 ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
                <text
                  x={L2_X - 16}
                  y={rowY(m) + 4}
                  fontSize={12}
                  textAnchor="end"
                  fontFamily="var(--mono)"
                  fill={a > 0 ? 'var(--ink-3)' : 'var(--muted)'}
                  stroke="#fff"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {neuronName(2, m)}
                </text>
              </g>
            ))}

            <text x={OUT_X} y={12} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
              10 outputs
            </text>
            {Array.from({ length: DIGITS }, (_, k) => {
              const on = k === pickOut
              return (
                <g
                  key={`o${k}`}
                  className="pick-l2"
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={`Output node ${k}: ${percent(pct[k], digits)}`}
                  onClick={() => setPickOut(k)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setPickOut(k)
                    }
                  }}
                >
                  <circle cx={OUT_X} cy={outY(k)} r={16} fill="transparent" />
                  {on && <circle cx={OUT_X} cy={outY(k)} r={17.5} fill="none" stroke="var(--excite)" strokeWidth={3} />}
                  <circle cx={OUT_X} cy={outY(k)} r={13} fill={shade(pct[k])} stroke="var(--ink)" strokeWidth={1.4} />
                  <text
                    x={OUT_X}
                    y={outY(k) + 4.5}
                    fontSize={13}
                    fontWeight={700}
                    textAnchor="middle"
                    fill={pct[k] > 0.55 ? '#fff' : 'var(--ink)'}
                    pointerEvents="none"
                  >
                    {k}
                  </text>
                  <text
                    x={OUT_X + 24}
                    y={outY(k) + 4.5}
                    fontSize={12}
                    fontFamily="var(--mono)"
                    fontWeight={k === guess || on ? 700 : 400}
                    fill={on ? 'var(--excite)' : k === guess ? 'var(--ink)' : 'var(--muted)'}
                  >
                    {percent(pct[k], digits)}
                    {k === guess ? ' guess' : ''}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
        </div>

        <div className="inputs-text">
          <p className="body">
            The last layer of nodes is what we call the <b>output layer</b>. It has one node for every output we want as a
            possible answer. In this example we have 10 nodes for guessing numbers 0 through 9.
          </p>
          <p className="body">
            Their connections are multiplied and added like every other layer, but at the end they&rsquo;re converted to{' '}
            <b>percentages that add up to 100%</b>, like the network sharing out its confidence among the ten digits. The
            highest percentage is its <b>guess</b>: for this {digit}, that&rsquo;s {guess} at{' '}
            <span className="mono">{percent(pct[guess], digits)}</span>
            {guess === digit ? '.' : ', which is wrong.'}
          </p>
          {note}
        </div>
      </div>
    </div>
  )
}

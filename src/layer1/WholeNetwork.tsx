// Part 1, step 5: steps 2, 3 and 4 side by side. The whole network, input to output, in the same style as those steps.
import { FAINT, ink, inputColumn, shade } from '../components/diagram'
import { Tag } from '../components/Tag'
import { DIGITS, HIDDEN, neuronName, type ForwardResult, type Network } from '../engine/network'
import { fmt, thousands } from '../lib/format'
import { percent, percentsOf, topTwo } from '../lib/percents'

const W = 920
const H = 420
const IN_X = 96
const L1_X = 330
const L2_X = 570
const OUT_X = 800
const rowY = (j: number) => 28 + 24 * j
const outY = (k: number) => 40 + 38 * k
/** The plain diagram's connections: all one gray, a little darker than FAINT so the structure reads. */
const PLAIN_LINE = '#CDCDD3'

/**
 * One fan of 16 connections, colored like steps 2 to 4: blue pushes up, orange dashed pushes down, gray carries 0.
 * Either many sources into one target (`to` a point) or one source spreading to many (`from` a point, step 2's pixel).
 * Line widths run from `width[0]` up to `width[0] + width[1]` for the biggest push.
 */
function Fan({
  from,
  to,
  pushes,
  width,
}: {
  from: (i: number) => [number, number]
  to: (i: number) => [number, number]
  pushes: number[]
  width: [number, number]
}) {
  const max = Math.max(...pushes.map(Math.abs), 1e-9)
  return (
    <>
      {pushes.map((p, i) => {
        const [x1, y1] = from(i)
        const [x2, y2] = to(i)
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={p === 0 ? '#B9BCC1' : p > 0 ? 'var(--excite)' : 'var(--inhibit)'}
            strokeWidth={p === 0 ? 1 : width[0] + width[1] * Math.sqrt(Math.abs(p) / max)}
            strokeDasharray={p <= 0 ? '5 3' : undefined}
          />
        )
      })}
    </>
  )
}

export function WholeNetwork({
  image,
  network,
  fwd,
  pick,
  l2,
  pickOut,
  digit,
  reveal = 4,
  plain = false,
}: {
  image: Float32Array
  network: Network
  fwd: ForwardResult
  /** Step 1 and 2's pixel. */
  pick: number
  /** Step 3's neuron in hidden layer 2. */
  l2: number
  /** Step 4's output neuron. */
  pickOut: number
  digit: number
  /**
   * How many columns have their numbers filled in, left to right: 0 shows the empty network, 1 the inputs,
   * 2 to 4 each layer after. Part 2 steps this from 0 to 4 to animate a forward pass.
   */
  reveal?: number
  /** Only the layer names: no numbers, node names or highlighted picks (the start page). */
  plain?: boolean
}) {
  const [first, second, third] = network.layers
  const a1 = fwd.layers[0].a
  const a2 = fwd.layers[1].a
  const pct = percentsOf(fwd)
  const { guess, digits } = topTwo(pct)
  const maxA1 = Math.max(...a1, 1e-9)
  const maxA2 = Math.max(...a2, 1e-9)

  const { rows, y: inY } = inputColumn(pick, H)
  const pickRow = rows.findIndex((r) => r.kind === 'input' && r.k === pick)
  // Plain: every connection the same gray, nothing highlighted, every node white.
  const line = plain ? PLAIN_LINE : FAINT
  const lineW = plain ? 0.8 : 0.6

  // The three fans from steps 2, 3 and 4.
  const fromPixel = Array.from({ length: HIDDEN }, (_, j) => image[pick] * first.weights[j * first.inSize + pick])
  const intoL2 = Array.from(a1, (a, j) => a * second.weights[l2 * second.inSize + j])
  const intoOut = Array.from(a2, (a, m) => a * third.weights[pickOut * third.inSize + m])

  return (
    <div className="inputs-scroll whole-scroll">
      <svg
        viewBox={plain ? `40 -28 ${870 - 40} ${H + 28}` : `0 0 ${W} ${H}`}
        role="img"
        aria-label={
          plain
            ? 'A neural network: 784 inputs, two hidden layers of 16 nodes, and 10 outputs, with every node connected to every node in the next layer.'
            : `The whole network reading the ${digit}: 784 inputs, hidden layer 1, hidden layer 2 and 10 outputs. Its guess is ${guess} at ${percent(pct[guess], digits)}.`
        }
      >
        {/* Every connection, faint. */}
        {rows.map((r, i) =>
          r.kind === 'input' && (r.k !== pick || plain)
            ? Array.from({ length: HIDDEN }, (_, j) => <line key={`i${r.k}-${j}`} x1={IN_X + 11} y1={inY(i)} x2={L1_X - 11} y2={rowY(j)} stroke={line} strokeWidth={lineW} />)
            : null,
        )}
        {Array.from({ length: HIDDEN }, (_, j) =>
          Array.from({ length: HIDDEN }, (_, m) =>
            m === l2 && !plain ? null : <line key={`h${j}-${m}`} x1={L1_X + 11} y1={rowY(j)} x2={L2_X - 11} y2={rowY(m)} stroke={line} strokeWidth={lineW} />,
          ),
        )}
        {Array.from({ length: HIDDEN }, (_, m) =>
          Array.from({ length: DIGITS }, (_, k) =>
            k === pickOut && !plain ? null : <line key={`o${m}-${k}`} x1={L2_X + 11} y1={rowY(m)} x2={OUT_X - 15} y2={outY(k)} stroke={line} strokeWidth={lineW} />,
          ),
        )}

        {/* The fans you looked at: your pixel's 16 (step 2), the 16 into your layer-2 neuron (step 3), the 16 into your output (step 4). */}
        {reveal >= 2 && !plain && <Fan from={() => [IN_X + 11, inY(pickRow)]} to={(j) => [L1_X - 11, rowY(j)]} pushes={fromPixel} width={[0.8, 2.6]} />}
        {reveal >= 3 && !plain && <Fan from={(j) => [L1_X + 11, rowY(j)]} to={() => [L2_X - 13, rowY(l2)]} pushes={intoL2} width={[0.9, 3]} />}
        {reveal >= 4 && !plain && <Fan from={(m) => [L2_X + 11, rowY(m)]} to={() => [OUT_X - 17, outY(pickOut)]} pushes={intoOut} width={[0.9, 3]} />}

        {[
          [IN_X, '784 inputs'],
          [L1_X, 'hidden layer 1'],
          [L2_X, 'hidden layer 2'],
          [OUT_X, '10 outputs'],
        ].map(([x, t], col) => (
          <text
            key={t}
            x={x}
            y={plain ? -2 : 12}
            fontSize={plain ? 21 : 12.5}
            fontWeight={reveal === col + 1 && reveal < 4 ? 700 : 500}
            fill={reveal === col + 1 && reveal < 4 ? 'var(--excite)' : 'var(--muted)'}
            textAnchor="middle"
          >
            {t}
          </text>
        ))}

        {rows.map((r, i) =>
          r.kind === 'gap' ? (
            <text
              key={`g${i}`}
              x={plain ? IN_X : IN_X - 18}
              y={inY(i) + (plain ? 6 : 4)}
              fontSize={plain ? 18 : 12}
              fill="var(--muted)"
              textAnchor={plain ? 'middle' : 'end'}
            >
              {plain ? '⋮' : `⋮ ${thousands(r.skipped)} more`}
            </text>
          ) : (
            <g key={`in${r.k}`}>
              <circle
                cx={IN_X}
                cy={inY(i)}
                r={r.k === pick && !plain ? 11 : 9}
                fill={reveal >= 1 && !plain ? ink(image[r.k]) : '#fff'}
                stroke={r.k === pick && !plain ? 'var(--excite)' : '#8E949C'}
                strokeWidth={r.k === pick && !plain ? 2.5 : 1.2}
              />
              {!plain && (
              <Tag
                x={IN_X - 18}
                y={inY(i)}
                text={reveal >= 1 ? `#${thousands(r.k + 1)} = ${fmt(image[r.k], 2)}` : `#${thousands(r.k + 1)}`}
                fill={r.k === pick ? 'var(--excite)' : 'var(--ink-3)'}
                bold={r.k === pick}
              />
              )}
            </g>
          ),
        )}

        {Array.from(a1, (a, j) => {
          const on = reveal >= 2
          return (
            <g key={`l1${j}`}>
              <circle cx={L1_X} cy={rowY(j)} r={9} fill={on && a > 0 && !plain ? shade(a / maxA1) : '#fff'} stroke={on && a > 0 && !plain ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
              {!plain && <Tag x={L1_X - 16} y={rowY(j)} text={on ? `${neuronName(1, j)} = ${a > 0 ? fmt(a, 2) : '0'}` : neuronName(1, j)} fill={on && a > 0 ? 'var(--ink-3)' : 'var(--muted)'} />}
            </g>
          )
        })}

        {Array.from(a2, (a, m) => {
          const on = reveal >= 3
          return (
            <g key={`l2${m}`}>
              {m === l2 && !plain && <circle cx={L2_X} cy={rowY(m)} r={13.5} fill="none" stroke="var(--excite)" strokeWidth={3} />}
              <circle cx={L2_X} cy={rowY(m)} r={9} fill={on && a > 0 && !plain ? shade(a / maxA2) : '#fff'} stroke={on && a > 0 && !plain ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
              {!plain && (
              <Tag
                x={L2_X - 18}
                y={rowY(m)}
                text={on ? `${neuronName(2, m)} = ${a > 0 ? fmt(a, 2) : '0'}` : neuronName(2, m)}
                fill={m === l2 ? 'var(--excite)' : on && a > 0 ? 'var(--ink-3)' : 'var(--muted)'}
                bold={m === l2}
              />
              )}
            </g>
          )
        })}

        {Array.from({ length: DIGITS }, (_, k) => (
          <g key={`out${k}`}>
            {k === pickOut && !plain && <circle cx={OUT_X} cy={outY(k)} r={17.5} fill="none" stroke="var(--excite)" strokeWidth={3} />}
            <circle cx={OUT_X} cy={outY(k)} r={13} fill={reveal >= 4 && !plain ? shade(pct[k]) : '#fff'} stroke={plain ? '#8E949C' : 'var(--ink)'} strokeWidth={1.4} />
            <text x={OUT_X} y={outY(k) + 4.5} fontSize={13} fontWeight={700} textAnchor="middle" fill={reveal >= 4 && !plain && pct[k] > 0.55 ? '#fff' : 'var(--ink)'}>
              {k}
            </text>
            {reveal >= 4 && !plain && (
            <text
              x={OUT_X + 24}
              y={outY(k) + 4.5}
              fontSize={12}
              fontFamily="var(--mono)"
              fontWeight={k === guess || k === pickOut ? 700 : 400}
              fill={k === pickOut ? 'var(--excite)' : k === guess ? 'var(--ink)' : 'var(--muted)'}
            >
              {percent(pct[k], digits)}
              {k === guess ? ' guess' : ''}
            </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

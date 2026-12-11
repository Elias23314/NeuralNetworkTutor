// Part 4, step 5: the whole network, with blame passed back one layer at a time. Each neuron shows the message it
// hears (blue "be higher", orange "be lower", hollow "silent: passes nothing back"); each connection whose blame is
// known is colored by which way its knob should turn.
import { FAINT } from '../components/diagram'
import { Tag } from '../components/Tag'
import { DIGITS, HIDDEN, IMAGE_SIDE, PIXELS, neuronName, type Network } from '../engine/network'
import { fmt } from '../lib/format'
import { STAGE_NAMES, type Stage } from './blame'
import { type BackwardPass } from '../lib/error'

const W = 920
const H = 440
const PIX = { x: 16, y: 120, size: 196 }
const L1_X = 330
const L2_X = 560
const OUT_X = 790
const rowY = (j: number) => 40 + 24 * j
const outY = (k: number) => 52 + 37 * k
/** Blue for "be higher", orange for "be lower", stronger the louder the message. */
function messageFill(m: number, max: number) {
  const t = Math.min(1, Math.sqrt(Math.abs(m) / max))
  const [r, g, b] = m > 0 ? [0x25, 0x63, 0xeb] : [0xc2, 0x41, 0x0c]
  const mix = (c: number) => Math.round(255 + (c - 255) * (0.15 + 0.85 * t))
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`
}

function Neuron({ x, y, r, m, max, fires, lit }: { x: number; y: number; r: number; m: number; max: number; fires: boolean; lit: boolean }) {
  if (!lit) return <circle cx={x} cy={y} r={r} fill="#fff" stroke="#B9BCC1" strokeWidth={1.2} />
  if (!fires) return <circle cx={x} cy={y} r={r} fill="#fff" stroke="var(--faint)" strokeWidth={1.4} strokeDasharray="3 2" />
  return <circle cx={x} cy={y} r={r} fill={messageFill(m, max)} stroke={m > 0 ? 'var(--excite)' : 'var(--inhibit)'} strokeWidth={1.4} />
}

const arrow = (m: number) => (m > 0 ? '▲' : '▼')

/** One fan of connections between two neuron columns, colored by tilt: blue "turn up", orange dashed "turn down". */
function Fan({
  net,
  bp,
  layer,
  from,
  to,
}: {
  net: Network
  bp: BackwardPass
  layer: 1 | 2
  from: (i: number) => [number, number]
  to: (j: number) => [number, number]
}) {
  const t = bp.tilts.layers[layer]
  const { inSize, outSize } = net.layers[layer]
  let max = 1e-12
  for (const v of t.weights) max = Math.max(max, Math.abs(v))
  const lines = []
  for (let j = 0; j < outSize; j++) {
    for (let i = 0; i < inSize; i++) {
      const v = t.weights[j * inSize + i]
      if (v === 0) continue
      const s = Math.sqrt(Math.abs(v) / max)
      if (s < 0.12) continue
      const [x1, y1] = from(i)
      const [x2, y2] = to(j)
      lines.push(
        <line
          key={`${i}-${j}`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={v < 0 ? 'var(--excite)' : 'var(--inhibit)'}
          strokeOpacity={0.25 + 0.75 * s}
          strokeWidth={0.6 + 2.6 * s}
          strokeDasharray={v > 0 ? '5 3' : undefined}
        />,
      )
    }
  }
  return <>{lines}</>
}

export function BackwardDiagram({ net, bp, image, stage, blame }: { net: Network; bp: BackwardPass; image: ArrayLike<number>; stage: Stage; blame: Float64Array }) {
  const [m1, m2, mOut] = bp.messages
  const a1 = bp.fwd.layers[0].a
  const a2 = bp.fwd.layers[1].a
  const maxOf = (v: ArrayLike<number>) => Math.max(...Array.from(v, Math.abs), 1e-12)
  const maxBlame = maxOf(blame)
  const cell = PIX.size / IMAGE_SIDE
  return (
    <div className="inputs-scroll whole-scroll">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`The blame has reached ${STAGE_NAMES[stage]}. Blue nodes hear “be higher”, orange ones “be lower”, and hollow ones were silent and pass nothing back.`}
      >
        {/* Every connection between neurons, faint. */}
        {Array.from({ length: HIDDEN }, (_, j) =>
          Array.from({ length: HIDDEN }, (_, m) => <line key={`h${j}-${m}`} x1={L1_X + 11} y1={rowY(j)} x2={L2_X - 11} y2={rowY(m)} stroke={FAINT} strokeWidth={0.6} />),
        )}
        {Array.from({ length: HIDDEN }, (_, m) =>
          Array.from({ length: DIGITS }, (_, k) => <line key={`o${m}-${k}`} x1={L2_X + 11} y1={rowY(m)} x2={OUT_X - 15} y2={outY(k)} stroke={FAINT} strokeWidth={0.6} />),
        )}
        {/* The pixels' 12,544 connections, as one faint band. */}
        <path d={`M${PIX.x + PIX.size + 6} ${PIX.y} L${L1_X - 14} ${rowY(0) - 8} L${L1_X - 14} ${rowY(15) + 8} L${PIX.x + PIX.size + 6} ${PIX.y + PIX.size}Z`} fill={stage >= 3 ? '#e8eefc' : '#F2F2F5'} />

        {/* The blame on each fan, once it's known. */}
        {stage >= 1 && <Fan net={net} bp={bp} layer={2} from={(m) => [L2_X + 11, rowY(m)]} to={(k) => [OUT_X - 15, outY(k)]} />}
        {stage >= 2 && <Fan net={net} bp={bp} layer={1} from={(j) => [L1_X + 11, rowY(j)]} to={(m) => [L2_X - 11, rowY(m)]} />}

        {[
          [PIX.x + PIX.size / 2, stage >= 3 ? 'blame on each pixel' : 'the 7'],
          [L1_X, 'hidden layer 1'],
          [L2_X, 'hidden layer 2'],
          [OUT_X, '10 outputs'],
        ].map(([x, t], col) => {
          const on = col === 3 - stage
          return (
            <text key={col} x={x} y={14} fontSize={12.5} fontWeight={on ? 700 : 500} fill={on ? 'var(--excite)' : 'var(--muted)'} textAnchor="middle">
              {t}
            </text>
          )
        })}

        {/* The image, then the blame on each pixel's connections. */}
        <g>
          {Array.from({ length: PIXELS }, (_, i) => {
            const r = Math.floor(i / IMAGE_SIDE)
            const c = i % IMAGE_SIDE
            let fill: string
            if (stage >= 3) {
              const t = Math.sqrt(blame[i] / maxBlame)
              fill = blame[i] === 0 ? (image[i] > 0 ? '#e5e5e5' : '#fff') : `rgba(37,99,235,${(0.12 + 0.88 * t).toFixed(3)})`
            } else {
              const s = 255 - Math.round(image[i] * 255)
              fill = `rgb(${s},${s},${s})`
            }
            return <rect key={i} x={PIX.x + c * cell} y={PIX.y + r * cell} width={cell + 0.3} height={cell + 0.3} fill={fill} />
          })}
          <rect x={PIX.x} y={PIX.y} width={PIX.size} height={PIX.size} fill="none" stroke="#8E949C" strokeWidth={1} />
          {stage >= 3 && (
            <text x={PIX.x + PIX.size / 2} y={PIX.y + PIX.size + 20} fontSize={12} fill="var(--muted)" textAnchor="middle">
              white: blank, no blame
            </text>
          )}
        </g>

        {Array.from(a1, (a, j) => (
          <g key={`l1${j}`}>
            <Neuron x={L1_X} y={rowY(j)} r={9} m={m1[j]} max={maxOf(m1)} fires={a > 0} lit={stage >= 2} />
            <Tag x={L1_X - 16} y={rowY(j)} text={stage >= 2 ? (a > 0 ? `${neuronName(1, j)} ${arrow(m1[j])}` : `${neuronName(1, j)} silent`) : neuronName(1, j)} fill={stage >= 2 && a > 0 ? 'var(--ink-3)' : 'var(--muted)'} />
          </g>
        ))}

        {Array.from(a2, (a, m) => (
          <g key={`l2${m}`}>
            <Neuron x={L2_X} y={rowY(m)} r={9} m={m2[m]} max={maxOf(m2)} fires={a > 0} lit={stage >= 1} />
            <Tag x={L2_X - 16} y={rowY(m)} text={stage >= 1 ? (a > 0 ? `${neuronName(2, m)} ${arrow(m2[m])}` : `${neuronName(2, m)} silent`) : neuronName(2, m)} fill={stage >= 1 && a > 0 ? 'var(--ink-3)' : 'var(--muted)'} />
          </g>
        ))}

        {Array.from({ length: DIGITS }, (_, k) => (
          <g key={`out${k}`}>
            <Neuron x={OUT_X} y={outY(k)} r={13} m={mOut[k]} max={maxOf(mOut)} fires lit />
            <text x={OUT_X} y={outY(k) + 4.5} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--ink)">
              {k}
            </text>
            <Tag
              x={OUT_X + 22}
              y={outY(k)}
              start
              text={Math.abs(mOut[k]) < 0.0005 ? '  0.000' : `${arrow(mOut[k])} ${fmt(Math.abs(mOut[k]), 3)}`}
              fill={Math.abs(mOut[k]) < 0.0005 ? 'var(--faint)' : mOut[k] > 0 ? 'var(--excite)' : 'var(--inhibit)'}
            />
          </g>
        ))}
      </svg>
    </div>
  )
}

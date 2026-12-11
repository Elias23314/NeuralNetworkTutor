// Part 1, step 3: what happens inside the hidden layers, as a picture. Each node's shade shows its activation and each
// connection's color shows its weight; no numbers, since this part stays out of the math.
import { inputColumn, shade } from '../components/diagram'
import { InputColumn } from '../components/InputColumn'
import { HIDDEN, neuronName, type ForwardResult, type Network } from '../engine/network'

const W = 720
const H = 420
const IN_X = 104
const L1_X = 372
const L2_X = 632
const rowY = (j: number) => 28 + 24 * j

export function HiddenLayers({
  image,
  network,
  fwd,
  pick,
  l2,
  setL2,
}: {
  image: Float32Array
  network: Network
  fwd: ForwardResult
  /** The pixel picked in steps 1 and 2, highlighted in the input column. */
  pick: number
  l2: number
  setL2: (m: number) => void
}) {
  const layer = network.layers[1]
  const a1 = fwd.layers[0].a
  const a2 = fwd.layers[1].a
  const weight = (j: number) => layer.weights[l2 * layer.inSize + j]
  const pushes = Array.from(a1, (a, j) => a * weight(j))
  const maxPush = Math.max(...pushes.map(Math.abs), 1e-9)
  const maxA1 = Math.max(...a1, 1e-9)
  const maxA2 = Math.max(...a2, 1e-9)
  const firing = Array.from(a1).filter((v) => v > 0).length
  const name = neuronName(2, l2)
  // The input column, spaced as in step 2.
  const column = inputColumn(pick, H)
  const { rows, y: inY } = column

  return (
    <div>
      <div className="sub" id="l2-q">
        Pick a node in hidden layer 2
      </div>
      <div className="chips neuron-chips" role="group" aria-labelledby="l2-q">
        {Array.from({ length: layer.outSize }, (_, m) => (
          <button key={m} className="chip" aria-pressed={m === l2} aria-label={`Node ${neuronName(2, m)}`} onClick={() => setL2(m)}>
            {neuronName(2, m)}
          </button>
        ))}
      </div>

      <div className="inputs" style={{ marginTop: 14 }}>
        <div>
          <div className="inputs-scroll">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`The 784 inputs feed hidden layer 1's 16 nodes, ${firing} of them active, which all connect to node ${name} in hidden layer 2.`}
            >
              {/* Step 2's inputs. Their connections into hidden layer 1 are all gray here: step 2 covered them. */}
              {rows.map((r, i) =>
                r.kind === 'input'
                  ? Array.from({ length: HIDDEN }, (_, j) => (
                      <line key={`in${r.k}-${j}`} x1={IN_X + 11} y1={inY(i)} x2={L1_X - 11} y2={rowY(j)} stroke="#EAEAEE" strokeWidth={0.6} />
                    ))
                  : null,
              )}
              <text x={IN_X} y={12} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
                784 inputs
              </text>
              <InputColumn x={IN_X} column={column} image={image} pick={pick} values={false} />

              {/* All 256 connections between the layers, faint; the 16 into the picked node, colored. */}
              {Array.from({ length: HIDDEN }, (_, j) =>
                Array.from({ length: HIDDEN }, (_, m) =>
                  m === l2 ? null : <line key={`f${j}-${m}`} x1={L1_X + 11} y1={rowY(j)} x2={L2_X - 11} y2={rowY(m)} stroke="#EAEAEE" strokeWidth={0.6} />,
                ),
              )}
              {pushes.map((p, j) => (
                <line
                  key={`p${j}`}
                  x1={L1_X + 11}
                  y1={rowY(j)}
                  x2={L2_X - 13}
                  y2={rowY(l2)}
                  stroke={a1[j] === 0 ? '#B9BCC1' : p > 0 ? 'var(--excite)' : 'var(--inhibit)'}
                  strokeWidth={a1[j] === 0 ? 1 : 0.9 + 3.2 * Math.sqrt(Math.abs(p) / maxPush)}
                  strokeDasharray={a1[j] === 0 || p < 0 ? '5 3' : undefined}
                />
              ))}

              <text x={L1_X} y={12} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
                hidden layer 1
              </text>
              {Array.from(a1, (a, j) => (
                <g key={`l1${j}`}>
                  <circle cx={L1_X} cy={rowY(j)} r={9} fill={a > 0 ? shade(a / maxA1) : '#fff'} stroke={a > 0 ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
                  <text
                    x={L1_X - 16}
                    y={rowY(j) + 4}
                    fontSize={12}
                    textAnchor="end"
                    fontFamily="var(--mono)"
                    fill={a > 0 ? 'var(--ink-3)' : 'var(--muted)'}
                    stroke="#fff"
                    strokeWidth={4}
                    paintOrder="stroke"
                  >
                    {neuronName(1, j)}
                  </text>
                </g>
              ))}

              <text x={L2_X} y={12} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
                hidden layer 2
              </text>
              {Array.from(a2, (a, m) => {
                const on = m === l2
                return (
                  <g
                    key={`l2${m}`}
                    className="pick-l2"
                    role="button"
                    tabIndex={0}
                    aria-pressed={on}
                    aria-label={`Node ${neuronName(2, m)} in hidden layer 2`}
                    onClick={() => setL2(m)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setL2(m)
                      }
                    }}
                  >
                    <circle cx={L2_X} cy={rowY(m)} r={12} fill="transparent" />
                    {on && <circle cx={L2_X} cy={rowY(m)} r={13.5} fill="none" stroke="var(--excite)" strokeWidth={3} />}
                    <circle cx={L2_X} cy={rowY(m)} r={9} fill={a > 0 ? shade(a / maxA2) : '#fff'} stroke={a > 0 ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
                    <text x={L2_X + 20} y={rowY(m) + 4} fontSize={12} fontWeight={on ? 700 : 400} fill={on ? 'var(--excite)' : 'var(--muted)'}>
                      {neuronName(2, m)}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>

        <div className="inputs-text">
          <p className="body">
            Each node in the hidden layer looked at all its connections (inputs × weights), added up each of the 784
            connections, and then set any negative total to 0. This number becomes what we call its <b>activation</b>. You can think of this as the same as the number we
            see in the input node.
          </p>
          <p className="body">
            This output then goes to the next layer and repeats the process. It connects to all the nodes in the next layer
            (in this example the second hidden layer) with weights, just like the inputs connected to the first hidden
            layer. The positive weights (blue) make the node&rsquo;s activation bigger and negative weights (orange) make the
            activation smaller. Then the node adds up all the connections, sets a negative total to 0, and gets its activation.
          </p>
          <p className="body">
            If the node has a positive number, it continues this process till the output. If the node is 0, it
            doesn&rsquo;t affect the output, because when multiplied by the weight we get a 0, which doesn&rsquo;t affect
            the next activation.
          </p>
        </div>
      </div>
    </div>
  )
}

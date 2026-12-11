// Part 1, step 2: each of the 784 inputs reaches every first-layer neuron along a weighted connection.
import { ink, inputColumn, shade } from '../components/diagram'
import { InputColumn } from '../components/InputColumn'
import { IMAGE_SIDE, PIXELS, neuronName, type ForwardResult, type Network } from '../engine/network'
import { fmt, thousands } from '../lib/format'

const W = 720
const H = 420
const IMG = { x: 16, y: 140, size: 140 }
const IN_X = 360
const HID_X = 620
const hidY = (j: number) => 28 + 24 * j

export function InputLayer({
  image,
  network,
  fwd,
  pick,
}: {
  image: Float32Array
  network: Network
  fwd: ForwardResult
  pick: number
}) {
  const layer = network.layers[0]
  const a1 = fwd.layers[0].a
  const column = inputColumn(pick, H)
  const { rows } = column
  const inputY = new Map<number, number>()
  rows.forEach((r, i) => r.kind === 'input' && inputY.set(r.k, column.y(i)))

  const v = image[pick]
  const pushes = Array.from({ length: layer.outSize }, (_, j) => v * layer.weights[j * layer.inSize + pick])
  const maxPush = Math.max(...pushes.map(Math.abs), 1e-9)
  const maxA = Math.max(...a1, 1e-9)
  const row = Math.floor(pick / IMAGE_SIDE)
  const col = pick % IMAGE_SIDE
  const cell = IMG.size / IMAGE_SIDE

  return (
    <div className="inputs">
      <div className="inputs-scroll">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Input ${pick + 1} of 784, value ${fmt(v, 2)}, connected to all 16 nodes in the first layer.`}
        >
          <defs>
            <marker id="in-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L8 4L0 8z" fill="var(--excite)" />
            </marker>
          </defs>

          {/* The picture, with the picked pixel's row marked: it is read row by row. */}
          {Array.from(image, (x, k) =>
            x > 0 ? (
              <rect key={k} x={IMG.x + (k % IMAGE_SIDE) * cell} y={IMG.y + Math.floor(k / IMAGE_SIDE) * cell} width={cell} height={cell} fill={ink(x)} />
            ) : null,
          )}
          <rect x={IMG.x} y={IMG.y} width={IMG.size} height={IMG.size} fill="none" stroke="#8E949C" />
          <rect x={IMG.x} y={IMG.y + row * cell} width={IMG.size} height={cell} fill="var(--excite)" fillOpacity={0.12} />
          <rect x={IMG.x + col * cell - 1} y={IMG.y + row * cell - 1} width={cell + 2} height={cell + 2} fill="none" stroke="var(--excite)" strokeWidth={2} />
          <text x={IMG.x + IMG.size / 2} y={IMG.y - 12} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
            the picture
          </text>
          <text x={IMG.x + IMG.size / 2} y={IMG.y + IMG.size + 20} fontSize={12} fill="var(--muted)" textAnchor="middle">
            read row by row
          </text>
          <path
            d={`M ${IMG.x + (col + 1) * cell + 2} ${IMG.y + (row + 0.5) * cell} C ${IN_X - 170} ${IMG.y + (row + 0.5) * cell}, ${IN_X - 170} ${inputY.get(pick)}, ${IN_X - 124} ${inputY.get(pick)}`}
            fill="none"
            stroke="var(--excite)"
            strokeWidth={1.6}
            markerEnd="url(#in-head)"
          />

          {/* Every drawn input connects to every neuron; the picked input's 16 connections are colored. */}
          {rows.map((r) =>
            r.kind === 'input' && r.k !== pick
              ? Array.from({ length: layer.outSize }, (_, j) => (
                  <line key={`${r.k}-${j}`} x1={IN_X + 11} y1={inputY.get(r.k)} x2={HID_X - 10} y2={hidY(j)} stroke="#E4E3DE" strokeWidth={0.7} />
                ))
              : null,
          )}
          {pushes.map((p, j) => (
            <line
              key={`p${j}`}
              x1={IN_X + 11}
              y1={inputY.get(pick)}
              x2={HID_X - 10}
              y2={hidY(j)}
              stroke={v === 0 ? '#B9BCC1' : p > 0 ? 'var(--excite)' : 'var(--inhibit)'}
              strokeWidth={v === 0 ? 1 : 0.8 + 3 * Math.sqrt(Math.abs(p) / maxPush)}
              strokeDasharray={v === 0 || p < 0 ? '5 3' : undefined}
            />
          ))}

          {/* The input column. */}
          <text x={IN_X} y={14} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
            784 inputs
          </text>
          <InputColumn x={IN_X} column={column} image={image} pick={pick} values />

          {/* The first layer of neurons. What a neuron does with its inputs is step 3. */}
          <text x={HID_X} y={14} fontSize={12.5} fontWeight={500} fill="var(--muted)" textAnchor="middle">
            16 nodes
          </text>
          {Array.from(a1, (a, j) => (
            <g key={`n${j}`}>
              <circle cx={HID_X} cy={hidY(j)} r={9} fill={a > 0 ? shade(a / maxA) : '#fff'} stroke={a > 0 ? 'var(--ink)' : '#8E949C'} strokeWidth={1.4} />
              <text x={HID_X + 16} y={hidY(j) + 4} fontSize={12} fill="var(--muted)">
                {neuronName(1, j)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="inputs-text">
        <p className="body">
          Every input is what we call a <b>node</b>. This network consists of multiple layers of nodes connected to each
          other. Every single node in the input layer connects to all the nodes in the next layer, what we call a{' '}
          <b>hidden layer</b>.
        </p>
        <p className="body">
          The string connecting them is called a <b>weight</b>. Weights can be both positive and negative (blue or
          orange). You can think of the weights as a multiplier which changes the strength of the connection between the
          two nodes. If a weight is higher, then the next node will receive a stronger input, and vice versa.
        </p>
        <p className="body">
          {v === 0 ? (
            <>
              Your pixel (input #{thousands(pick + 1)}) is blank paper, so it sends <span className="mono">0</span> along
              its 16 connections. Whatever their weights, it adds nothing.
            </>
          ) : (
            <>
              Your pixel (input #{thousands(pick + 1)}) sends its <span className="mono">{fmt(v, 2)}</span> along its 16
              connections. Thicker lines are bigger weights, so they push harder.
            </>
          )}
        </p>
        <p className="body">
          For scale, if we have {thousands(PIXELS)} inputs and all of them are connected to our next layer which has 16
          nodes, this means we have {thousands(PIXELS * 16)} weights going between these two layers.
        </p>
      </div>
    </div>
  )
}

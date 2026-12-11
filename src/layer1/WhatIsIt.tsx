// Layer 1: what a neural network is, and how a handwritten digit becomes the numbers it reads.
import { useMemo, useState, type KeyboardEvent } from 'react'
import { ink } from '../components/diagram'
import { Step } from '../components/LayerParts'
import { centralInk } from '../engine/drawing'
import { IMAGE_SIDE, PIXELS, argmax, forward, neuronName, type Network } from '../engine/network'
import { fmt, thousands } from '../lib/format'
import { HiddenLayers } from './HiddenLayers'
import { InputLayer } from './InputLayer'
import { OutputLayer } from './OutputLayer'
import { percent, percentsOf, topTwo } from '../lib/percents'
import { WholeNetwork } from './WholeNetwork'

const CELL = 10
/** Cells shown around the picked pixel: a 5 × 5 window. */
const R = 2

/** Steps 4 and 5's switch between the network before any practice and after one pass over its examples. */
export interface Practice {
  view: 'before' | 'after'
  setView: (view: 'before' | 'after') => void
  round: number
  total: number
}

/** The whole route, shown before the steps fill it in. */
const ROUTE: [string, string][] = [
  ['A picture', 'a handwritten digit'],
  ['784 inputs', 'step 1'],
  ['Weights', 'step 2'],
  ['Nodes', 'step 3'],
  ['10 outputs', 'step 4'],
  ['Its guess', 'the highest percentage'],
]

export function WhatIsIt({
  image,
  network,
  digit,
  practice,
}: {
  image: Float32Array
  network: Network
  digit: number
  practice: Practice
}) {
  const fwd = useMemo(() => forward(network, image), [network, image])
  const [pick, setPick] = useState(() => centralInk(image))
  const [l2, setL2] = useState(() => {
    const a = fwd.layers[1].a
    let best = 0
    for (let m = 1; m < a.length; m++) if (a[m] > a[best]) best = m
    return best
  })
  // Step 4: the output neuron whose connections are colored. Start on the right answer.
  const [pickOut, setPickOut] = useState(digit)
  const pct = percentsOf(fwd)
  const guess = argmax(pct)
  return (
    <section className="intro">
      <div className="panel">
        <div className="ptitle">
          <span className="h3">The full neural network</span>
        </div>
        <div className="preview-net">
          <figure className="preview-in">
            <svg viewBox={`0 0 ${IMAGE_SIDE} ${IMAGE_SIDE}`} width={112} height={112} role="img" aria-label={`A handwritten ${digit}`}>
              {Array.from(image, (v, k) => (
                <rect key={k} x={k % IMAGE_SIDE} y={Math.floor(k / IMAGE_SIDE)} width={1} height={1} fill={ink(v)} />
              ))}
            </svg>
            <figcaption className="sub">The input: a handwritten {digit}</figcaption>
          </figure>
          <span className="preview-arrow" aria-hidden="true">
            →
          </span>
          <div className="preview-diagram">
            <WholeNetwork image={image} network={network} fwd={fwd} pick={pick} l2={l2} pickOut={pickOut} digit={digit} plain />
          </div>
          <p className="preview-out body">
            <b>The outputs are its guesses.</b> There is one output for each digit, 0 to 9, and each gives how likely the
            network thinks the picture is that digit. The output with the highest percentage is its guess.
          </p>
        </div>
        <p className="body" style={{ marginTop: 12 }}>
          This is the full neural network we will be working with. The {digit} goes in on the left as 784 inputs, passes
          through two hidden layers of 16 nodes in the middle, and comes out as 10 outputs on the right, one for each digit.
          It can look like a lot at once, so next we are going to break it down step by step, starting with the input.
        </p>
      </div>

      <p className="body intro-lede" style={{ marginTop: 24 }}>
        In this case our network&rsquo;s input is an image of a number.
      </p>

      <ol className="route" aria-label="The route from a picture to a guess">
        {ROUTE.map(([what, where], i) => (
          <li key={what}>
            {i > 0 && (
              <span className="route-arrow" aria-hidden="true">
                →
              </span>
            )}
            <span className="route-box">
              <b>{what}</b>
              <span>{where}</span>
            </span>
          </li>
        ))}
      </ol>

      <Step n={1} title="Input: converts the image to a grid of numbers">
        <PixelNumbers image={image} digit={digit} pick={pick} setPick={setPick} />
      </Step>

      <Step n={2} title="Weights: how much each input counts">
        <InputLayer image={image} network={network} fwd={fwd} pick={pick} />
      </Step>

      <Step n={3} title="Nodes: add it all up, then fire or stay silent">
        <HiddenLayers image={image} network={network} fwd={fwd} pick={pick} l2={l2} setL2={setL2} />
      </Step>

      <Step n={4} title="Output: the highest percentage is its guess" aside={<PracticeSwitch practice={practice} />}>
        <OutputLayer
          network={network}
          fwd={fwd}
          digit={digit}
          pickOut={pickOut}
          setPickOut={setPickOut}
          note={<PracticeNote pct={pct} digit={digit} practice={practice} />}
        />
      </Step>

      <Step n={5} title={<>The whole network: the {digit} flowing through to its guess</>} aside={<PracticeSwitch practice={practice} />}>
        <p className="body" style={{ marginBottom: 12 }}>
          Steps 2, 3 and 4 side by side: the whole network, from the 784 inputs to the 10 outputs. Each layer&rsquo;s
          numbers are the next layer&rsquo;s inputs, and every node multiplies, adds and passes a number on. The colored
          connections are the ones you explored: your pixel #{thousands(pick + 1)}&rsquo;s 16 connections (step 2), the 16
          arriving at node {neuronName(2, l2)} (step 3), and the 16 arriving at output {pickOut} (step 4). Change any of
          those picks above and this picture follows.
        </p>
        <WholeNetwork image={image} network={network} fwd={fwd} pick={pick} l2={l2} pickOut={pickOut} digit={digit} />
        <p className="body" style={{ marginTop: 12 }} aria-live="polite">
          For this {digit}, {Array.from(fwd.layers[0].a).filter((v) => v > 0).length} of hidden layer 1&rsquo;s nodes
          fire, then {Array.from(fwd.layers[1].a).filter((v) => v > 0).length} of hidden layer 2&rsquo;s, and the outputs
          give {guess} the highest percentage, <span className="mono">{percent(pct[guess])}</span>: its guess
          {guess === digit ? '.' : ', which is wrong.'}
        </p>
        <ul className="intro-list body" style={{ marginTop: 12 }}>
          <li>
            <b>784 inputs:</b> the picture as numbers (step 1).
          </li>
          <li>
            <b>Hidden layer 1:</b> 16 nodes, a to p, each weighing all 784 inputs (steps 2 and 3).
          </li>
          <li>
            <b>Hidden layer 2:</b> 16 nodes, A to P, each weighing hidden layer 1&rsquo;s 16 numbers (step 3).
          </li>
          <li>
            <b>10 outputs:</b> one per digit, turned into percentages; the highest is the guess (step 4).
          </li>
        </ul>
        <p className="body" style={{ marginTop: 10 }}>
          &ldquo;Hidden&rdquo; only means you never see those layers from outside: just pixels in, a guess out.
        </p>
      </Step>
    </section>
  )
}

function PracticeSwitch({ practice }: { practice: Practice }) {
  const { view, setView } = practice
  return (
    <div className="chips" role="group" aria-label="Which network to show">
      <button className="chip" aria-pressed={view === 'before'} onClick={() => setView('before')}>
        Before practice
      </button>
      <button className="chip" aria-pressed={view === 'after'} onClick={() => setView('after')}>
        After practice
      </button>
    </div>
  )
}

/** What the before/after switch shows, in words. */
function PracticeNote({ pct, digit, practice }: { pct: number[]; digit: number; practice: Practice }) {
  const { view, round, total } = practice
  const practicing = view === 'after' && round < total
  const { guess, second, digits } = topTwo(pct)
  return (
    <>
      {practicing && <progress className="practice-progress" max={total} value={round} aria-label="Practice progress" />}
      <p className="body" aria-live="polite">
        {view === 'before' ? (
          <>
            The network guesses the output with the highest percentage. In this example the network&rsquo;s guess was{' '}
            {guess} (<span className="mono">{percent(pct[guess], digits)}</span>, just ahead of {second} at{' '}
            <span className="mono">{percent(pct[second], digits)}</span>).{' '}
            {guess === digit ? 'That is only luck: the network has not been trained yet.' : 'This is because the network has not been trained yet.'} In
            the next part we will look at how the network self adjusts to make its guess better.
          </>
        ) : practicing ? (
          <>
            Practicing: round {thousands(round)} of {thousands(total)}. Each round shows it 32 digits, so{' '}
            {thousands(total)} rounds covers all 60,000. Right now it says {guess} (
            <span className="mono">{percent(pct[guess], digits)}</span>).
          </>
        ) : (
          <>
            After practicing on 60,000 handwritten digits with the right answer attached, it gives {guess}{' '}
            <span className="mono">{percent(pct[guess], digits)}</span> for this {digit}. Nobody rewrote it: the only things
            that changed are its weights and biases. Part 2 shows how.
          </>
        )}
      </p>
    </>
  )
}

function PixelNumbers({
  image,
  digit,
  pick,
  setPick,
}: {
  image: Float32Array
  digit: number
  pick: number
  setPick: (k: number) => void
}) {
  const row = Math.floor(pick / IMAGE_SIDE)
  const col = pick % IMAGE_SIDE
  const size = IMAGE_SIDE * CELL

  const onKey = (e: KeyboardEvent) => {
    const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    const m = moves[e.key]
    if (!m) return
    e.preventDefault()
    const r = Math.min(IMAGE_SIDE - 1, Math.max(0, row + m[0]))
    const c = Math.min(IMAGE_SIDE - 1, Math.max(0, col + m[1]))
    setPick(r * IMAGE_SIDE + c)
  }

  // The 5 × 5 window of numbers around the picked pixel, clamped to the image.
  const r0 = Math.min(IMAGE_SIDE - 1 - 2 * R, Math.max(0, row - R))
  const c0 = Math.min(IMAGE_SIDE - 1 - 2 * R, Math.max(0, col - R))
  const zoom = Array.from({ length: 2 * R + 1 }, (_, i) => Array.from({ length: 2 * R + 1 }, (_, j) => (r0 + i) * IMAGE_SIDE + c0 + j))
  // The picked pixel's neighbors in the long list the network reads.
  const listStart = Math.max(0, pick - 3)
  const list = Array.from({ length: 7 }, (_, i) => listStart + i).filter((k) => k < PIXELS)

  return (
    <div className="pixnum">
      <div>
        <svg
          className="pixgrid"
          viewBox={`0 0 ${size} ${size}`}
          width={size}
          height={size}
          tabIndex={0}
          role="application"
          aria-label={`The ${digit}, 28 by 28 pixels. Picked: row ${row + 1}, column ${col + 1}, value ${fmt(image[pick], 2)}. Use the arrow keys to move.`}
          onKeyDown={onKey}
        >
          {Array.from(image, (v, k) => (
            <rect
              key={k}
              x={(k % IMAGE_SIDE) * CELL}
              y={Math.floor(k / IMAGE_SIDE) * CELL}
              width={CELL}
              height={CELL}
              fill={ink(v)}
              onClick={() => setPick(k)}
              onMouseEnter={(e) => e.buttons === 1 && setPick(k)}
            />
          ))}
          <rect x={c0 * CELL} y={r0 * CELL} width={(2 * R + 1) * CELL} height={(2 * R + 1) * CELL} fill="none" stroke="var(--excite)" strokeWidth={1.5} strokeDasharray="3 2" />
          <rect x={col * CELL} y={row * CELL} width={CELL} height={CELL} fill="none" stroke="var(--excite)" strokeWidth={2.5} />
        </svg>
      </div>

      <div>
        <div className="sub" style={{ marginBottom: 8 }}>
          Zoomed in, as numbers
        </div>
        <table className="zoom" aria-label="The numbers around the picked pixel">
          <tbody>
            {zoom.map((cells, i) => (
              <tr key={i}>
                {cells.map((k) => (
                  <td
                    key={k}
                    className={k === pick ? 'on' : undefined}
                    style={{ background: ink(image[k]), color: image[k] > 0.5 ? '#fff' : 'var(--ink)' }}
                    onClick={() => setPick(k)}
                  >
                    {fmt(image[k], 2)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pixtext">
        <p className="body">
          We need our inputs to be numbers for the network to work, so the first thing we need to do is break our image
          down into a grid of pixels.
        </p>
        <p className="body">
          It reads each pixel left to right, top to bottom: input 1 is the top left pixel, and the last input is the
          bottom right. Each input is given a decimal based on how dark it is (<span className="mono">0</span> for white,{' '}
          <span className="mono">1</span> for fully black).
        </p>
        <p className="body">
          That makes one long list of {thousands(PIXELS)} numbers. Your pixel, row {row + 1}{' '}
          column {col + 1}, is number <b>{thousands(pick + 1)}</b> (the {row} full {row === 1 ? 'row' : 'rows'} of 28 before it, then{' '}
          {col + 1} more):
        </p>
        <div className="numlist mono" aria-hidden="true">
          {list[0] > 0 && <span className="dots">…</span>}
          {list.map((k) => (
            <span key={k} className={k === pick ? 'on' : undefined}>
              {fmt(image[k], 2)}
            </span>
          ))}
          {list.at(-1)! < PIXELS - 1 && <span className="dots">…</span>}
        </div>
        <p className="body">
          Each number in the list is one <b>input</b> to the network: 784 numbers, 784 inputs.
        </p>
        <p className="callout">
          That list is all the network ever sees. It has no idea the numbers came from a picture, or which ones were next
          to each other.
        </p>
      </div>
    </div>
  )
}

import { useMemo, useState, type ReactNode } from 'react'
import { BrainTable, LayerHead, QuickCheck, SayItCard, Step } from '../components/LayerParts'
import { DIGITS, HIDDEN, WEIGHT_COUNT, argmax, neuronName, type Connection, type Network } from '../engine/network'
import { percent } from '../lib/percents'
import { PercentBars } from '../layer2/PercentBars'
import { useCheckpoints } from '../lib/useCheckpoints'
import { backwardPass, tiltAt, type BackwardPass } from '../lib/error'
import { fmt, signed, thousands } from '../lib/format'
import { PixelImage } from '../components/PixelImage'
import { href } from '../routes'
import { BackwardDiagram } from './BackwardDiagram'
import { STAGE_NAMES, type Stage, BLAME_ROUND, LABEL, SEVEN_INDEX, heardBy, inputAlong, oneRound, pixelBlame, tiltOf } from './blame'

const LOOP = ['Forward pass', 'Measure the error', 'Backward pass', 'Nudge every weight', 'Next image']

export function Layer4() {
  const status = useCheckpoints([BLAME_ROUND], 0, [SEVEN_INDEX])
  const net = status.kind === 'ready' ? (status.checkpoints[0]?.network ?? null) : null
  const image = status.kind === 'ready' ? (status.extra?.images[0] ?? null) : null
  return (
    <main className="layer">
      <LayerHead
        n={4}
        name="The backward pass"
        title="How does the network know what to change?"
        lede={`Part 3 found a weight’s tilt by testing it: turning it a little and watching the error. That works, but with ${thousands(WEIGHT_COUNT)} weights it is far too slow. This part shows the shortcut: one trip backward through the network that gives every weight its tilt.`}
      />
      <QuickCheck
        before="Each update measures the error, then nudges every weight a little way "
        after=", in the direction that makes the error smaller."
        options={['uphill', 'downhill', 'at random']}
        answer="downhill"
        recap="Each update measures the error, then nudges every weight a little way downhill. For one weight, the tilt (slope) says which way and the learning rate says how far. In part 3 you found tilts by turning one weight at a time and watching the error."
      />
      {status.kind === 'loading' && <p className="notice">Loading 70,000 handwritten digits…</p>}
      {status.kind === 'error' && (
        <p className="notice" role="alert">
          Couldn&rsquo;t start the network: {status.message}
        </p>
      )}
      {status.kind === 'ready' && (!net || !image) && (
        <p className="notice">Training a network partway, as in part 3: {thousands(BLAME_ROUND * 32)} practice images…</p>
      )}
      {net && image && <Ready net={net} image={image} />}
    </main>
  )
}

function Ready({ net, image }: { net: Network; image: Float32Array }) {
  const bp = useMemo(() => backwardPass(net, image, LABEL), [net, image])
  const guess = argmax(bp.pct)
  return (
    <>
      <Step n={1} title="The problem: testing one weight at a time is slow">
        <TheProblem bp={bp} image={image} guess={guess} />
      </Step>

      <Step n={2} title="Start at the output">
        <OutputMessages bp={bp} guess={guess} />
      </Step>

      <Step n={3} title="Blame for the last connections">
        <LastLayer net={net} bp={bp} image={image} guess={guess} />
      </Step>

      <Step n={4} title="Pass the blame back">
        <PassBack net={net} bp={bp} guess={guess} />
      </Step>

      <Step n={5} title="Repeat, layer by layer">
        <LayerByLayer net={net} bp={bp} image={image} />
      </Step>

      <Step n={6} title="One pass, every tilt">
        <EveryTilt />
      </Step>

      <Step n={7} title="The full loop">
        <FullLoop net={net} image={image} />
      </Step>

      <Step n={8} title="So what?">
        <SoWhat />
      </Step>

      <div className="sec">
        <BrainTable
          topic="The learning rule"
          rows={[
            [
              'The error at the outputs is passed backward along every connection, layer by layer',
              'Most known learning rules depend on activity near the synapse',
              'Nothing obviously carries an error backward like this. Feedback connections might approximate it; this is still an open question.',
            ],
          ]}
          so="So: the learning rule is where the brain comparison is least settled."
        />
      </div>

      <div className="sec">
        <SayItCard
          before="The backward pass starts at the error and passes "
          answer="blame"
          after=" back one layer at a time, so one trip gives every weight its tilt."
          accepts={(t) => /blame|message|error|tilt|slope|gradient|responsib/i.test(t)}
          next={{
            label: 'The playground',
            text: 'That’s the whole loop: forward pass, measure the error, backward pass, nudge every weight, repeat thousands of times. In the playground you can run that loop yourself: train the network, then test it on your own handwriting.',
          }}
        />
      </div>

      <div className="exits">
        <a className="btn sec" href={href('layer-3')}>
          Back to part 3
        </a>
        <a className="btn" href={href('playground')}>
          Try it in the playground
        </a>
      </div>
    </>
  )
}

/** "be higher" / "be lower" for an output's message; "be louder" / "be quieter" for a hidden neuron's. */
const says = (m: number, output: boolean) => (output ? (m > 0 ? 'be higher' : 'be lower') : m > 0 ? 'be louder' : 'be quieter')
const arrow = (m: number) => (m > 0 ? '▲' : '▼')

// ---------- Step 1 ----------

function TheProblem({ bp, image, guess }: { bp: BackwardPass; image: Float32Array; guess: number }) {
  return (
    <>
      <p className="body">
        In part 3, finding one weight&rsquo;s tilt took a test: turn the weight up a hair, run a forward pass, and see how the
        error changed. Every weight needs its own test, and its own forward pass. With {thousands(WEIGHT_COUNT)} weights, that&rsquo;s{' '}
        <b>{thousands(WEIGHT_COUNT)} forward passes for a single update</b>, on a single image. Training makes tens of thousands
        of updates.
      </p>
      <p className="body" style={{ marginTop: 10 }}>
        There&rsquo;s a much faster way. To see it, take a wrong guess: a sloppy {LABEL} that this partly trained network
        reads as a {guess}.
      </p>
      <div className="l4-problem">
        <div className="l4-digit">
          <PixelImage image={image} size={140} label={`A sloppy handwritten ${LABEL}`} />
        </div>
        <div>
          <PercentBars pct={bp.pct} answer={LABEL} />
        </div>
      </div>
    </>
  )
}

// ---------- Step 2 ----------

function OutputMessages({ bp, guess }: { bp: BackwardPass; guess: number }) {
  const out = bp.messages[2]
  const max = Math.max(...Array.from(out, Math.abs))
  const others = Array.from(out).filter((_, k) => k !== LABEL && k !== guess)
  const othersHigher = others.every((m) => m >= 0)
  const loudest = argmax(Array.from(out, Math.abs))
  return (
    <>
      <p className="body">
        Put each output&rsquo;s percentage next to its target, as in part 3: 100% for the {LABEL}, 0% for the rest. Then
        give each output node a message: which way its total should move to shrink the error, and how strongly.
      </p>
      <div className="l4-msgs" role="table" aria-label="Each output’s percentage, target and message">
        <div className="l4-msg head" role="row">
          <span role="columnheader" />
          <span role="columnheader">percentage, and target ▏</span>
          <span role="columnheader">its message</span>
        </div>
        {Array.from(out, (m, k) => {
          const quiet = Math.abs(m) < 0.02 * max
          return (
            <div key={k} role="row" className={`l4-msg${k === LABEL ? ' answer' : ''}${k === guess ? ' wrong' : ''}`}>
              <span role="cell" className="dg mono">
                {k}
              </span>
              <span role="cell" className="tr" aria-label={`${percent(bp.pct[k])}, target ${k === LABEL ? 100 : 0}%`}>
                <i style={{ width: `${(bp.pct[k] * 100).toFixed(2)}%` }} />
                <b className="tgt" style={{ left: k === LABEL ? 'calc(100% - 2px)' : 0 }} />
              </span>
              <span role="cell" className={`say ${quiet ? 'quiet' : m > 0 ? 'up' : 'down'}`}>
                <span className="strength" aria-hidden="true">
                  <i style={{ width: `${((Math.abs(m) / max) * 100).toFixed(1)}%` }} />
                </span>
                {quiet ? 'almost nothing' : `${arrow(m)} ${says(m, true)}`} <span className="mono">{fmt(Math.abs(m), 3)}</span>
              </span>
            </div>
          )
        })}
      </div>
      <ul className="l4-points">
        <li>
          The {LABEL} node hears <b className="up">&ldquo;be higher&rdquo;</b>: its bar is far below its target.
        </li>
        <li>
          The {guess} node hears <b className="down">&ldquo;be lower&rdquo;</b>: it&rsquo;s the wrong guess, far above its target of 0%.
        </li>
        <li>
          The further off a bar is, the stronger its message.{' '}
          {loudest === guess &&
            `One wrinkle: the ${LABEL} is further off than the ${guess}, yet its message is a little quieter. A bar near 0% grows slowly at first when its total rises, so the ${LABEL} can’t yet move as fast as the ${guess}.`}
        </li>
        {othersHigher && (
          <li>
            The other outputs hear a faint &ldquo;be higher&rdquo;. The percentages share 100%, so any of them rising would take
            some share away from the {guess}.
          </li>
        )}
      </ul>
    </>
  )
}

// ---------- Step 3 ----------

const L2X = 150
const OX = 470
const l2Y = (m: number) => 26 + 23 * m
const oY = (k: number) => 40 + 35 * k

function LastLayer({ net, bp, image, guess }: { net: Network; bp: BackwardPass; image: Float32Array; guess: number }) {
  const a2 = bp.fwd.layers[1].a
  const out = bp.messages[2]
  const t = bp.tilts.layers[2]
  const maxTilt = Math.max(...Array.from(t.weights, Math.abs), 1e-12)
  // Start on the connection with the most blame.
  const [c, setC] = useState<Connection>(() => {
    let best = 0
    for (let k = 1; k < t.weights.length; k++) if (Math.abs(t.weights[k]) > Math.abs(t.weights[best])) best = k
    return { layer: 2, from: best % t.inSize, to: Math.floor(best / t.inSize) }
  })
  const pick = (from: number | null, to: number | null) => setC((p) => ({ layer: 2, from: from ?? p.from, to: to ?? p.to }))
  return (
    <>
      <p className="body">
        Each connection into an output gets a share of the blame. The share depends on two things: how much the output it
        feeds needed to change (its message, from step 2), and how active its input was. Multiply them, and that share
        is exactly the tilt part 3 found by testing one weight at a time. A silent input contributed nothing, so its connection gets no blame,
        and this round leaves it alone.
      </p>
      <div className="l4-last">
        <div className="inputs-scroll">
          <svg viewBox="0 0 560 400" role="img" aria-label="Hidden layer 2’s 16 nodes connected to the 10 outputs. Pick a connection below to see its blame.">
            {Array.from({ length: HIDDEN }, (_, m) =>
              Array.from({ length: DIGITS }, (_, k) => {
                const v = t.weights[k * t.inSize + m]
                const on = c.from === m && c.to === k
                const s = Math.sqrt(Math.abs(v) / maxTilt)
                const stroke = v === 0 ? '#E3E2DD' : v < 0 ? 'var(--excite)' : 'var(--inhibit)'
                return (
                  <g key={`${m}-${k}`} className="l4-conn" onClick={() => pick(m, k)}>
                    <line x1={L2X + 10} y1={l2Y(m)} x2={OX - 15} y2={oY(k)} stroke="transparent" strokeWidth={7} />
                    <line
                      x1={L2X + 10}
                      y1={l2Y(m)}
                      x2={OX - 15}
                      y2={oY(k)}
                      stroke={on ? 'var(--ink)' : stroke}
                      strokeOpacity={on ? 1 : v === 0 ? 1 : 0.2 + 0.8 * s}
                      strokeWidth={on ? 3.5 : v === 0 ? 0.7 : 0.6 + 2.4 * s}
                      strokeDasharray={v > 0 && !on ? '5 3' : undefined}
                    />
                  </g>
                )
              }),
            )}
            {Array.from(a2, (a, m) => (
              <g key={m} className="l4-conn" onClick={() => pick(m, null)}>
                <circle
                  cx={L2X}
                  cy={l2Y(m)}
                  r={9}
                  fill={a > 0 ? '#3d4249' : '#fff'}
                  stroke={m === c.from ? 'var(--ink)' : '#8E949C'}
                  strokeWidth={m === c.from ? 2.5 : 1.2}
                  strokeDasharray={a > 0 ? undefined : '3 2'}
                />
                <text x={L2X - 16} y={l2Y(m) + 4} fontSize={12} textAnchor="end" fontFamily="var(--mono)" fill={a > 0 ? 'var(--ink-3)' : 'var(--muted)'} fontWeight={m === c.from ? 700 : 400}>
                  {neuronName(2, m)} {a > 0 ? `fired ${fmt(a, 2)}` : 'silent'}
                </text>
              </g>
            ))}
            {Array.from(out, (m, k) => (
              <g key={k} className="l4-conn" onClick={() => pick(null, k)}>
                <circle cx={OX} cy={oY(k)} r={13} fill="#fff" stroke={k === c.to ? 'var(--ink)' : m > 0 ? 'var(--excite)' : 'var(--inhibit)'} strokeWidth={k === c.to ? 2.5 : 1.4} />
                <text x={OX} y={oY(k) + 4.5} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--ink)">
                  {k}
                </text>
                <text x={OX + 20} y={oY(k) + 4.5} fontSize={12} fontFamily="var(--mono)" fill={m > 0 ? 'var(--excite)' : 'var(--inhibit)'} fontWeight={k === c.to ? 700 : 400}>
                  {Math.abs(m) < 0.005 ? '  0.00' : `${arrow(m)} ${fmt(Math.abs(m), 2)}`}
                </text>
              </g>
            ))}
          </svg>
        </div>
        <div className="stack">
          <div>
            <div className="sub">From node</div>
            <div className="chips" role="group" aria-label="From node in hidden layer 2">
              {Array.from(a2, (_, m) => (
                <button key={m} className="chip mono" aria-pressed={c.from === m} onClick={() => pick(m, null)}>
                  {neuronName(2, m)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="sub">To output</div>
            <div className="chips" role="group" aria-label="To output">
              {Array.from({ length: DIGITS }, (_, k) => (
                <button key={k} className="chip mono" aria-pressed={c.to === k} onClick={() => pick(null, k)}>
                  {k}
                </button>
              ))}
            </div>
          </div>
          <BlameExplained net={net} bp={bp} image={image} c={c} guess={guess} />
        </div>
      </div>
    </>
  )
}

function BlameExplained({ net, bp, image, c, guess }: { net: Network; bp: BackwardPass; image: Float32Array; c: Connection; guess: number }) {
  const name = `${neuronName(2, c.from)} → ${c.to}`
  const src = neuronName(2, c.from)
  const a = inputAlong(bp, c)
  const m = bp.messages[2][c.to]
  const tilt = tiltOf(bp, c)
  const l = net.layers[2]
  const wiggled = useMemo(() => tiltAt(net, image, LABEL, c, l.weights[c.to * l.inSize + c.from]), [net, image, c, l])
  const role = c.to === LABEL ? 'the right answer' : c.to === guess ? 'the wrong guess' : `output ${c.to}`
  return (
    <div className="l4-explain" aria-live="polite">
      <div className="h3" style={{ marginBottom: 6 }}>
        {name}
      </div>
      {a === 0 ? (
        <p className="body">
          {src} was silent for this {LABEL}: it passed on 0, so this connection carried nothing into output {c.to}. Turning
          its weight changes nothing, so it gets <b>no blame</b>. Its tilt is 0, and this round leaves it alone.
        </p>
      ) : (
        <>
          <p className="body">
            Output {c.to}, {role}, hears <b className={m > 0 ? 'up' : 'down'}>&ldquo;{says(m, true)}&rdquo;</b> with strength{' '}
            <span className="mono">{fmt(Math.abs(m), 3)}</span>. {src} fired <span className="mono">{fmt(a, 2)}</span>, so this
            connection fed it {fmt(a, 2)} times whatever its weight is set to. Turning the weight{' '}
            {m > 0 ? 'up raises' : 'down lowers'} output {c.to}, which is what it needs.
          </p>
          <p className="formula mono l4-formula">
            blame = {fmt(Math.abs(m), 3)} × {fmt(a, 2)} = {fmt(Math.abs(tilt), 3)}, so turn it {tilt < 0 ? 'up' : 'down'}
          </p>
          <p className="small">
            As a tilt, that&rsquo;s <span className="mono">{signed(tilt)}</span>: {tilt < 0 ? 'negative, so downhill is turning it up' : 'positive, so downhill is turning it down'}. Part
            3&rsquo;s way, testing this weight and rerunning the network, gives <span className="mono">{signed(wiggled)}</span>.
          </p>
        </>
      )}
    </div>
  )
}

// ---------- Step 4 ----------

function PassBack({ net, bp, guess }: { net: Network; bp: BackwardPass; guess: number }) {
  const a2 = bp.fwd.layers[1].a
  const l3 = net.layers[2]
  // Start on the firing neuron the wrong guess pushes hardest toward "be quieter".
  const [n, setN] = useState(() => {
    let best = -1
    let bestPart = 0
    for (let m = 0; m < HIDDEN; m++) {
      const part = l3.weights[guess * l3.inSize + m] * bp.messages[2][guess]
      if (a2[m] > 0 && part < bestPart) {
        best = m
        bestPart = part
      }
    }
    return best < 0 ? argmax(a2) : best
  })
  const h = heardBy(net, bp, 1, n)
  const name = neuronName(2, n)
  const fromGuess = h.parts[guess]
  const maxPart = Math.max(...h.parts.map((p) => Math.abs(p.part)), 1e-12)
  return (
    <>
      <p className="body">
        Each node in hidden layer 2 feeds all 10 outputs, so it collects a message from each of them, weighted by the
        connection between them. If it connects strongly to an output that needs to go down, it hears &ldquo;be
        quieter&rdquo;; strongly to one that needs to go up, &ldquo;be louder&rdquo;. It adds up everything it hears. A
        node that was silent passes nothing back.
      </p>
      <p className="callout" style={{ margin: '12px 0 16px' }}>
        Think of a complaint traced back through a restaurant kitchen. The server passes it to the chef, the chef passes it
        to the prep cooks, and each gets blamed in proportion to their part in the dish. Staff who were off shift get none.
      </p>
      <div className="sub">Pick a node in hidden layer 2</div>
      <div className="chips" role="group" aria-label="Node in hidden layer 2" style={{ marginBottom: 12 }}>
        {Array.from(a2, (a, m) => (
          <button key={m} className={`chip mono${a > 0 ? '' : ' l4-silent'}`} aria-pressed={n === m} onClick={() => setN(m)}>
            {neuronName(2, m)}
          </button>
        ))}
      </div>
      <div className="l4-heard">
        <table className="l4-table">
          <caption className="sub">What {name} hears from each output</caption>
          <thead>
            <tr>
              <th>Output</th>
              <th>its message</th>
              <th>× connection {name} → it</th>
              <th>= heard by {name}</th>
            </tr>
          </thead>
          <tbody>
            {h.parts.map((p) => (
              <tr key={p.to} className={p.to === guess || p.to === LABEL ? 'hl' : undefined}>
                <td className="mono">{p.to}</td>
                <td className={`mono ${p.message > 0 ? 'up' : 'down'}`}>{signed(p.message)}</td>
                <td className="mono">× {fmt(p.w, 2)}</td>
                <td className="mono">
                  <span className="l4-part">
                    <i className={p.part > 0 ? 'up' : 'down'} style={{ width: `${((Math.abs(p.part) / maxPart) * 100).toFixed(1)}%` }} />
                  </span>
                  {signed(p.part)}
                </td>
              </tr>
            ))}
            <tr className="total">
              <td colSpan={3}>Added up</td>
              <td className="mono">{signed(h.total)}</td>
            </tr>
          </tbody>
        </table>
        <div className="l4-explain" aria-live="polite">
          <p className="body">
            The {guess} needed to go down, and the connection {name} → {guess} is{' '}
            {fromGuess.w > 0 ? 'positive: it pushes the ' + guess + ' up' : 'negative: it pushes the ' + guess + ' down'}. So from the{' '}
            {guess} alone, {name} hears <b className={fromGuess.part > 0 ? 'up' : 'down'}>&ldquo;{says(fromGuess.part, false)}&rdquo;</b>.
          </p>
          {h.fires ? (
            <p className="body" style={{ marginTop: 8 }}>
              Adding all ten up, {name} hears <b className={h.total > 0 ? 'up' : 'down'}>&ldquo;{says(h.total, false)}&rdquo;</b>, with
              strength <span className="mono">{fmt(Math.abs(h.total), 3)}</span>. That&rsquo;s its message, and it does for the
              connections into {name} what the outputs&rsquo; messages did in step 3.
            </p>
          ) : (
            <p className="body" style={{ marginTop: 8 }}>
              But {name} was silent for this {LABEL}: off shift. Nudging it a little wouldn&rsquo;t change anything after it,
              so everything it hears is dropped. Its message is 0, and it passes nothing back.
            </p>
          )}
        </div>
      </div>
    </>
  )
}

// ---------- Step 5 ----------

function LayerByLayer({ net, bp, image }: { net: Network; bp: BackwardPass; image: Float32Array }) {
  const [stage, setStage] = useState<Stage>(0)
  const blame = useMemo(() => pixelBlame(bp.tilts), [bp])
  const silent = (l: 0 | 1) => Array.from(bp.fwd.layers[l].a).filter((a) => a === 0).length
  let ink = 0
  for (const v of image) if (v > 0) ink++
  const blank = image.length - ink
  const s2 = silent(1)
  const s1 = silent(0)
  const text: ReactNode[] = [
    <>The outputs have their messages, from step 2. Nothing further back has been blamed yet.</>,
    <>
      Hidden layer 2: each firing node added up the ten messages it heard, as in step 4.{' '}
      {s2 === 0 ? 'None was silent.' : s2 === 1 ? 'The one silent node passes nothing back.' : `The ${s2} silent nodes pass nothing back.`} The
      connections into the outputs now have their blame, as in step 3.
    </>,
    <>
      Hidden layer 1: the same move again. Each firing node adds up what it hears from the 16 nodes of hidden layer 2,
      weighted by the connections between them.{' '}
      {s1 === 0 ? 'None was silent.' : s1 === 1 ? 'Only one was silent, and it gets nothing.' : `${s1} were silent and get nothing.`} The
      connections between the hidden layers now have their blame.
    </>,
    <>
      The pixels: each pixel&rsquo;s 16 connections are blamed by the message at the node they feed, times the
      pixel&rsquo;s ink. The {thousands(blank)} blank pixels sent 0, the way part 1 showed blank paper becoming 0.00, so all{' '}
      {thousands(blank * 16)} of their connections get no blame and don&rsquo;t change this round. Only the {ink} inked pixels
      share the blame.
    </>,
  ]
  return (
    <>
      <p className="body" style={{ marginBottom: 12 }}>
        Step 4 passed the blame back one layer. Keep going: each layer hears from the one after it, and the blame flows from
        the error, back through the network, to the pixels.
      </p>
      <div className="btns" style={{ marginBottom: 12 }}>
        <button className="btn sm" disabled={stage === 3} onClick={() => setStage((s) => Math.min(3, s + 1) as Stage)}>
          Pass blame back one layer
        </button>
        <button className="btn sec sm" disabled={stage === 0} onClick={() => setStage(0)}>
          Start over
        </button>
        <span className="small" aria-live="polite">
          The blame has reached {STAGE_NAMES[stage]}
        </span>
      </div>
      <BackwardDiagram net={net} bp={bp} image={image} stage={stage} blame={blame} />
      <p className="body" style={{ marginTop: 10 }} aria-live="polite">
        {text[stage]}
      </p>
    </>
  )
}

// ---------- Step 6 ----------

/** Step 6: what the backward pass found, and what each slope says to do. */
function EveryTilt() {
  return (
    <>
      <p className="body">
        This backward pass, called <b>backpropagation</b>, found the respective slope of each weight, which tells us what changing
        that weight will do to the error.
      </p>
      <ul className="l4-points">
        <li>
          <b>Positive slope:</b> increasing the weight makes the error worse, so we decrease it.
        </li>
        <li>
          <b>Negative slope:</b> increasing the weight makes the error better, so we increase it.
        </li>
      </ul>
    </>
  )
}

// ---------- Step 7 ----------

function FullLoop({ net, image }: { net: Network; image: Float32Array }) {
  const start = useMemo(() => backwardPass(net, image, LABEL), [net, image])
  const [run, setRun] = useState(() => ({ net, history: [start.pct], errors: [start.error] }))
  const round = run.history.length - 1
  const pct = run.history[round]
  const before = round > 0 ? run.history[round - 1] : undefined
  const guess = argmax(pct)
  const firstGuess = argmax(start.pct)
  const step = () =>
    setRun((r) => {
      const next = oneRound(r.net, image, LABEL)
      const bp = backwardPass(next, image, LABEL)
      return { net: next, history: [...r.history, bp.pct], errors: [...r.errors, bp.error] }
    })
  return (
    <>
      <p className="body">Here is every piece together, one round at a time, on the same {LABEL}:</p>
      <div className="l4-loop" aria-label={`The learning loop: ${LOOP.join(', then ')}`}>
        {LOOP.map((s, i) => (
          <span key={s} style={{ display: 'contents' }}>
            {i > 0 && <span aria-hidden="true">→</span>}
            <span className={`l4-pill${s === 'Backward pass' ? ' on' : ''}`}>{s}</span>
          </span>
        ))}
      </div>
      <div className="btns" style={{ margin: '12px 0' }}>
        <button className="btn sm" disabled={round >= 8} onClick={step}>
          Run one round
        </button>
        <button className="btn sec sm" disabled={round === 0} onClick={() => setRun({ net, history: [start.pct], errors: [start.error] })}>
          Start over
        </button>
        <span className="small">
          Round {round} · error <span className="mono">{fmt(run.errors[round], 3)}</span>
        </span>
      </div>
      <div className="l4-problem">
        <div className="l4-digit">
          <PixelImage image={image} size={110} label={`The handwritten ${LABEL}`} />
        </div>
        <div>
          <PercentBars pct={pct} answer={LABEL} before={before} />
        </div>
      </div>
      <p className="body" style={{ marginTop: 10 }} aria-live="polite">
        {round === 0
          ? `Before any round: ${percent(pct[LABEL])} for the ${LABEL}, and it guesses ${guess}. Run a round and watch the ${LABEL} bar, as in part 2.`
          : `After ${round} round${round > 1 ? 's' : ''}, the ${LABEL} is at ${percent(pct[LABEL])}, up from ${percent(start.pct[LABEL])}, and the ${firstGuess} is at ${percent(pct[firstGuess])}. ${
              guess === LABEL ? `It now reads it as a ${LABEL}.` : `It still guesses ${guess}.`
            }`}
      </p>
    </>
  )
}

// ---------- Step 8 ----------

function SoWhat() {
  return (
    <>
      <p className="body">
        Chatbots are trained with this same loop. Instead of reading a digit, the network reads some text and guesses the
        next word. Then: measure the error, pass the blame back, nudge every weight, next piece of text.
      </p>
      <table className="l4-table l4-compare">
        <thead>
          <tr>
            <th />
            <th>This network</th>
            <th>A chatbot</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Its guess</td>
            <td>Which digit this is</td>
            <td>The next word</td>
          </tr>
          <tr>
            <td>Weights</td>
            <td className="mono">{thousands(WEIGHT_COUNT)}</td>
            <td>Billions</td>
          </tr>
          <tr>
            <td>Practice</td>
            <td>60,000 digits</td>
            <td>Trillions of words</td>
          </tr>
          <tr>
            <td>The loop</td>
            <td colSpan={2}>Forward pass → measure the error → backward pass → nudge every weight → repeat</td>
          </tr>
        </tbody>
      </table>
      <p className="body" style={{ marginTop: 12 }}>
        When you use a chatbot, it only runs forward passes: no error, no blame, no nudging. Its weights are fixed. Training is
        the expensive part, and the backward pass is what makes it possible at all: without it, every single update would need
        a forward pass for each of those billions of weights.
      </p>
    </>
  )
}

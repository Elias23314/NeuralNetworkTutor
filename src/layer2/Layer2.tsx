import { useEffect, useMemo, useRef, useState } from 'react'
import { LayerHead, QuickCheck, SayItCard, Step } from '../components/LayerParts'
import { centralInk } from '../engine/drawing'
import { DEFAULT_SEED, WEIGHT_COUNT, argmax, createNetwork, forward, type Network } from '../engine/network'
import { WholeNetwork } from '../layer1/WholeNetwork'
import { thousands } from '../lib/format'
import { href } from '../routes'
import { PercentBars } from './PercentBars'
import { CHECKPOINTS, GRID, LABEL, update } from './practice'
import { Ripple } from './Ripple'
import { TrainingLoop } from './TrainingLoop'
import { useCheckpoints } from '../lib/useCheckpoints'
import { CarryOver, OneImage, TaskGrid } from './WhyBetter'
import { percentsFor } from '../lib/percents'

export function Layer2() {
  const status = useCheckpoints(CHECKPOINTS, GRID)
  return (
    <main className="layer">
      <LayerHead
        n={2}
        name="How it works"
        title="What changes inside when it learns?"
        lede="Part 1 followed a 7 through the network once. This part gives that trip a name, shows what happens after each one during training, and spends most of its time on why those updates make the network better."
      />
      <QuickCheck
        before="A neural network turns a picture into "
        after=", sends them along weighted connections through layers of nodes, and its biggest output is its guess."
        options={['rules', 'numbers', 'words']}
        answer="numbers"
        recap="A neural network turns a picture into numbers, sends them along weighted connections through layers of nodes, and turns its outputs into percentages. The highest percentage is its guess."
      />
      {status.kind === 'loading' && <p className="notice">Loading 70,000 handwritten digits…</p>}
      {status.kind === 'error' && (
        <p className="notice" role="alert">
          Couldn&rsquo;t start the network: {status.message}
        </p>
      )}
      {status.kind === 'ready' && (
        <Ready
          image={status.samples[LABEL]}
          trainImage={status.trainSamples[LABEL]}
          trainSamples={status.trainSamples}
          grid={status.grid}
          checkpoints={status.checkpoints}
        />
      )}
    </main>
  )
}

function Ready({
  image,
  trainImage,
  trainSamples,
  grid,
  checkpoints,
}: {
  /** The 7 from part 1: the first 7 in the test set. */
  image: Float32Array
  /** A 7 from the training set, with its right answer attached. */
  trainImage: Float32Array
  trainSamples: Float32Array[]
  grid: { images: Float32Array[]; labels: number[] } | null
  checkpoints: { round: number; network: Network; correct: boolean[] }[]
}) {
  // The same random start part 1 shows before practice, and the network after one full pass of training.
  const initial = useMemo(() => createNetwork(undefined, DEFAULT_SEED), [])
  const done = checkpoints.length === CHECKPOINTS.length
  const trained = done ? checkpoints[checkpoints.length - 1].network : null
  const randomPct = useMemo(() => percentsFor(initial, image), [initial, image])

  // Step 6's "one image" run, shared with "why it carries over".
  const [one, setOne] = useState(() => ({ net: initial, history: [percentsFor(initial, trainImage)[LABEL]] }))
  const runOnce = (times: number) =>
    setOne((s) => {
      let net = s.net
      const history = [...s.history]
      for (let t = 0; t < times; t++) {
        net = update(net, trainImage, LABEL).network
        history.push(percentsFor(net, trainImage)[LABEL])
      }
      return { net, history }
    })

  return (
    <>
      <Step n={1} title="The network">
        <p className="body" style={{ marginBottom: 12 }}>
          Pixels go in, pass through two hidden layers, and 10 percentages come out.
        </p>
        {trained ? (
          <StaticNetwork network={trained} image={image} />
        ) : (
          <Practicing checkpoints={checkpoints} />
        )}
      </Step>

      <Step n={2} title="The forward pass">
        <p className="body">
          One trip of an image through the network, from pixels to percentages, is a <b>forward pass</b>. Here is the{' '}
          {LABEL} making the trip, one layer at a time.
        </p>
        {trained ? <ForwardPass network={trained} image={image} /> : <Practicing checkpoints={checkpoints} />}
        <ul className="intro-list body" style={{ marginTop: 12 }}>
          <li>
            <b>The weights stay fixed during the trip.</b> A forward pass only reads them; nothing inside the network
            changes.
          </li>
          <li>
            <b>Using a trained AI is just forward passes.</b> When an app reads your handwriting, each image makes one trip
            like this. <b>Training is forward passes plus updates</b>, which is what the rest of this part is about.
          </li>
          <li>
            <b>Naming it now sets up part 4,</b> where a <i>backward</i> pass works out how to update the weights.
          </li>
        </ul>
      </Step>

      <Step n={3} title="Start from random">
        <div className="grid2" style={{ alignItems: 'start' }}>
          <div>
            <p className="body">
              Before training, all <b>{thousands(WEIGHT_COUNT)} weights</b> in the network start out random. So when we go through the forward
              pass, it makes sense that it can&rsquo;t correctly guess the number. Since the numbers are random, the network
              might get it right occasionally, but it is just guessing.
            </p>
            <p className="body" style={{ marginTop: 10 }}>
              So the question becomes: how can we adjust the network to make a better guess, till it guesses right every
              time?
            </p>
          </div>
          <div>
            <div className="sub" style={{ marginBottom: 6 }}>
              The {LABEL}, through the random network
            </div>
            <PercentBars pct={randomPct} answer={LABEL} />
          </div>
        </div>
      </Step>

      <Step n={4} title="After each forward pass, the weights update">
        <p className="body" style={{ marginBottom: 14 }}>
          Each training image comes with its right answer. After the forward pass, the weights are nudged a tiny amount, so
          the right answer would score a little higher next time. Then the next image goes through. Let&rsquo;s look at a
          training loop:
        </p>
        <TrainingLoop start={initial} trainSamples={trainSamples} />
      </Step>

      <Step n={5} title="Why changing a weight changes the output">
        <Ripple network={initial} image={image} />
      </Step>

      <Step n={6} title="Why updates make it better">

        <h3 className="view-h">One image</h3>
        <OneImage
          start={initial}
          net={one.net}
          image={trainImage}
          history={one.history}
          onUpdate={runOnce}
          onReset={() => setOne({ net: initial, history: [percentsFor(initial, trainImage)[LABEL]] })}
        />

        <h3 className="view-h">The whole task</h3>
        <p className="body" style={{ marginBottom: 12 }}>
          One {LABEL} is not the job. The job is reading digits it has never seen. These {GRID} digits come from the 10,000
          kept aside for testing: the network never practices on them. Drag the slider to train it on more and more of the
          60,000 practice images, and watch the grid turn green.
        </p>
        {grid ? <TaskGrid grid={grid} checkpoints={checkpoints} total={CHECKPOINTS.length} /> : <p className="notice">Loading the test digits…</p>}
        <p className="body" style={{ marginTop: 10 }}>
          It starts at about 10 right, which is what guessing gets you, and ends in the 90s. Early on the count wobbles,
          since an update that helps some digits can briefly hurt others, but the trend is up. This part only counts right
          versus wrong, which is called <b>accuracy</b>. Part 3 brings in <b>error</b>, a finer score that also counts how
          close a wrong answer was.
        </p>

        <h3 className="view-h">Why it carries over</h3>
        {grid ? <CarryOver grid={grid} start={initial} net={one.net} updates={one.history.length - 1} /> : <p className="notice">Loading the test digits…</p>}
      </Step>

      <div className="sec">
        <SayItCard
          before="Training is forward passes plus "
          answer="updates"
          after=": after each image goes through, every weight that played a part is nudged so the right answer scores a little higher next time."
          accepts={(t) => /update|nudge|adjust|chang|tweak|correct/i.test(t)}
          next={{
            label: 'Part 3: With numbers',
            text: 'Each update nudges the weights a tiny amount, so the right answer scores higher. But which way should each weight move, and how far? Part 3 measures the error as a single number, then works out the direction that shrinks it for one weight.',
          }}
        />
      </div>

      <div className="exits">
        <a className="btn sec" href={href('layer-1')}>
          Back to part 1
        </a>
        <a className="btn" href={href('layer-3')}>
          Go deeper: part 3
        </a>
      </div>
    </>
  )
}

/** While the background run trains: how far it has got. */
function Practicing({ checkpoints }: { checkpoints: { round: number }[] }) {
  const round = checkpoints.at(-1)?.round ?? 0
  return (
    <p className="notice" style={{ padding: '32px 0' }}>
      Training the network in the background, so this part can start where part 1 ended: {thousands(round * 32)} of 60,000
      images practiced…
    </p>
  )
}

/** Part 1's final picture: the whole network reading the 7. */
function StaticNetwork({ network, image }: { network: Network; image: Float32Array }) {
  const fwd = useMemo(() => forward(network, image), [network, image])
  return <WholeNetwork image={image} network={network} fwd={fwd} pick={centralInk(image)} l2={argmax(fwd.layers[1].a)} pickOut={LABEL} digit={LABEL} />
}

const STEP_MS = 280
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** The forward pass, animated: each layer fills in one after another, in about a second. Plays when scrolled into view. */
function ForwardPass({ network, image }: { network: Network; image: Float32Array }) {
  const fwd = useMemo(() => forward(network, image), [network, image])
  const [reveal, setReveal] = useState(() => (reducedMotion() ? 4 : 0))
  const box = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])

  const play = () => {
    timers.current.forEach(clearTimeout)
    setReveal(0)
    timers.current = [1, 2, 3, 4].map((r) => window.setTimeout(() => setReveal(r), r * STEP_MS))
  }

  useEffect(() => {
    const el = box.current
    if (!el || reducedMotion() || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        timers.current = [1, 2, 3, 4].map((r) => window.setTimeout(() => setReveal(r), 200 + r * STEP_MS))
      },
      { threshold: 0.5 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  // On leaving the page, stop any timers still waiting: the ones the scroll started, or the latest play().
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const stage = ['Ready', 'Pixels in', 'Hidden layer 1', 'Hidden layer 2', 'Percentages out'][reveal]
  return (
    <div ref={box}>
      <div className="fpass-bar">
        <button className="btn sm" onClick={play}>
          {reveal === 4 ? 'Run the forward pass again' : 'Run the forward pass'}
        </button>
        <span className="small" aria-live="polite">
          {reveal === 4 ? `Done: ${argmax(percentsFor(network, image))} gets the highest percentage.` : stage}
        </span>
      </div>
      <WholeNetwork
        image={image}
        network={network}
        fwd={fwd}
        pick={centralInk(image)}
        l2={argmax(fwd.layers[1].a)}
        pickOut={LABEL}
        digit={LABEL}
        reveal={reveal}
      />
    </div>
  )
}

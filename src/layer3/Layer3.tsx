import { useMemo, useState } from 'react'
import { LayerHead, QuickCheck, SayItCard, Step } from '../components/LayerParts'
import { DEFAULT_SEED, WEIGHT_COUNT, argmax, createNetwork, type Network } from '../engine/network'
import { percent, percentsFor } from '../lib/percents'
import { CHECKPOINTS, GRID, LABEL } from '../layer2/practice'
import { useCheckpoints, type Checkpoint, type ImageSet } from '../lib/useCheckpoints'
import { fmt, thousands } from '../lib/format'
import { PixelImage } from '../components/PixelImage'
import { href } from '../routes'
import { AllKnobs } from './AllKnobs'
import { ErrorTable } from './ErrorTable'
import { ErrorRun } from './ErrorRun'
import { averageCurve, errorOf } from '../lib/error'
import { KNOB, KNOB_NAME, KNOB_RANGE, KNOB_ROUND } from './knob'
import { StepSize, TurnKnob } from './KnobLab'

export function Layer3() {
  const status = useCheckpoints(CHECKPOINTS, GRID)
  return (
    <main className="layer">
      <LayerHead
        n={3}
        name="With numbers"
        title="How does that help the network improve?"
        lede="Part 2 showed that after every forward pass, the weights get an update. This part opens up that update: how the network measures how wrong it was, and how it decides which way, and how far, to nudge each weight."
      />
      <QuickCheck
        before="Training is forward passes plus "
        after="."
        options={['more pictures', 'updates', 'new rules']}
        answer="updates"
        recap="Training is a loop: a forward pass, then an update that nudges every weight that played a part a tiny amount, so the right answer scores a little higher next time, then the next image. Part 2 left open which way to nudge each weight, and how far."
      />
      {status.kind === 'loading' && <p className="notice">Loading 70,000 handwritten digits…</p>}
      {status.kind === 'error' && (
        <p className="notice" role="alert">
          Couldn&rsquo;t start the network: {status.message}
        </p>
      )}
      {status.kind === 'ready' && (
        <Ready image={status.samples[LABEL]} grid={status.grid} practice={status.practice} checkpoints={status.checkpoints} errors={status.errors} />
      )}
    </main>
  )
}

function Ready({
  image,
  grid,
  practice,
  checkpoints,
  errors,
}: {
  image: Float32Array
  grid: ImageSet | null
  practice: ImageSet | null
  checkpoints: Checkpoint[]
  errors: number[]
}) {
  const random = useMemo(() => createNetwork(undefined, DEFAULT_SEED), [])
  const trained = checkpoints.length === CHECKPOINTS.length ? checkpoints.at(-1)!.network : null
  const midway = checkpoints.find((c) => c.round === KNOB_ROUND)?.network ?? null

  return (
    <>
      <Step n={1} title="How does it adjust the weights?">
        <UpdateBox />
      </Step>

      <Step n={2} title="Introducing the cost function">
        <ErrorStep random={random} trained={trained} image={image} grid={grid} />
      </Step>

      {midway && practice ? (
        <KnobSteps net={midway} set={practice} />
      ) : (
        <>
          <Step n={3} title="Which way to turn one weight">
            <Training errors={errors} />
          </Step>
          <Step n={4} title="How much should each nudge change the weight?">
            <Training errors={errors} />
          </Step>
        </>
      )}

      <Step n={5} title="All the weights at once">
        <p className="body">
          One weight was easy to plot. But every one of the {thousands(WEIGHT_COUNT)} weights has its own tilt, and the update nudges all of them
          downhill together, each by its own small amount, all in one nudge.
        </p>
        <p className="callout" style={{ margin: '12px 0 16px' }}>
          It&rsquo;s like walking downhill in thick fog. You can&rsquo;t see the valley, only feel the slope under your
          feet. So you take a small step downhill, feel again, and repeat. The network never sees the whole landscape of{' '}
          {thousands(WEIGHT_COUNT)} weights either: it only knows the tilt where it stands right now.
        </p>
        {midway && practice ? <AllKnobs net={midway} set={practice} /> : <Training errors={errors} />}
      </Step>

      <Step n={6} title="Repeat over thousands of images">
        <p className="body" style={{ marginBottom: 12 }}>
          Here is the error over one real training run, next to part 2&rsquo;s accuracy grid. Drag the slider to move
          through training on both.
        </p>
        {grid && checkpoints.length > 0 ? (
          <ErrorRun errors={errors} checkpoints={checkpoints} grid={grid} total={CHECKPOINTS.length} />
        ) : (
          <Training errors={errors} />
        )}
        <p className="body" style={{ marginTop: 12 }}>
          The line is <b>jagged</b> because each round&rsquo;s images pull the weights their own way: a nudge that suits these
          32 images can make the next 32 a little worse. But it <b>trends down</b>, because most of the pulls agree. What
          helps one 7 mostly helps other 7s, and the same goes for every digit. As the error falls, the grid turns green.
        </p>
      </Step>

      <div className="sec">
        <SayItCard
          before="Each update measures the error, then nudges every weight a little way "
          answer="downhill"
          after=", in the direction that makes the error smaller."
          accepts={(t) => /down|lower|smaller|less|reduc|decreas|opposite/i.test(t)}
          next={{
            label: 'Part 4: The backward pass',
            text: `Every weight has its own tilt, and here they were measured by turning weights one at a time. With ${thousands(WEIGHT_COUNT)} weights and thousands of images, that would take forever. Part 4 shows the backward pass: how the network finds every tilt at once, exactly.`,
          }}
        />
      </div>

      <div className="exits">
        <a className="btn sec" href={href('layer-2')}>
          Back to part 2
        </a>
        <a className="btn" href={href('layer-4')}>
          Go deeper: part 4
        </a>
      </div>
    </>
  )
}

function Training({ errors }: { errors: number[] }) {
  return (
    <p className="notice" style={{ padding: '24px 0' }}>
      Training a network in the background for this step: {thousands(errors.length * 32)} of 60,000 images practiced…
    </p>
  )
}

/** Step 1: part 2's loop, with the update opened into its two jobs. */
function UpdateBox() {
  return (
    <div>
      <p className="body">
        Here is part 2&rsquo;s loop again. This part zooms in on the middle box, <b>update</b>. It has two jobs.
      </p>
      <div
        className="ubox-row"
        aria-label="The training loop: forward pass, find how wrong it was, adjust weights to make it less wrong, then the next training image"
      >
        <b className="ubox-step">Forward pass</b>
        <span className="ubox-arrow" aria-hidden="true">
          →
        </span>
        <span>Find how wrong it was</span>
        <span className="ubox-arrow" aria-hidden="true">
          →
        </span>
        <span>Adjust weights to make it less wrong</span>
        <span className="ubox-arrow" aria-hidden="true">
          →
        </span>
        <b className="ubox-step">Next training image</b>
      </div>
    </div>
  )
}

const EXAMPLES = ['confident right', 'just guessing', 'confident wrong'] as const

/** Step 2: output bars next to target bars, for three examples. */
function ErrorStep({ random, trained, image, grid }: { random: Network; trained: Network | null; image: Float32Array; grid: ImageSet | null }) {
  const [pick, setPick] = useState<(typeof EXAMPLES)[number]>('just guessing')
  // The most confidently wrong digit in part 2's grid, once the trained network is ready.
  const wrong = useMemo(() => {
    if (!trained || !grid) return null
    let best: { x: Float32Array; label: number; conf: number } | null = null
    grid.images.forEach((x, k) => {
      const p = percentsFor(trained, x)
      const g = argmax(p)
      if (g !== grid.labels[k] && (!best || p[g] > best.conf)) best = { x, label: grid.labels[k], conf: p[g] }
    })
    return best as { x: Float32Array; label: number; conf: number } | null
  }, [trained, grid])

  const shown =
    pick === 'just guessing'
      ? { net: random, x: image, label: LABEL, what: `The ${LABEL}, through the random network from part 2.` }
      : pick === 'confident right' && trained
        ? { net: trained, x: image, label: LABEL, what: `The same ${LABEL}, through the network after a full pass of training.` }
        : wrong && trained
          ? { net: trained, x: wrong.x, label: wrong.label, what: `A ${wrong.label} from part 2’s grid that the trained network gets badly wrong.` }
          : null
  const pct = shown ? percentsFor(shown.net, shown.x) : null
  const err = pct && shown ? errorOf(pct, shown.label) : 0

  return (
    <div>
      <p className="body">
        We need to find out which weights to adjust and in which direction in order to make our guess more accurate. To do
        this we calculate the <b>cost function</b>. We take what we know as the right answer: 100% in the output node that
        it&rsquo;s supposed to be and 0% in every other output, and subtract what our guesses for each were. Each of these
        differences is squared so that every difference is positive and big gaps count much more than small ones. Then we
        add all of the differences together. The result is called the <b>cost</b>, and on this site we also call it the{' '}
        <b>error</b>: one number for how wrong the guess was.
      </p>
      <div className="chips" role="group" aria-label="Which example" style={{ margin: '12px 0' }}>
        {EXAMPLES.map((e) => (
          <button key={e} className="chip" aria-pressed={pick === e} onClick={() => setPick(e)} disabled={e !== 'just guessing' && !trained}>
            {e === 'confident right' ? 'A confident right answer' : e === 'just guessing' ? 'Just guessing' : 'A confident wrong answer'}
          </button>
        ))}
        {!trained && <span className="small">(the other two appear once the background training finishes)</span>}
      </div>
      {shown && pct && (
        <div className="err-row">
          <figure className="loop2-img">
            <PixelImage image={shown.x} size={96} label={`A ${shown.label}`} />
            <figcaption>
              right answer: <b>{shown.label}</b>
            </figcaption>
          </figure>
          <div style={{ minWidth: 0, flex: 1 }}>
            <p className="small" style={{ marginBottom: 6 }}>
              {shown.what} Its guess is {argmax(pct)} at {percent(pct[argmax(pct)])}.
            </p>
            <ErrorTable pct={pct} label={shown.label} />
          </div>
        </div>
      )}
      <p className="body" style={{ marginTop: 12 }} aria-live="polite">
        This one&rsquo;s error is <span className="mono">{fmt(err, 3)}</span>.{' '}
        {pick === 'confident right'
          ? 'A confident right answer has almost no error: every bar is right on its target.'
          : pick === 'just guessing'
            ? 'Spreading about 10% across every digit leaves a big gap on the right answer, so the error is high, around 0.9.'
            : 'A confident wrong answer has a lot: a near-100% gap on the wrong digit and another on the right one. The worst possible is 2.'}{' '}
        Unlike right versus wrong, the error moves a little with every nudge, so the network can tell whether a nudge
        helped.
      </p>
    </div>
  )
}

/** Steps 3 and 4 share the knob's curve. */
function KnobSteps({ net, set }: { net: Network; set: ImageSet }) {
  const curve = useMemo(() => averageCurve(net, set, KNOB, KNOB_RANGE[0], KNOB_RANGE[1], 121), [net, set])
  const l = net.layers[KNOB.layer]
  const w0 = l.weights[KNOB.to * l.inSize + KNOB.from]
  const [w, setW] = useState(w0)
  return (
    <>
      <Step n={3} title="Which way to turn one weight">
        <p className="body">
          Here is the same kind of hands-on weight as part 2, one weight between the hidden layers: {KNOB_NAME}. This time
          it&rsquo;s on a network partway through training, after {thousands(KNOB_ROUND * 32)} practice images, and the
          error is <b>averaged over 100 practice images</b>, because training cares about all of its images, not just one.
          As you drag the weight, the chart plots the error at every setting.
        </p>
        <div style={{ marginTop: 14 }}>
          <TurnKnob net={net} set={set} curve={curve} w0={w0} w={w} setW={setW} />
        </div>
        <p className="body" style={{ marginTop: 12 }}>
          The dashed blue line is the <b>tilt</b> (or <b>slope</b>) where the weight is set: how much the error changes when
          you turn the weight a little. <b>Downhill is the direction to nudge.</b> A steeper tilt means that weight matters more
          right now; a flat one means it barely matters. The numbers are small because one weight out of {thousands(WEIGHT_COUNT)} can only move
          the error a little.
        </p>
      </Step>

      <Step n={4} title="How much should each nudge change the weight?">
        <p className="body" style={{ marginBottom: 12 }}>
          Each nudge moves the weight downhill by its tilt times a number you choose. That number is the nudge size, called the{' '}
          <b>learning rate</b>. Pick one and take 12 nudges from where training left the weight.
        </p>
        <StepSize net={net} set={set} curve={curve} w0={w0} />
        <p className="body" style={{ marginTop: 12 }}>
          Small nudges crawl to the bottom. Big nudges jump past it and bounce back and forth. Huge nudges fly right off the
          curve. Picking a learning rate is a trade-off between getting there quickly and getting there at all. (These
          learning rates look big only because this one weight moves the error so little.)
        </p>
      </Step>
    </>
  )
}

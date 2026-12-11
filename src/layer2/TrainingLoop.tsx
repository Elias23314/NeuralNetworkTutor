// Part 2, step 4: the training loop on real training images. Forward pass → update → next image, from random weights.
import { useMemo, useState } from 'react'
import { WEIGHT_COUNT, argmax, type Network } from '../engine/network'
import { thousands } from '../lib/format'
import { PixelImage } from '../components/PixelImage'
import { percent, percentsFor } from '../lib/percents'
import { update } from './practice'

/** The order training images come in: the first training example of each digit, starting with a 7. */
const ORDER = [7, 2, 1, 0, 4, 9, 5, 6, 3, 8]

type Stage = 'forward' | 'update' | 'next'
const STAGES: [Stage, string][] = [
  ['forward', 'Forward pass'],
  ['update', 'Update'],
  ['next', 'Next image'],
]

export function TrainingLoop({ start, trainSamples }: { start: Network; trainSamples: Float32Array[] }) {
  const [net, setNet] = useState(start)
  const [i, setI] = useState(0)
  const [stage, setStage] = useState<Stage>('forward')
  const [rounds, setRounds] = useState(0)

  const digit = ORDER[i % ORDER.length]
  const image = trainSamples[digit]
  const pct = useMemo(() => percentsFor(net, image), [net, image])
  // The update for this image, worked out once so the "update" stage can show what it did.
  const c = useMemo(() => update(net, image, digit), [net, image, digit])
  const after = useMemo(() => percentsFor(c.network, image), [c, image])
  const guess = argmax(pct)
  const nextDigit = ORDER[(i + 1) % ORDER.length]

  const advance = () => {
    if (stage === 'forward') setStage('update')
    else if (stage === 'update') setStage('next')
    else {
      setNet(c.network)
      setI(i + 1)
      setRounds(rounds + 1)
      setStage('forward')
    }
  }

  return (
    <div>
      <div className="loop2-row">
        <figure className="loop2-img">
          <PixelImage image={image} size={112} label={`A training ${digit}`} />
          <figcaption>
            Training image {thousands(rounds + 1)}
            <br />
            <b>right answer: {digit}</b>
          </figcaption>
        </figure>

        <ol className="cycle" aria-label="The training loop">
          {STAGES.map(([s, name], n) => (
            <li key={s} className={s === stage ? 'on' : undefined} aria-current={s === stage ? 'step' : undefined}>
              <span className="cn">{n + 1}</span>
              {name}
            </li>
          ))}
          <li className="back" aria-hidden="true">
            ↺ back to 1
          </li>
        </ol>

        <div className="loop2-say" aria-live="polite">
          {stage === 'forward' && (
            <p className="body">
              <b>Forward pass.</b> The {digit} goes through the network, and the weights stay fixed during the trip. It
              gives {digit} <span className="mono">{percent(pct[digit])}</span> and guesses {guess} (
              <span className="mono">{percent(pct[guess])}</span>)
              {guess === digit ? '.' : ', which is wrong.'}
            </p>
          )}
          {stage === 'update' && (
            <p className="body">
              <b>Update.</b> The right answer is {digit}, so the weights are nudged a tiny amount in the direction that
              makes {digit} score higher. {thousands(c.grads.layers.reduce((n, l) => n + l.weights.filter((v) => v !== 0).length, 0))} of the {thousands(WEIGHT_COUNT)} weights move: every one that played a part
              in this pass. (A blank pixel or a silent node passed nothing on, so its weights stay put.) If this same{' '}
              {digit} went through again, it would now get <span className="mono">{percent(after[digit])}</span> instead
              of <span className="mono">{percent(pct[digit])}</span>.
            </p>
          )}
          {stage === 'next' && (
            <p className="body">
              <b>Next image.</b> A {nextDigit} goes in next, and the loop starts again with the updated weights. Real
              training goes around this loop thousands of times, once for every image.
            </p>
          )}
          <div className="btns" style={{ marginTop: 10 }}>
            <button className="btn sm" onClick={advance}>
              {stage === 'forward' ? 'Next: update the weights' : stage === 'update' ? 'Next: the next image' : `Next: forward pass of the ${nextDigit}`}
            </button>
            {rounds > 0 && (
              <button
                className="btn sec sm"
                onClick={() => {
                  setNet(start)
                  setI(0)
                  setRounds(0)
                  setStage('forward')
                }}
              >
                Start over
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

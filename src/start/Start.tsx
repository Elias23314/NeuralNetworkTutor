import { useMemo } from 'react'
import { PIXELS, WEIGHT_COUNT, createNetwork, forward } from '../engine/network'
import { thousands } from '../lib/format'
import { WholeNetwork } from '../layer1/WholeNetwork'
import { href, type Route } from '../routes'

interface Rung {
  n: string
  question: string
  name: string
  blurb: string
  route: Route
}

const RUNGS: Rung[] = [
  {
    n: '1',
    question: 'What is a neural network?',
    name: 'What it does',
    blurb: 'Start here. Follow a handwritten 7 as it becomes 784 numbers, flows through layers of nodes, and comes out as a guess.',
    route: 'layer-1',
  },
  {
    n: '2',
    question: 'What changes inside when it learns?',
    name: 'How it works',
    blurb: 'Part 1 shows practice turning a wrong guess into a right one. This slows down one round of practice to show what changes inside: its weights.',
    route: 'layer-2',
  },
  {
    n: '3',
    question: 'How does that help the network improve?',
    name: 'With numbers',
    blurb: 'Part 2 shows that an update follows every forward pass. This opens the update: how the network measures its error, and how it decides which way and how far to nudge each weight.',
    route: 'layer-3',
  },
  {
    n: '4',
    question: 'How does the network know what to change?',
    name: 'The backward pass',
    blurb: `Part 3 finds one weight’s tilt by testing it, which is far too slow for ${thousands(WEIGHT_COUNT)} weights. This shows the shortcut: blame passed back from the error, one layer at a time, gives every weight its tilt in one trip.`,
    route: 'layer-4',
  },
  {
    n: 'P',
    question: 'Can I train it myself?',
    name: 'Playground',
    blurb: 'Train the network yourself, then test it on your own handwriting.',
    route: 'playground',
  },
]

/** Questions to keep in mind while going through the parts. */
const QUESTIONS = [
  'Why can AI (neural networks) confuse two things that are drastically different?',
  'Why is the data we train a neural network on important?',
  'How can a machine learn when nobody tells it the rules?',
]

export function Start() {
  // Parts 1 and 2 define the words parts 3 and 4 use, so everyone starts at part 1.
  const recommended: Route = 'layer-1'

  return (
    <main className="layer start">
      <div className="hero">
        <div>
          <h1>How does a machine learn?</h1>
          <p className="lede">
            Let&rsquo;s dive into one of the core components of AI literacy: how machines learn. After going through this
            guided experience, you should be able to describe the basics of neural networks, and how they can train from data
            with minimal human input.
          </p>
          <div className="btns" style={{ marginTop: 32 }}>
            <a className="btn big" href={href('layer-1')}>
              Start with part 1 (no math)
            </a>
            <a className="lnk" href={href('playground')}>
              Skip to the playground
            </a>
          </div>
          <p className="small" style={{ marginTop: 14 }}>
            The playground works best after part 1.
          </p>
        </div>
        <HeroNetwork />
      </div>

      <h2>Three questions to keep in mind</h2>
      <div className="grid3">
        {QUESTIONS.map((q) => (
          <div className="panel question" key={q}>
            <div className="h3">{q}</div>
          </div>
        ))}
      </div>

      <div className="choose">
        <div>
          <h2>Choose how deep to go</h2>
          <p className="body intro">
            Every part follows the same network reading the same handwritten 7. Each one picks up where the last
            stopped and goes one level deeper, so take them in order. You can stop after any part and still have a
            complete picture at that depth.
          </p>
          <ol className="rungs">
            {RUNGS.map((r) => {
              const isRecommended = r.route === recommended
              return (
                <li className={`rungcard${isRecommended ? ' rec' : ''}`} key={r.n}>
                  <div className="num">{r.n}</div>
                  <div className="body-col">
                    <div className="row">
                      <span className="h3">{r.question}</span>
                    </div>
                    <div className="row">
                      <span className="name">{r.name}</span>
                    </div>
                    <p className="small">{r.blurb}</p>
                  </div>
                  <a className={`btn${isRecommended ? '' : ' sec sm'}`} href={href(r.route)}>
                    {isRecommended ? `Start ${r.n === 'P' ? 'the playground' : `part ${r.n}`}` : 'Open'}
                  </a>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </main>
  )
}

/** A picture of the network: its layers and connections, all in gray. Nothing runs, so it shows straight away. */
function HeroNetwork() {
  const { network, image, fwd } = useMemo(() => {
    const network = createNetwork()
    const image = new Float32Array(PIXELS)
    return { network, image, fwd: forward(network, image) }
  }, [])
  return (
    <div className="hero-net">
      <div className="panel hero-whole">
        <WholeNetwork image={image} network={network} fwd={fwd} pick={409} l2={0} pickOut={0} digit={0} plain />
      </div>
    </div>
  )
}

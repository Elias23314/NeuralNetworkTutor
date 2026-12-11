// Trains the network off the main thread for part 1 and the playground, and reports its state to the page.
import { Trainer } from '../engine/trainer'
import type { Command, Snapshot, Speed, TrainerReport } from './protocol'
import { loadForWorker } from './workerData'

const post = (report: TrainerReport) => self.postMessage(report)

/**
 * How long to train between reports, and how often to score the 10,000 test digits.
 * Scoring costs about as much as 100 rounds of practice, so it's frequent only early on,
 * where the accuracy curve changes fastest.
 */
const PACE: Record<Speed, { sliceMs: number; restMs: number; testEvery: (round: number) => number }> = {
  slow: { sliceMs: 0, restMs: 120, testEvery: () => 5 },
  normal: { sliceMs: 60, restMs: 0, testEvery: (r) => (r < 100 ? 10 : r < 400 ? 25 : 100) },
  fast: { sliceMs: 250, restMs: 0, testEvery: (r) => (r < 400 ? 50 : 250) },
}

let trainer: Trainer | null = null
let playing = false
let pending = 0
let speed: Speed = 'normal'
let running = false
let lastTestRound = 0
let testEvery: number | null = null
const queue: Command[] = []

function snapshot(t: Trainer): Snapshot {
  return {
    round: t.round,
    roundsPerPass: t.roundsPerPass,
    eta: t.eta,
    playing,
    pending,
    accuracyHistory: t.accuracyHistory,
    lastTest: t.lastTest,
    network: t.network,
    initialNetwork: t.initialNetwork,
  }
}

function report(t: Trainer) {
  post({ type: 'state', state: snapshot(t) })
}

function testNow(t: Trainer) {
  t.test()
  lastTestRound = t.round
}

/** Trains in short slices so commands (like Pause) are handled between them. */
async function run(t: Trainer) {
  if (running) return
  running = true
  while (playing || pending > 0) {
    const pace = PACE[speed]
    const start = performance.now()
    do {
      t.practiceOnce()
      if (pending > 0) pending--
      if (t.round - lastTestRound >= (testEvery ?? pace.testEvery(t.round))) testNow(t)
    } while ((playing || pending > 0) && performance.now() - start < pace.sliceMs)
    if (!playing && pending === 0 && lastTestRound !== t.round) testNow(t)
    report(t)
    await new Promise((resolve) => setTimeout(resolve, pace.restMs))
  }
  running = false
}

function handle(t: Trainer, cmd: Command) {
  switch (cmd.type) {
    case 'practice':
      pending += cmd.rounds
      break
    case 'play':
      playing = true
      break
    case 'pause':
      playing = false
      pending = 0
      break
    case 'reset':
      playing = false
      pending = 0
      t.reset()
      lastTestRound = 0
      break
    case 'setEta':
      t.eta = cmd.eta
      break
    case 'setSpeed':
      speed = cmd.speed
      break
    case 'setTestEvery':
      testEvery = cmd.rounds
      break
  }
  report(t)
  if (playing || pending > 0) void run(t)
}

self.onmessage = (event: MessageEvent<Command>) => {
  if (trainer) handle(trainer, event.data)
  else queue.push(event.data)
}

async function start() {
  const mnist = await loadForWorker(post)
  if (!mnist) return
  trainer = new Trainer(mnist)
  report(trainer)
  for (const cmd of queue.splice(0)) handle(trainer, cmd)
}

void start()

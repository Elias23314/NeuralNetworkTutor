// A training session: the network, the order it practices in, and (for the playground) its test scores so far.
// Plain TypeScript so it runs the same in a Web Worker and in tests.
import { BATCH_SIZE, DEFAULT_ETA, DEFAULT_SEED, cloneNetwork, createNetwork, trainStep, type Network, type Sample } from './network'
import { batchOrder, evaluate, toBatch, type Dataset, type Mnist } from './mnist'

export interface Point {
  round: number
  value: number
}

export interface TestResult {
  round: number
  /** Fraction of the 10,000 test digits read correctly. */
  accuracy: number
}

/** A network practicing on the training digits, one batch of 32 per round, in a seeded shuffled order. */
export class Practice {
  readonly seed: number
  readonly train: Dataset
  eta = DEFAULT_ETA
  network!: Network
  /** The network before any practice, for "before and after" views. */
  initialNetwork!: Network
  round = 0
  /** The shuffled batches of the pass `orderPass` refers to. */
  private order: number[][] = []
  private orderPass = -1

  constructor(train: Dataset, seed = DEFAULT_SEED) {
    this.train = train
    this.seed = seed
    this.restart()
  }

  /** Back to the starting network at round 0. */
  protected restart(): void {
    this.network = createNetwork(undefined, this.seed)
    this.initialNetwork = cloneNetwork(this.network)
    this.round = 0
  }

  /** Rounds per pass through the training examples. */
  get roundsPerPass(): number {
    return Math.ceil(this.train.count / BATCH_SIZE)
  }

  /** The batches of one pass. Each pass has its own order: pass p shuffles with seed + p. */
  private batchesFor(pass: number): number[][] {
    if (pass !== this.orderPass) {
      this.order = batchOrder(this.train.count, BATCH_SIZE, this.seed + pass)
      this.orderPass = pass
    }
    return this.order
  }

  /**
   * One round of practice: one batch of 32 examples. Returns the batch's loss before the update.
   * `before`, if given, sees the batch and the network just before the update.
   */
  practiceOnce(before?: (batch: Sample[], network: Network) => void): number {
    const pass = Math.floor(this.round / this.roundsPerPass)
    const batch = toBatch(this.train, this.batchesFor(pass)[this.round % this.roundsPerPass])
    before?.(batch, this.network)
    const step = trainStep(this.network, batch, this.eta)
    this.network = step.network
    this.round++
    return step.loss
  }
}

/** Practice plus scoring on the 10,000 test digits, for the pages that let learners train it themselves. */
export class Trainer extends Practice {
  readonly mnist: Mnist
  accuracyHistory: Point[] = []
  lastTest: TestResult | null = null

  constructor(mnist: Mnist, seed = DEFAULT_SEED) {
    super(mnist.train, seed)
    this.mnist = mnist
    this.reset()
  }

  /** Starts over from the same network, and scores it before any practice. */
  reset(): void {
    this.restart()
    this.accuracyHistory = []
    this.lastTest = null
    this.test()
  }

  /** Scores the network on all 10,000 test digits. */
  test(): TestResult {
    const result = { round: this.round, accuracy: evaluate(this.network, this.mnist.test).accuracy }
    this.lastTest = result
    const last = this.accuracyHistory.at(-1)
    if (last?.round === this.round) last.value = result.accuracy
    else this.accuracyHistory.push({ round: this.round, value: result.accuracy })
    return result
  }
}

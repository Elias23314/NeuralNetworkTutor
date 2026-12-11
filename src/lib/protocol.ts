// Messages between a page and its training workers. Part 1 and the playground use the trainer worker; parts 2 to 4
// use the checkpoints worker.
import type { Network } from '../engine/network'
import type { Point, TestResult } from '../engine/trainer'

export type Speed = 'slow' | 'normal' | 'fast'

/** Commands for the trainer worker. */
export type Command =
  | { type: 'practice'; rounds: number }
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'reset' }
  | { type: 'setEta'; eta: number }
  | { type: 'setSpeed'; speed: Speed }
  /** Score the test digits every `rounds` rounds instead of the speed's own pace. */
  | { type: 'setTestEvery'; rounds: number | null }

/**
 * The checkpoints worker's one request: train a fresh network for one straight run and report it at each of `rounds`
 * (for part 2's training slider). First reports the first `count` test digits as a grid, and the test digits at the
 * indices in `extra` (for a page that follows one particular digit).
 */
export interface CheckpointRequest {
  type: 'checkpoints'
  rounds: number[]
  count: number
  extra: number[]
}

export interface Snapshot {
  round: number
  roundsPerPass: number
  eta: number
  playing: boolean
  /** Rounds still to run for a queued practice. */
  pending: number
  accuracyHistory: Point[]
  lastTest: TestResult | null
  network: Network
  initialNetwork: Network
}

export interface ImageSet {
  images: Float32Array[]
  labels: number[]
}

/** What both workers report while they load the digits. */
export type LoadReport =
  | { type: 'loading' }
  /** samples[d]: the first test digit d; trainSamples[d]: the first training digit d. */
  | { type: 'ready'; samples: Float32Array[]; trainSamples: Float32Array[] }
  | { type: 'error'; message: string }

export type TrainerReport = LoadReport | { type: 'state'; state: Snapshot }

export type CheckpointReport =
  | LoadReport
  /**
   * The test digits a run scores, in order, and the same number of practice images from the start of the training
   * set (for averaging the error over practice images), and the test digits asked for in `extra`.
   */
  | { type: 'grid'; images: Float32Array[]; labels: number[]; train: ImageSet; extra: ImageSet }
  /**
   * The network after `round` rounds, which grid digits it reads correctly, and the error on each round's 32 practice
   * images (before that round's update) since the previous checkpoint.
   */
  | { type: 'checkpoint'; round: number; network: Network; correct: boolean[]; errors: number[] }

// The network at several points during one pass of practice, trained in the background for parts 2, 3 and 4.
import { useEffect, useState } from 'react'
import type { Network } from '../engine/network'
import type { CheckpointReport, CheckpointRequest, ImageSet } from './protocol'

export type { ImageSet } from './protocol'

export interface Checkpoint {
  round: number
  network: Network
  /** For each grid digit, whether this network reads it correctly. */
  correct: boolean[]
}

export type CheckpointStatus =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ready'
      /** samples[d]: the first test digit d; trainSamples[d]: the first training digit d. */
      samples: Float32Array[]
      trainSamples: Float32Array[]
      /** Test digits the network never practices on, with their right answers. */
      grid: ImageSet | null
      /** The same number of practice images, from the start of the training set. */
      practice: ImageSet | null
      /** The test digits asked for by index, in that order. */
      extra: ImageSet | null
      /** Arrive one at a time while the worker trains, in round order. */
      checkpoints: Checkpoint[]
      /** The error on each round's 32 practice images, before that round's update, as far as training has got. */
      errors: number[]
    }

/**
 * Finished runs, by request. The network and data are fixed (seed 7), so a run always gives the same result: once one
 * has finished, opening a page that asks for it again shows it straight away instead of training again.
 */
const finished = new Map<string, CheckpointStatus>()

/**
 * Starts a worker that trains one pass in the background and reports the network at each of `rounds`, along with
 * `count` test and practice images and the test digits at the indices in `extra`.
 */
export function useCheckpoints(rounds: number[], count: number, extra: number[] = []): CheckpointStatus {
  const key = `${rounds.join(',')}|${count}|${extra.join(',')}`
  const [status, setStatus] = useState<CheckpointStatus>(() => finished.get(key) ?? { kind: 'loading' })

  useEffect(() => {
    // A finished run was already put in the state when the page opened.
    if (finished.has(key)) return
    const [roundsPart, countPart, extraPart] = key.split('|')
    const request: CheckpointRequest = {
      type: 'checkpoints',
      rounds: roundsPart.split(',').map(Number),
      count: Number(countPart),
      extra: extraPart ? extraPart.split(',').map(Number) : [],
    }
    let current: CheckpointStatus = { kind: 'loading' }
    const update = (next: CheckpointStatus) => {
      current = next
      setStatus(next)
    }

    const w = new Worker(new URL('./checkpoints.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (event: MessageEvent<CheckpointReport>) => {
      const report = event.data
      if (report.type === 'error') update({ kind: 'error', message: report.message })
      else if (report.type === 'ready')
        update({ kind: 'ready', samples: report.samples, trainSamples: report.trainSamples, grid: null, practice: null, extra: null, checkpoints: [], errors: [] })
      else if (current.kind !== 'ready') return
      else if (report.type === 'grid')
        update({ ...current, grid: { images: report.images, labels: report.labels }, practice: report.train, extra: report.extra })
      else if (report.type === 'checkpoint') {
        const checkpoints = [...current.checkpoints, { round: report.round, network: report.network, correct: report.correct }]
        update({ ...current, checkpoints, errors: [...current.errors, ...report.errors] })
        if (checkpoints.length === request.rounds.length) finished.set(key, current)
      }
    }
    w.onerror = (event) => update({ kind: 'error', message: event.message || 'The training worker failed' })
    w.postMessage(request)
    return () => w.terminate()
  }, [key])

  return status
}

// What both training workers do first: load the digits and tell the page which sample digits it can show.
import { DIGITS } from '../engine/network'
import { getSample, loadMnist, type Dataset, type Mnist } from '../engine/mnist'
import type { LoadReport } from './protocol'

/** The first example of each digit, for pages to show or replay. */
const firstOfEach = (data: Dataset) => Array.from({ length: DIGITS }, (_, d) => getSample(data, data.labels.indexOf(d)).x)

/** Loads the digits, reporting progress with `post`. Resolves to null (after reporting the error) if loading fails. */
export async function loadForWorker(post: (report: LoadReport) => void): Promise<Mnist | null> {
  post({ type: 'loading' })
  try {
    const mnist = await loadMnist()
    post({ type: 'ready', samples: firstOfEach(mnist.test), trainSamples: firstOfEach(mnist.train) })
    return mnist
  } catch (error) {
    post({ type: 'error', message: error instanceof Error ? error.message : String(error) })
    return null
  }
}

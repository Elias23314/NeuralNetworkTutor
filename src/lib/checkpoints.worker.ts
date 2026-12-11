// Trains one network straight through for parts 2 to 4 (no pacing or scoring), reporting it at each checkpoint.
import { getSample, type Mnist } from '../engine/mnist'
import { argmax, forward } from '../engine/network'
import { Practice } from '../engine/trainer'
import { errorFor } from './error'
import type { CheckpointReport, CheckpointRequest, ImageSet } from './protocol'
import { loadForWorker } from './workerData'

const post = (report: CheckpointReport) => self.postMessage(report)

const imageSet = (samples: { x: Float32Array; label: number }[]): ImageSet => ({
  images: samples.map((s) => s.x),
  labels: samples.map((s) => s.label),
})

async function checkpoints(mnist: Mnist, { rounds, count, extra }: CheckpointRequest) {
  const grid = Array.from({ length: count }, (_, k) => getSample(mnist.test, k))
  const practice = Array.from({ length: count }, (_, k) => getSample(mnist.train, k))
  const picked = extra.map((k) => getSample(mnist.test, k))
  post({ type: 'grid', ...imageSet(grid), train: imageSet(practice), extra: imageSet(picked) })
  const t = new Practice(mnist.train)
  let sliceStart = performance.now()
  let errors: number[] = []
  for (const target of [...rounds].sort((a, b) => a - b)) {
    while (t.round < target) {
      // Part 3's error on this round's 32 practice images, measured before the update they cause.
      t.practiceOnce((batch, network) => {
        let e = 0
        for (const s of batch) e += errorFor(network, s.x, s.label)
        errors.push(e / batch.length)
      })
      // Yield now and then so the worker stays responsive.
      if (performance.now() - sliceStart > 40) {
        await new Promise((resolve) => setTimeout(resolve, 0))
        sliceStart = performance.now()
      }
    }
    const correct = grid.map((s) => argmax(forward(t.network, s.x).yHat) === s.label)
    post({ type: 'checkpoint', round: t.round, network: t.network, correct, errors })
    errors = []
  }
}

let mnist: Mnist | null = null
const queue: CheckpointRequest[] = []

self.onmessage = (event: MessageEvent<CheckpointRequest>) => {
  if (mnist) void checkpoints(mnist, event.data)
  else queue.push(event.data)
}

async function start() {
  mnist = await loadForWorker(post)
  if (mnist) for (const request of queue.splice(0)) void checkpoints(mnist, request)
}

void start()

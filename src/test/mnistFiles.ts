/// <reference types="node" />
// For the tests that train on the real digits: the MNIST files in public/mnist, read from disk.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { DIGITS } from '../engine/network'
import { loadMnist, type Dataset, type Mnist } from '../engine/mnist'

const dir = fileURLToPath(new URL('../../public/mnist/', import.meta.url))

/** Loads the 60,000 training and 10,000 test digits from public/mnist. */
export const loadMnistFromDisk = (): Promise<Mnist> =>
  loadMnist(async (name) => {
    const buf = await readFile(dir + name)
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
  })

/** How many examples of each digit. */
export function labelCounts(data: Dataset): number[] {
  const counts = new Array<number>(DIGITS).fill(0)
  for (const label of data.labels) counts[label]++
  return counts
}

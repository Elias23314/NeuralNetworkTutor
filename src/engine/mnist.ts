// MNIST data: parsing the IDX files, drawing batches, and scoring the network on a test set.
import { DIGITS, IMAGE_SIDE, PIXELS, argmax, createRng, forward, type Network, type Sample } from './network'

/**
 * Images stored back to back as the bytes in the file (0 white to 255 black), a quarter of the memory floats would
 * take. `getSample` scales a pixel to [0, 1] when it is read.
 */
export interface Dataset {
  count: number
  images: Uint8Array
  labels: Uint8Array
}

/** Each byte's value in [0, 1], rounded to a 32-bit float, so every pixel reads exactly as it always has. */
const BYTE_TO_INK = Float32Array.from({ length: 256 }, (_, b) => b / 255)

const IMAGES_MAGIC = 0x00000803
const LABELS_MAGIC = 0x00000801

/** Parses an IDX3 image file (e.g. train-images-idx3-ubyte) into its pixel bytes, without copying them. */
export function parseImages(buffer: ArrayBuffer): Uint8Array {
  const view = new DataView(buffer)
  if (view.getUint32(0) !== IMAGES_MAGIC) throw new Error('Not an IDX image file')
  const count = view.getUint32(4)
  const rows = view.getUint32(8)
  const cols = view.getUint32(12)
  if (rows !== IMAGE_SIDE || cols !== IMAGE_SIDE) throw new Error(`Expected 28 × 28 images, got ${rows} × ${cols}`)
  return new Uint8Array(buffer, 16, count * PIXELS)
}

/** Parses an IDX1 label file (e.g. train-labels-idx1-ubyte). */
export function parseLabels(buffer: ArrayBuffer): Uint8Array {
  const view = new DataView(buffer)
  if (view.getUint32(0) !== LABELS_MAGIC) throw new Error('Not an IDX label file')
  return new Uint8Array(buffer, 8, view.getUint32(4)).slice()
}

export function createDataset(images: Uint8Array, labels: Uint8Array): Dataset {
  if (images.length !== labels.length * PIXELS) {
    throw new Error(`${labels.length} labels but ${images.length / PIXELS} images`)
  }
  return { count: labels.length, images, labels }
}

const MNIST_FILES = {
  trainImages: 'train-images-idx3-ubyte.gz',
  trainLabels: 'train-labels-idx1-ubyte.gz',
  testImages: 't10k-images-idx3-ubyte.gz',
  testLabels: 't10k-labels-idx1-ubyte.gz',
} as const

/** Gunzips if the bytes are still gzipped (some servers decompress .gz on the way). */
export async function gunzipIfNeeded(bytes: ArrayBuffer): Promise<ArrayBuffer> {
  const head = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength))
  if (head[0] !== 0x1f || head[1] !== 0x8b) return bytes
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}

export interface Mnist {
  train: Dataset
  test: Dataset
}

/** Reads one file's raw bytes by name. */
export type FetchBytes = (name: string) => Promise<ArrayBuffer>

const fetchFromPublic: FetchBytes = async (name) => {
  const response = await fetch(`${import.meta.env.BASE_URL}mnist/${name}`)
  if (!response.ok) throw new Error(`Could not load ${name}: ${response.status}`)
  return response.arrayBuffer()
}

/** Loads the 60,000 training and 10,000 test digits (from public/mnist by default). */
export async function loadMnist(fetchBytes: FetchBytes = fetchFromPublic): Promise<Mnist> {
  const read = async (name: string) => gunzipIfNeeded(await fetchBytes(name))
  const [trainImages, trainLabels, testImages, testLabels] = await Promise.all([
    read(MNIST_FILES.trainImages),
    read(MNIST_FILES.trainLabels),
    read(MNIST_FILES.testImages),
    read(MNIST_FILES.testLabels),
  ])
  return {
    train: createDataset(parseImages(trainImages), parseLabels(trainLabels)),
    test: createDataset(parseImages(testImages), parseLabels(testLabels)),
  }
}

/** One example: its pixels scaled to [0, 1] in a new array, and its label. */
export function getSample(data: Dataset, index: number): { x: Float32Array; label: number } {
  const bytes = data.images.subarray(index * PIXELS, (index + 1) * PIXELS)
  const x = new Float32Array(PIXELS)
  for (let k = 0; k < PIXELS; k++) x[k] = BYTE_TO_INK[bytes[k]]
  return { x, label: data.labels[index] }
}

/** A shuffled order of the dataset, split into batches. One pass = one epoch. */
export function batchOrder(count: number, batchSize: number, seed: number): number[][] {
  const order = Array.from({ length: count }, (_, k) => k)
  const rand = createRng(seed)
  for (let k = count - 1; k > 0; k--) {
    const swap = Math.floor(rand() * (k + 1))
    ;[order[k], order[swap]] = [order[swap], order[k]]
  }
  const batches: number[][] = []
  for (let start = 0; start < count; start += batchSize) batches.push(order.slice(start, start + batchSize))
  return batches
}

export const toBatch = (data: Dataset, indices: readonly number[]): Sample[] =>
  indices.map((k) => getSample(data, k))

export interface Evaluation {
  /** Fraction of all examples read correctly. */
  accuracy: number
  /** Fraction read correctly for each true digit. */
  perDigit: number[]
  /** confusion[actual][predicted] counts. */
  confusion: number[][]
}

export function evaluate(net: Network, data: Dataset): Evaluation {
  const confusion = Array.from({ length: DIGITS }, () => new Array<number>(DIGITS).fill(0))
  let correct = 0
  for (let k = 0; k < data.count; k++) {
    const { x, label } = getSample(data, k)
    const guess = argmax(forward(net, x).yHat)
    confusion[label][guess]++
    if (guess === label) correct++
  }
  const perDigit = confusion.map((row, d) => {
    const total = row.reduce((a, b) => a + b, 0)
    return total === 0 ? 0 : row[d] / total
  })
  return { accuracy: data.count === 0 ? 0 : correct / data.count, perDigit, confusion }
}

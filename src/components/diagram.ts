// Drawing helpers shared by the network diagrams in parts 1, 2 and 4.
import { PIXELS } from '../engine/network'

/** The color of a connection drawn faintly in the background. */
export const FAINT = '#EAEAEE'

/** A pixel's gray, from white paper (0) to full ink (1). */
export const ink = (v: number) => {
  const s = 255 - Math.round(v * 255)
  return `rgb(${s},${s},${s})`
}

/** A node's fill, from light gray (barely active) to near-black (very active), for t in [0, 1]. */
export const shade = (t: number) => {
  const a = [0xd6, 0xd8, 0xdc]
  const b = [0x1f, 0x23, 0x28]
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, t))).join(',')})`
}

/** One row of a diagram's input column: an input, or a gap standing for the inputs skipped. */
type Row = { kind: 'input'; k: number } | { kind: 'gap'; skipped: number }

/** Which inputs to draw: the first two, the picked one and its neighbors, the last two, with gaps between. */
export function inputRows(pick: number): Row[] {
  const wanted = new Set<number>([0, 1, PIXELS - 2, PIXELS - 1])
  for (let d = -2; d <= 2; d++) if (pick + d >= 0 && pick + d < PIXELS) wanted.add(pick + d)
  const ks = [...wanted].sort((a, b) => a - b)
  const rows: Row[] = []
  ks.forEach((k, i) => {
    if (i > 0 && k - ks[i - 1] > 1) rows.push({ kind: 'gap', skipped: k - ks[i - 1] - 1 })
    rows.push({ kind: 'input', k })
  })
  return rows
}

/** The input column of a diagram `height` tall: which inputs to draw, and the height of each row. */
export function inputColumn(pick: number, height: number): { rows: Row[]; y: (i: number) => number } {
  const rows = inputRows(pick)
  const step = Math.min(34, (height - 50) / rows.length)
  return { rows, y: (i) => 30 + step * i }
}

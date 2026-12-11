// Part 3, step 6: the error over a whole training run, next to part 2's accuracy grid, on one slider.
import { useState } from 'react'
import { fmt, thousands } from '../lib/format'
import { TaskGrid } from '../layer2/WhyBetter'
import type { Checkpoint, ImageSet } from '../lib/useCheckpoints'

const W = 560
const H = 300
const PAD = { l: 48, r: 30, t: 16, b: 44 }
const WINDOW = 50

export function ErrorRun({ errors, checkpoints, grid, total }: { errors: number[]; checkpoints: Checkpoint[]; grid: ImageSet; total: number }) {
  const [idx, setIdx] = useState(0)
  const i = Math.min(idx, checkpoints.length - 1)
  const at = checkpoints[i]?.round ?? 0
  const rounds = 1875
  const yMax = Math.max(1, ...errors.slice(0, 50))
  const sx = (r: number) => PAD.l + ((W - PAD.l - PAD.r) * r) / rounds
  const sy = (e: number) => H - PAD.b - ((H - PAD.t - PAD.b) * Math.min(e, yMax)) / yMax
  // The trend: an average over the last 50 rounds.
  const smooth = errors.map((_, r) => {
    const s = errors.slice(Math.max(0, r - WINDOW + 1), r + 1)
    return s.reduce((a, b) => a + b, 0) / s.length
  })
  // Draw at most about 600 points per line.
  const step = Math.max(1, Math.floor(errors.length / 600))
  const pts = (vals: number[]) => {
    const out: string[] = []
    for (let r = 0; r < vals.length; r += step) out.push(`${sx(r).toFixed(1)},${sy(vals[r]).toFixed(1)}`)
    if (vals.length) out.push(`${sx(vals.length - 1).toFixed(1)},${sy(vals[vals.length - 1]).toFixed(1)}`)
    return out.join(' ')
  }

  return (
    <div className="grid2" style={{ alignItems: 'start' }}>
      <div className="panel chart" style={{ padding: 16 }}>
        <div className="sub" style={{ marginBottom: 6 }}>
          Error on each round&rsquo;s 32 practice images
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The error over one pass of training: it starts near ${fmt(errors[0] ?? 0, 2)} and trends down, jagged from round to round.`}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={W - PAD.r} y1={sy(f * yMax)} y2={sy(f * yMax)} stroke="var(--track)" />
              <text x={PAD.l - 8} y={sy(f * yMax) + 4} fontSize={11.5} fill="var(--muted)" textAnchor="end">
                {fmt(f * yMax, 2)}
              </text>
            </g>
          ))}
          {[0, 15_000, 30_000, 45_000, 60_000].map((n) => (
            <text key={n} x={sx(n / 32)} y={H - PAD.b + 18} fontSize={11.5} fill="var(--muted)" textAnchor="middle">
              {thousands(n)}
            </text>
          ))}
          <text x={(PAD.l + W - PAD.r) / 2} y={H - 6} fontSize={12} fill="var(--muted)" textAnchor="middle">
            Images practiced
          </text>
          <polyline points={pts(errors)} fill="none" stroke="#b9bcc1" strokeWidth={1} />
          <polyline points={pts(smooth)} fill="none" stroke="var(--ink)" strokeWidth={2.4} strokeLinejoin="round" />
          <line x1={sx(at)} x2={sx(at)} y1={PAD.t} y2={H - PAD.b} stroke="#15803d" strokeWidth={2} strokeDasharray="5 3" />
        </svg>
      </div>
      <TaskGrid grid={grid} checkpoints={checkpoints} total={total} idx={idx} setIdx={setIdx} />
    </div>
  )
}

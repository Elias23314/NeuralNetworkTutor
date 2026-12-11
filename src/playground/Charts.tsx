import type { Point } from '../engine/trainer'
import { thousands } from '../lib/format'

const W = 332
const H = 220
const L = 58
const R = 308
const T = 18
const B = 176

interface LineChartProps {
  points: Point[]
  yTicks: number[]
  yLabel: string
  formatY: (v: number) => string
  /** Map a value to 0–1 on the y axis. */
  scaleY: (v: number) => number
  roundsPerPass: number
  ariaLabel: string
}

function niceRoundTicks(maxRound: number): number[] {
  const steps = [100, 300, 900, 1_800, 3_600, 9_000, 18_000]
  const end = steps.find((s) => s >= maxRound) ?? maxRound
  return [0, end / 2, end]
}

function LineChart({ points, yTicks, yLabel, formatY, scaleY, roundsPerPass, ariaLabel }: LineChartProps) {
  const last = points.at(-1)?.round ?? 0
  const xTicks = niceRoundTicks(Math.max(last, Math.min(roundsPerPass, 100)))
  const xMax = xTicks[2]
  const x = (round: number) => L + ((R - L) * round) / xMax
  const y = (v: number) => B - (B - T) * Math.min(1, Math.max(0, scaleY(v)))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={L} y1={y(t)} x2={R} y2={y(t)} stroke="var(--track)" />
          <text x={48} y={y(t) + 4} fontSize={12} fill="var(--muted)" textAnchor="end">
            {formatY(t)}
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <text key={t} x={x(t)} y={196} fontSize={12} fill="var(--muted)" textAnchor="middle">
          {thousands(t)}
        </text>
      ))}
      {points.length > 1 && (
        <polyline
          points={points.map((p) => `${x(p.round).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2.3}
          strokeLinejoin="round"
        />
      )}
      {points.length === 1 && <circle cx={x(points[0].round)} cy={y(points[0].value)} r={3} fill="var(--ink)" />}
      <text x={183} y={214} fontSize={12} fill="var(--muted)" textAnchor="middle">
        Practice rounds
      </text>
      <text x={14} y={97} fontSize={12} fill="var(--muted)" textAnchor="middle" transform="rotate(-90 14 97)">
        {yLabel}
      </text>
    </svg>
  )
}

/** Percent of the 10,000 test digits right, over practice rounds. */
export function AccuracyChart({ points, roundsPerPass }: { points: Point[]; roundsPerPass: number }) {
  const latest = points.at(-1)
  return (
    <LineChart
      points={points}
      yTicks={[0, 0.5, 1]}
      yLabel="Percent right"
      formatY={(v) => `${v * 100}%`}
      scaleY={(v) => v}
      roundsPerPass={roundsPerPass}
      ariaLabel={`Percent of test digits right over practice rounds${latest ? `, now ${(latest.value * 100).toFixed(1)}%` : ""}`}
    />
  )
}

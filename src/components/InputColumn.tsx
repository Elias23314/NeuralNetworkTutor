// The input column parts 1's steps 2 and 3 draw: a few of the 784 inputs, with gaps for the rest, the picked one ringed.
import { fmt, thousands } from '../lib/format'
import { ink, type inputColumn } from './diagram'

export function InputColumn({
  x,
  column: { rows, y },
  image,
  pick,
  values,
}: {
  x: number
  column: ReturnType<typeof inputColumn>
  image: ArrayLike<number>
  pick: number
  /** Label each input with its value as well as its number. */
  values: boolean
}) {
  return (
    <>
      {rows.map((r, i) =>
        r.kind === 'gap' ? (
          <text key={`g${i}`} x={x - 18} y={y(i) + 4} fontSize={12} fill="var(--muted)" textAnchor="end">
            ⋮ {thousands(r.skipped)} more
          </text>
        ) : (
          <g key={`in${r.k}`}>
            <circle
              cx={x}
              cy={y(i)}
              r={r.k === pick ? 11 : 9}
              fill={ink(image[r.k])}
              stroke={r.k === pick ? 'var(--excite)' : '#8E949C'}
              strokeWidth={r.k === pick ? 2.5 : 1.2}
            />
            <text
              x={x - 18}
              y={y(i) + 4}
              fontSize={12}
              textAnchor="end"
              fontFamily="var(--mono)"
              fontWeight={r.k === pick ? 600 : 400}
              fill={r.k === pick ? 'var(--excite)' : 'var(--ink-3)'}
            >
              {values ? (
                <>
                  #{thousands(r.k + 1)} = {fmt(image[r.k], 2)}
                </>
              ) : (
                <>#{thousands(r.k + 1)}</>
              )}
            </text>
          </g>
        ),
      )}
    </>
  )
}

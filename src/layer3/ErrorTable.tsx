// Part 3, step 2: for each digit, what the network guessed, what it was supposed to be, and the gap between them.
import { fmt } from '../lib/format'
import { percent } from '../lib/percents'

/** A gap in percentage points, with its sign: +89.6%, −10.9%, or 0%. */
const gapText = (g: number) => (Math.abs(g) < 0.0005 ? '0%' : `${g > 0 ? '+' : '−'}${(Math.abs(g) * 100).toFixed(1)}%`)

export function ErrorTable({ pct, label }: { pct: number[]; label: number }) {
  const rows = pct.map((p, k) => {
    const target = k === label ? 1 : 0
    return { k, p, target, gap: target - p }
  })
  const cost = rows.reduce((s, r) => s + r.gap * r.gap, 0)
  return (
    <table className="gaptab">
      <thead>
        <tr>
          <th>Digit</th>
          <th>Guessed</th>
          <th>Supposed to be</th>
          <th>Gap</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ k, p, target, gap }) => (
          <tr key={k} className={k === label ? 'answer' : undefined}>
            <td className="mono">{k}</td>
            <td className="mono">{percent(p)}</td>
            <td className="mono">{target * 100}%</td>
            <td className="mono">{gapText(gap)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={3}>Cost: the gaps squared, added up</td>
          <td className="mono">{fmt(cost, 3)}</td>
        </tr>
      </tfoot>
    </table>
  )
}

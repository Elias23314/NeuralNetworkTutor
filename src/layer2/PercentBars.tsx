// The ten percentages as bars, with the right answer and the guess marked, and optionally where each bar started.
import { argmax } from '../engine/network'
import { percent } from '../lib/percents'

export function PercentBars({ pct, answer, before }: { pct: number[]; answer: number; before?: number[] }) {
  const guess = argmax(pct)
  return (
    <div className="pbars" role="list" aria-label="Its ten percentages">
      {pct.map((p, k) => {
        const delta = before ? p - before[k] : 0
        return (
          <div key={k} role="listitem" className={`pbar${k === answer ? ' answer' : ''}${k === guess ? ' guess' : ''}`}>
            <span className="dg mono">{k}</span>
            <span className="tr">
              {before && <b style={{ width: `${(before[k] * 100).toFixed(2)}%` }} />}
              <i style={{ width: `${(p * 100).toFixed(2)}%` }} />
            </span>
            <span className="pv mono">{percent(p)}</span>
            <span className="nt">
              {k === answer && k === guess ? 'right answer · guess' : k === answer ? 'right answer' : k === guess ? 'guess' : ''}
              {before && Math.abs(delta) >= 0.0005 && (
                <span className={delta > 0 ? 'up' : 'down'}>
                  {' '}
                  {delta > 0 ? '+' : '−'}
                  {(Math.abs(delta) * 100).toFixed(1)}
                </span>
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}

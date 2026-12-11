import { href, type Route } from '../routes'

const RUNGS: { title: string; n?: number; route: Route }[] = [
  { title: 'Start here', route: 'start' },
  { n: 1, title: 'What it does', route: 'layer-1' },
  { n: 2, title: 'How it works', route: 'layer-2' },
  { n: 3, title: 'With numbers', route: 'layer-3' },
  { n: 4, title: 'The backward pass', route: 'layer-4' },
  { title: 'Playground', route: 'playground' },
]

/** The depth ladder: every part, in order, with the current page marked. */
export function TopBar({ current }: { current: Route }) {
  return (
    <header className="topbar">
      <a className="brand" href={href('start')}>
        <b>How a machine learns</b>
        <span>A neural network tutor</span>
      </a>
      <nav className="ladder" aria-label="Depth">
        {RUNGS.map((r, i) => {
          const isCurrent = r.route === current
          return (
            <div key={r.title} style={{ display: 'flex', alignItems: 'center' }}>
              {i > 0 && <div className="rail" />}
              <a className={`rung${isCurrent ? ' cur' : ''}`} href={href(r.route)} aria-current={isCurrent ? 'page' : undefined}>
                <div className="rt">
                  {r.n && <span className="n">{r.n}</span>}
                  {r.title}
                </div>
              </a>
            </div>
          )
        })}
      </nav>
    </header>
  )
}

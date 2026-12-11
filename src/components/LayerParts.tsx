// Pieces every part page shares: the heading, the brain comparison, the one-sentence summary and the quick check.
import { useId, useState, type ReactNode } from 'react'

export function LayerHead({ n, name, title, lede }: { n: number; name: string; title: string; lede: string }) {
  return (
    <div className="head">
      <div>
        <div className="where">
          <div className="num">{n}</div>
          <div className="name">{name}</div>
        </div>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
      </div>
    </div>
  )
}

/** One numbered step of a part page: a panel with its title, and `aside` (such as a switch) beside the title. */
export function Step({ n, title, aside, children }: { n: number; title: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className={`panel${n > 1 ? ' sec' : ''}`}>
      <div className="ptitle" style={{ flexWrap: 'wrap' }}>
        <span className="h3">
          <span className="fnum-lg">{n}</span> {title}
        </span>
        {aside}
      </div>
      {children}
    </div>
  )
}

export function BrainTable({
  topic,
  rows,
  so,
}: {
  topic: string
  rows: [ReactNode, ReactNode, ReactNode][]
  so: ReactNode
}) {
  return (
    <div className="brain">
      <div className="bh">
        <span className="h3">Is it like a brain? {topic}</span>
      </div>
      <div className="brain-scroll">
        <table>
          <thead>
            <tr>
              <th style={{ width: '27%' }}>In this network</th>
              <th style={{ width: '27%' }}>In the brain</th>
              <th>Where it breaks</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ))}
            <tr className="so">
              <td colSpan={3}>{so}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** What the next layer is about, shown once the sentence is checked. */
interface NextUp {
  /** "Layer 2: How it works" */
  label: string
  text: ReactNode
}

/**
 * "Say it in one sentence": fill in the blank, then compare with the model sentence, which sums up
 * the whole layer. Once checked, `next` introduces how the next layer builds on it.
 * `accepts` decides whether an answer counts as matching.
 */
export function SayItCard({
  before,
  after,
  answer,
  accepts,
  next,
}: {
  before: string
  after: string
  answer: string
  accepts: (text: string) => boolean
  next?: NextUp
}) {
  const [text, setText] = useState('')
  const [checked, setChecked] = useState<null | boolean>(null)
  const id = useId()
  const model = `${before}${answer}${after}`
  return (
    <form
      className="repack"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) setChecked(accepts(text.trim()))
      }}
    >
      <label className="k" htmlFor={id}>
        Say it in one sentence
      </label>
      <div className="qq">
        {before}
        <input
          id={id}
          className="blank"
          value={text}
          placeholder="type a word"
          autoComplete="off"
          onChange={(e) => {
            setText(e.target.value)
            setChecked(null)
          }}
        />
        {after}
      </div>
      {checked === null && (
        <button className="btn sec sm" style={{ alignSelf: 'flex-start' }} disabled={!text.trim()}>
          Check
        </button>
      )}
      {checked !== null && (
        <div className="model" aria-live="polite">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="8" fill="#fff" />
            {checked ? (
              <path d="M4.5 8.2l2.3 2.3 4.7-4.9" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" />
            )}
          </svg>
          {checked ? 'Matches the model sentence: ' : 'Compare with the model sentence: '}“{model}”
        </div>
      )}
      {checked !== null && next && (
        <div className="next-up">
          <span className="k">Up next · {next.label}</span>
          <p>{next.text}</p>
        </div>
      )}
    </form>
  )
}

/**
 * "Quick check from the last part": recall one word from the previous part's sentence. Answering it
 * (or missing twice) reveals `recap`, what the earlier parts established, so the recap can't give the
 * answer away beforehand.
 */
export function QuickCheck({
  before,
  after,
  options,
  answer,
  recap,
}: {
  before: string
  after: string
  options: string[]
  answer: string
  recap: string
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [misses, setMisses] = useState(0)
  const right = picked === answer
  const revealed = right || misses >= 2
  return (
    <div className="retr" role="group" aria-label="Quick check from the last part">
      <span className="k">Quick check from the last part</span>
      <span>
        {before}___{after}
      </span>
      <div className="chips">
        {options.map((o) => (
          <button
            key={o}
            className={`chip${picked === o && right ? ' right' : ''}`}
            aria-pressed={picked === o}
            disabled={right}
            onClick={() => {
              setPicked(o)
              if (o !== answer && o !== picked) setMisses((m) => m + 1)
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <span className="small" aria-live="polite">
        {picked === null || revealed ? '' : 'Not quite. Try another.'}
      </span>
      {revealed && (
        <p className="retr-recap" aria-live="polite">
          {right ? <RightIcon /> : null}
          <span>
            <b>{right ? 'Right.' : `It was “${answer}”.`} So far:</b> {recap}
          </span>
        </p>
      )}
    </div>
  )
}

function RightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="var(--ink)" />
      <path d="M4.5 8.2l2.3 2.3 4.7-4.9" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

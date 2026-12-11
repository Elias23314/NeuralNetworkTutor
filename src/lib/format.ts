// The number formatting every page shares.

/** A number with a fixed count of decimals, and a real minus sign. */
export const fmt = (v: number, digits = 3) => {
  const s = v.toFixed(digits)
  return s.startsWith('-') ? `−${s.slice(1)}` : s
}

/** A number with its sign: +0.86, −0.04, or 0.00 when it rounds to zero. */
export const signed = (v: number, digits = 3) =>
  Math.abs(v) < 0.5 * 10 ** -digits ? fmt(0, digits) : v > 0 ? `+${fmt(v, digits)}` : fmt(v, digits)

export const thousands = (v: number) => v.toLocaleString('en-US')

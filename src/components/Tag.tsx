/**
 * A diagram label on a white tag, so the lines behind it don't run through the text. Right-aligned at x, or
 * left-aligned with `start`. Width is estimated from the character count (12px monospace is about 7.2px a character).
 */
export function Tag({
  x,
  y,
  text,
  fill,
  bold = false,
  start = false,
}: {
  x: number
  y: number
  text: string
  fill: string
  bold?: boolean
  start?: boolean
}) {
  const w = text.length * 7.3 + 6
  return (
    <g>
      <rect x={start ? x - 3 : x - w + 3} y={y - 8} width={w} height={16} rx={3} fill="#fff" fillOpacity={0.94} />
      <text x={x} y={y + 4} fontSize={12} textAnchor={start ? 'start' : 'end'} fontFamily="var(--mono)" fill={fill} fontWeight={bold ? 700 : 400}>
        {text}
      </text>
    </g>
  )
}

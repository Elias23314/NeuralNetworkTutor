import { useEffect, useRef } from 'react'
import { IMAGE_SIDE } from '../engine/network'
import { inkImageData } from './pixels'

/** A 28 × 28 grayscale image (ink in [0, 1]) drawn with crisp pixels. */
export function PixelImage({ image, size, label }: { image: ArrayLike<number>; size: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.putImageData(inkImageData(ctx, image), 0, 0)
  }, [image])
  return (
    <canvas
      ref={ref}
      className="pix"
      width={IMAGE_SIDE}
      height={IMAGE_SIDE}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    />
  )
}

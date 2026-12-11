// Drawing a 28 × 28 image (ink in [0, 1]) onto a canvas: black ink on white paper.
import { IMAGE_SIDE, PIXELS } from '../engine/network'

/** The image as canvas pixels, ready for `putImageData`. */
export function inkImageData(ctx: CanvasRenderingContext2D, image: ArrayLike<number>): ImageData {
  const data = ctx.createImageData(IMAGE_SIDE, IMAGE_SIDE)
  for (let k = 0; k < PIXELS; k++) {
    const shade = 255 - Math.round(image[k] * 255)
    data.data.set([shade, shade, shade, 255], k * 4)
  }
  return data
}

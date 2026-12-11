// The knob and moment part 3 studies. Chosen by scanning every weight between the hidden layers of the network at
// round 300 (9,600 practice images in) for one whose average-error curve over the first 100 practice images has a
// clear valley, with the current setting partway down one side. The network and data are fixed (seed 7), so this
// stays true; error.data.test.ts checks it.
import { neuronName, type Connection } from '../engine/network'

/** The checkpoint part 3's knob is studied at: partway through training. */
export const KNOB_ROUND = 300

/** The weight from neuron d in hidden layer 1 to neuron C in hidden layer 2. */
export const KNOB: Connection = { layer: 1, from: 3, to: 2 }

export const KNOB_NAME = `${neuronName(1, KNOB.from)} → ${neuronName(2, KNOB.to)}`

/** The settings part 3's chart and slider cover. */
export const KNOB_RANGE: [number, number] = [-6, 6]

/** Step sizes (learning rates) for part 3's "how big a step", with what each one does on this curve. */
export const RATES: { eta: number; name: string }[] = [
  { eta: 10, name: 'small' },
  { eta: 30, name: 'medium' },
  { eta: 125, name: 'big' },
  { eta: 250, name: 'huge' },
]

/** The learning rate for one update of all 13,002 knobs at once (part 3, step 6). */
export const ALL_KNOBS_ETA = 0.5

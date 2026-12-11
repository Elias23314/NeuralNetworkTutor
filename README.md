# How a machine learns

An interactive, step-by-step explanation of how a neural network learns. Everything follows one small network
(784 inputs, two hidden layers of 16 nodes, 10 outputs) that reads handwritten digits from the MNIST dataset, and it
trains for real in the browser.

- **Start page:** what the guide covers and where to begin.
- **Part 1, What is a neural network?** A picture becomes 784 numbers and flows through the layers to a guess.
- **Part 2, What changes inside when it learns?** Training is a loop of forward passes and small weight updates.
- **Part 3, How does that help the network improve?** The cost measures how wrong a guess is; each weight is nudged
  downhill.
- **Part 4, How does the network know what to change?** The backward pass finds every weight's slope in one trip.
- **Playground:** train the network yourself, then test it on your own handwriting.

## Paper

The comps paper that describes and evaluates the tutorial is in [`paper/`](paper/): the final PDF
([`NN-Tutor-paper.pdf`](paper/NN-Tutor-paper.pdf)) and its LaTeX source (`main.tex`, `references.bib`, the
`oxycomps.sty` style and `figures/`). Build it with `pdflatex main && bibtex main && pdflatex main && pdflatex main`,
or upload the folder to Overleaf.

## Running it

```sh
npm install
npm run dev     # start the site locally
npm test        # run the tests (the *.data.test.ts files train on the real MNIST data)
npm run lint
npm run build   # typecheck and build for production
```

## Layout

- `src/engine/`: the network, the MNIST loader and the trainer. No React.
- `src/layer1/` to `src/layer4/`: one folder per part.
- `src/lib/`: logic the pages share: number formatting, percentages, part 3's error and backward pass, and the two
  training workers (one for part 1 and the playground, one for parts 2 to 4) with their message protocol and hooks.
- `src/playground/`: the playground page.
- `src/start/`: the start page.
- `src/components/`: pieces shared by every part page.
- `src/test/`: helpers for the tests that read the real MNIST files.
- `public/mnist/`: the MNIST data files.

# primordia

An open-ended 2D cellular evolution sandbox. Cells carry a genome (speed,
vision, hue), spend energy to live, move, see, and reproduce, and eat food
pellets that spawn across a toroidal world. Selection does the rest.

The simulator runs on fixed backend ticks. The UI speaks in days, where one day
is 1000 ticks, so controls and charts are easier to narrate and record.

```sh
npm install
npm run dev        # sim at http://localhost:5173
npm run headless   # run without a browser: npm run headless -- <ticks> <seed>
```

## Extending it

- **New parameter** → add to `SimParams` + `defaultParams()` + `PARAM_META` in
  `src/core/params.ts`; the panel picks it up automatically.
- **New gene** → add one entry to `GENES` in `src/sim/genome.ts`, then give it
  an effect (a cost, a behavior) in `World.tick()` (`src/sim/world.ts`).
- **New chart line** → one `stats.add({...})` call in `src/main.ts`; series
  sharing a `chart` id share a plot. The chart x-axis renders backend ticks as
  days.
- **Everything is deterministic**: all randomness flows through the seeded RNG
  (`src/core/rng.ts`), so same seed + same params = same run, and saves resume
  exactly (RNG state is part of the snapshot).

Console access to a running sim: `window.primordia` → `{ world, params, stats, app }`.

## Layout

```
src/core    rng (seeded PRNG), params (+ UI metadata)
src/sim     genome, cell, world (the entire sim step), stats recorder
src/state   snapshot ⇄ JSON, file download/upload, localStorage quicksave
src/render  canvas renderer (sim never touches the DOM)
src/ui      tweakpane panel (generated from params), uPlot charts
scripts     headless runner for tuning and long experiments
```

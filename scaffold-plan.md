# Primordia — 2D Cellular Evolution Sandbox (v0 scaffold)

## Context

Ben wants an open-ended sandbox for exploring evolution and emergent behavior in a 2D world of simple cells, recorded over time for a YouTube video. The goal of this task is **not** a finished simulator — it's a clean, minimal foundation that is easy to iterate on: add genes, tweak energy economics, graph new metrics, save interesting runs. The repo (`/Users/ben/Code/primordia`) is empty.

Decisions already made with Ben:
- **Stack:** Vite + TypeScript + Canvas 2D (browser, hot reload, easy to screen-record)
- **UI:** minimal fiddling — **Tweakpane** for the parameter panel, **uPlot** for time-series charts (both tiny, understated)
- **Determinism:** seeded RNG from day one (reproducible runs, re-recordable takes)

## Design principles

- **Everything tunable lives in one params object** with min/max/step metadata → the Tweakpane panel is generated from it, so adding a parameter is one line.
- **Genes are a flat record of numbers** → adding a gene is: add to genome type + default + mutation happens generically. Color/hue is a gene from day one (neutral marker — lineages become visible as color clusters, great on camera).
- **Stats are collected generically per tick** into a history ring buffer → adding a chart series is one registration.
- **All randomness goes through one seeded PRNG** (mulberry32; its entire state is one uint32, so it serializes trivially).
- **Sim logic never touches the DOM/canvas** → headless-runnable, fast-forwardable, serializable.

## File structure

```
primordia/
├── index.html                 # canvas left, sidebar right (panel + charts), dark understated CSS
├── package.json               # deps: tweakpane, uplot; dev: vite, typescript
├── tsconfig.json
├── src/
│   ├── main.ts                # bootstrap: params → world → renderer → ui → loop
│   ├── core/
│   │   ├── rng.ts             # mulberry32 PRNG class: next(), range(), gaussian(); state get/set
│   │   └── params.ts          # SimParams defaults + ParamMeta {min,max,step,folder} for UI generation
│   ├── sim/
│   │   ├── genome.ts          # Genome = Record of genes {speed, vision, hue}; randomGenome(), mutate()
│   │   ├── cell.ts            # Cell {x, y, energy, genome, age, heading}; pure data + helpers
│   │   ├── world.ts           # World: cells[], food[], tick() — the whole sim step lives here
│   │   └── stats.ts           # StatsRecorder: registered series → per-tick snapshot ring buffer
│   ├── state/
│   │   └── serializer.ts      # snapshot(world) ⇄ JSON; download/upload file; localStorage quicksave
│   ├── render/
│   │   └── renderer.ts        # canvas draw: food dots, cells (hue from gene, ring = vision when toggled)
│   └── ui/
│       ├── panel.ts           # Tweakpane: params (auto-generated), pause/step/speed, seed, save/load buttons
│       └── charts.ts          # uPlot: population + avg-gene charts fed from StatsRecorder
```

## Simulation model (v0)

**World:** fixed-size continuous 2D (e.g. 1600×1200 world units), toroidal wrap (no wall edge-cases). Fixed timestep ticks; a `ticksPerFrame` control gives fast-forward without changing physics.

**Food:** `foodSpawnPerTick` pellets appear at RNG positions, each worth `foodEnergy`. Eaten on contact (cell radius + pellet radius).

**Cell behavior per tick:**
1. Pay energy: `baseMetabolism + moveCost·speed² + visionCost·vision` (quadratic move cost so speed isn't free — creates a real trade-off)
2. Sense: nearest food within `vision` radius → steer toward it; otherwise wander (persistent heading + RNG jitter)
3. Move at `speed`, eat on contact
4. Reproduce when `energy > reproduceThreshold`: pay `reproduceCost`, split remaining energy with child, child genome = parent's with each gene perturbed by gaussian·`mutationRate` (clamped to gene bounds)
5. Die when `energy ≤ 0` (remove from world)

**Genes (v0):** `speed`, `vision`, `hue`. Hue has no fitness effect — pure lineage marker. The generic mutate/serialize/stats machinery means gene #4 (size, efficiency, diet…) is a few lines.

**Determinism:** every random draw uses the seeded PRNG; cells iterate in stable array order. Same seed + same params = same run.

## Tunable params (initial set, all live-adjustable)

`foodSpawnPerTick`, `foodEnergy`, `baseMetabolism`, `moveCost`, `visionCost`, `reproduceThreshold`, `reproduceCost`, `mutationRate`, `initialPopulation`, `initialEnergy`, `ticksPerFrame`. Plus buttons: pause/resume, single-step, restart-with-seed, save, load, quicksave/quickload.

## Charts (v0)

Two uPlot charts in the sidebar, rolling window (~2000 samples, sampled every N ticks):
1. **Population & food count** over time
2. **Average gene values** (speed, vision) over time — this is where evolution becomes visible

## Save / load

`snapshot()` captures: params, tick count, RNG state, all cells (position/energy/age/genome), all food, stats history. Restore rebuilds the world exactly (deterministic continuation). Three paths: download/upload `.json` file, and a localStorage quicksave slot.

## Main loop

`requestAnimationFrame` → run `ticksPerFrame` sim ticks → record stats → render canvas → charts update at ~4 Hz (not every frame). Pause stops ticking but keeps rendering, so params can be inspected/tweaked mid-run.

## Verification

1. `npm install && npm run dev`, open in the preview browser
2. Confirm: cells wander, converge on food, reproduce; population stabilizes around food supply rather than exploding or dying instantly (tune default params until this holds — this is the important part)
3. Watch the avg-gene chart drift over a few thousand ticks (with vision costing energy and food dense, expect measurable selection)
4. Determinism: restart with the same seed twice → identical population curve
5. Save → reload page → load → run continues; quicksave/quickload roundtrip
6. Tweak `foodSpawnPerTick` live and watch population respond in the chart

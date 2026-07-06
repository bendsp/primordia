import './style.css';
import { defaultParams } from './core/params';
import { World } from './sim/world';
import { StatsRecorder } from './sim/stats';
import { GENES } from './sim/genome';
import { Renderer } from './render/renderer';
import { buildPanel, type AppControls } from './ui/panel';
import { Charts } from './ui/charts';
import {
  makeSnapshot,
  applySnapshot,
  downloadSnapshot,
  pickSnapshotFile,
  quicksave,
  quickload,
} from './state/serializer';

const params = defaultParams();
const app: AppControls = { paused: false, stepOnce: false, seed: 1337 };

const world = new World(params, app.seed);
world.reset(app.seed);

// ---- stats: one add() per line on a chart; same `chart` id = same plot ----
const stats = new StatsRecorder(5, 2000);

stats.add({
  key: 'population',
  label: 'population',
  color: '#3987e5',
  chart: 'population & food',
  compute: (w) => w.cells.length,
});
stats.add({
  key: 'food',
  label: 'food',
  color: '#199e70',
  chart: 'population & food',
  compute: (w) => w.food.length,
});

// average gene values, normalized to each gene's [min, max] so any gene can
// share one 0–1 chart
const geneColors: Record<string, string> = { speed: '#c98500', vision: '#9085e9' };
for (const name of ['speed', 'vision'] as const) {
  const spec = GENES[name];
  stats.add({
    key: `avg_${name}`,
    label: `avg ${name}`,
    color: geneColors[name],
    chart: 'avg genes (normalized)',
    compute: (w) => {
      if (w.cells.length === 0) return null;
      let sum = 0;
      for (const c of w.cells) sum += (c.genome[name] - spec.min) / (spec.max - spec.min);
      return sum / w.cells.length;
    },
  });
}

// ---- wiring ----
const canvas = document.getElementById('view') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const charts = new Charts(document.getElementById('charts')!, stats);

const pane = buildPanel(document.getElementById('panel')!, params, app, {
  onRestart: () => {
    world.reset(app.seed);
    stats.clear();
    charts.update();
  },
  onSave: () => downloadSnapshot(makeSnapshot(world, params, stats)),
  onLoad: async () => {
    const snap = await pickSnapshotFile();
    if (snap) {
      applySnapshot(snap, world, params, stats);
      pane.refresh();
      charts.update();
    }
  },
  onQuicksave: () => quicksave(makeSnapshot(world, params, stats)),
  onQuickload: () => {
    const snap = quickload();
    if (snap) {
      applySnapshot(snap, world, params, stats);
      pane.refresh();
      charts.update();
    }
  },
});

// ---- main loop: sim ticks per frame, charts on their own slower clock ----
function frame(): void {
  if (!app.paused || app.stepOnce) {
    const n = app.stepOnce ? 1 : Math.round(params.ticksPerFrame);
    for (let i = 0; i < n; i++) {
      world.tick();
      stats.record(world);
    }
    app.stepOnce = false;
  }
  renderer.draw(world, params);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setInterval(() => charts.update(), 250);

// console access for poking at a running sim
Object.assign(window, { primordia: { world, params, stats, app } });

import './style.css';
import { defaultParams, TICKS_PER_DAY } from './core/params';
import { World } from './sim/world';
import { StatsRecorder } from './sim/stats';
import { GENES } from './sim/genome';
import { Renderer } from './render/renderer';
import { buildPanel, type AppControls } from './ui/panel';
import { Charts } from './ui/charts';
import type { Pane } from 'tweakpane';
import {
  makeSnapshot,
  applySnapshot,
  downloadSnapshot,
  pickSnapshotFile,
  quicksave,
  quickload,
} from './state/serializer';

const params = defaultParams();
const app: AppControls = {
  paused: true,
  setupLocked: false,
  seed: 1337,
};

const world = new World(params, app.seed);
world.reset(app.seed);

// ---- stats: one add() per line on a chart; same `chart` id = same plot ----
const stats = new StatsRecorder(TICKS_PER_DAY);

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
stats.recordNow(world);

// ---- wiring ----
const canvas = document.getElementById('view') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const charts = new Charts(document.getElementById('charts')!, stats);
charts.update();
setupSidebarResize();

const panelContainer = document.getElementById('panel')!;
let pane: Pane | null = null;
renderPanel();

// ---- main loop: UI speed is days/sec; the sim still advances in ticks ----
let lastFrame = performance.now();
let tickAccum = 0;

function frame(): void {
  const now = performance.now();
  const elapsedSeconds = Math.min(0.25, (now - lastFrame) / 1000);
  lastFrame = now;

  if (!app.paused) tickAccum += params.daysPerSecond * TICKS_PER_DAY * elapsedSeconds;
  const ticksToRun = Math.min(5000, Math.floor(tickAccum));
  if (ticksToRun > 0) {
    tickAccum -= ticksToRun;
    for (let i = 0; i < ticksToRun; i++) {
      world.tick();
      stats.record(world);
    }
  }
  renderer.draw(world, params);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setInterval(() => charts.update(), 250);

// console access for poking at a running sim
Object.assign(window, { primordia: { world, params, stats, app } });

function startWorld(): void {
  world.reset(app.seed);
  stats.clear();
  stats.recordNow(world);
  tickAccum = 0;
  app.setupLocked = true;
  app.paused = false;
  charts.update();
  renderPanel();
}

function pauseWorld(): void {
  app.paused = true;
  renderPanel();
}

function resumeWorld(): void {
  app.paused = false;
  renderPanel();
}

function resetSetup(): void {
  world.reset(app.seed);
  stats.clear();
  stats.recordNow(world);
  tickAccum = 0;
  app.setupLocked = false;
  app.paused = true;
  charts.update();
  renderPanel();
}

function previewSetup(): void {
  if (app.setupLocked) return;
  world.reset(app.seed);
  stats.clear();
  stats.recordNow(world);
  tickAccum = 0;
  charts.update();
}

function renderPanel(): void {
  pane?.dispose();
  panelContainer.replaceChildren();
  pane = buildPanel(panelContainer, params, app, {
    onStart: startWorld,
    onPause: pauseWorld,
    onResume: resumeWorld,
    onResetSetup: resetSetup,
    onPreviewSetup: previewSetup,
    onSave: () => downloadSnapshot(makeSnapshot(world, params, stats)),
    onLoad: async () => {
      const snap = await pickSnapshotFile();
      if (snap) {
        applySnapshot(snap, world, params, stats);
        app.setupLocked = true;
        app.paused = true;
        renderPanel();
        charts.update();
      }
    },
    onQuicksave: () => quicksave(makeSnapshot(world, params, stats)),
    onQuickload: () => {
      const snap = quickload();
      if (snap) {
        applySnapshot(snap, world, params, stats);
        app.setupLocked = true;
        app.paused = true;
        renderPanel();
        charts.update();
      }
    },
  });
}

function setupSidebarResize(): void {
  const sidebar = document.getElementById('sidebar')!;
  const resizer = document.getElementById('sidebar-resizer')!;
  const savedWidth = Number(localStorage.getItem('primordia.sidebarWidth') ?? 0);
  if (savedWidth > 0) sidebar.style.width = `${savedWidth}px`;

  let dragging = false;

  const setWidthFromPointer = (clientX: number): void => {
    const min = Number.parseFloat(getComputedStyle(sidebar).minWidth) || 320;
    const max = Math.min(window.innerWidth * 0.6, 760);
    const width = Math.max(min, Math.min(max, window.innerWidth - clientX));
    sidebar.style.width = `${width}px`;
    localStorage.setItem('primordia.sidebarWidth', String(Math.round(width)));
  };

  resizer.addEventListener('pointerdown', (event) => {
    dragging = true;
    resizer.setPointerCapture(event.pointerId);
    resizer.classList.add('is-dragging');
    document.body.classList.add('is-resizing-sidebar');
    event.preventDefault();
  });

  resizer.addEventListener('pointermove', (event) => {
    if (dragging) setWidthFromPointer(event.clientX);
  });

  const stopDragging = (event: PointerEvent): void => {
    if (!dragging) return;
    dragging = false;
    if (resizer.hasPointerCapture(event.pointerId)) resizer.releasePointerCapture(event.pointerId);
    resizer.classList.remove('is-dragging');
    document.body.classList.remove('is-resizing-sidebar');
  };

  resizer.addEventListener('pointerup', stopDragging);
  resizer.addEventListener('pointercancel', stopDragging);
}

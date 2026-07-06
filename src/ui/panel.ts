import { Pane, type FolderApi } from 'tweakpane';
import type { ParamMeta, SimParams } from '../core/params';

export interface AppControls {
  paused: boolean;
  setupLocked: boolean;
  seed: number;
}

export interface PanelCallbacks {
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onResetSetup: () => void;
  onPreviewSetup: () => void;
  onSave: () => void;
  onLoad: () => void;
  onQuicksave: () => void;
  onQuickload: () => void;
}

/**
 * The whole control panel. Setup-only values are shown before the world starts.
 */
export function buildPanel(
  container: HTMLElement,
  params: SimParams,
  app: AppControls,
  cb: PanelCallbacks,
): Pane {
  const pane = new Pane({ container, title: 'primordia' });

  const folders = new Map<string, FolderApi>();
  const folder = (title: string): FolderApi => {
    let f = folders.get(title);
    if (!f) {
      f = pane.addFolder({ title });
      folders.set(title, f);
    }
    return f;
  };

  const run = folder('simulation');
  bind(run, params, 'daysPerSecond', { label: 'speed', min: 0.01, max: 5, step: 0.01 });
  if (app.setupLocked) {
    run.addButton({ title: app.paused ? 'resume' : 'pause' }).on('click', app.paused ? cb.onResume : cb.onPause);
    run.addButton({ title: 'reset' }).on('click', cb.onResetSetup);
  } else {
    run.addButton({ title: 'start' }).on('click', cb.onStart);
  }

  if (!app.setupLocked) {
    const setup = folder('world setup');
    setup.addBinding(app, 'seed', { label: 'seed', step: 1 }).on('change', cb.onPreviewSetup);
    bind(setup, params, 'initialPopulation', { label: 'cells', min: 1, max: 500, step: 1 }, cb.onPreviewSetup);
    bind(setup, params, 'initialFood', { label: 'food', min: 0, max: 1000, step: 10 }, cb.onPreviewSetup);
    bind(setup, params, 'initialEnergy', { label: 'energy', min: 1, max: 200, step: 1 }, cb.onPreviewSetup);
    bind(setup, params, 'maxFood', { label: 'cap', min: 0, max: 5000, step: 50 }, cb.onPreviewSetup);
  }

  const food = folder('food');
  bind(food, params, 'foodSpawnPerDay', { label: 'food / day', min: 0, max: 1000, step: 5 });
  bind(food, params, 'foodEnergy', { label: 'energy / food', min: 1, max: 100, step: 1 });

  const costs = folder('energy costs');
  bind(costs, params, 'baseMetabolism', { label: 'base / day', min: 0, max: 1000, step: 10 });
  bind(costs, params, 'moveCost', { label: 'move / day', min: 0, max: 200, step: 5 });
  bind(costs, params, 'visionCost', { label: 'vision / day', min: 0, max: 10, step: 0.1 });

  const reproduction = folder('reproduction');
  bind(reproduction, params, 'reproduceThreshold', { label: 'threshold', min: 10, max: 400, step: 5 });
  bind(reproduction, params, 'reproduceCost', { label: 'cost', min: 0, max: 100, step: 1 });
  bind(reproduction, params, 'mutationRate', { label: 'mutation', min: 0, max: 3, step: 0.05 });

  const display = folder('display');
  display.addBinding(params, 'showVision', { label: 'show vision' });

  const state = folder('state');
  state.addButton({ title: 'save to file' }).on('click', cb.onSave);
  state.addButton({ title: 'load from file' }).on('click', cb.onLoad);
  state.addButton({ title: 'quicksave' }).on('click', cb.onQuicksave);
  state.addButton({ title: 'quickload' }).on('click', cb.onQuickload);

  return pane;
}

function bind(
  container: FolderApi,
  params: SimParams,
  key: keyof SimParams,
  meta: Omit<ParamMeta, 'folder'>,
  onChange?: () => void,
): void {
  const binding = container.addBinding(params, key, {
    label: meta.label,
    min: meta.min,
    max: meta.max,
    step: meta.step,
  });
  if (onChange) binding.on('change', onChange);
}

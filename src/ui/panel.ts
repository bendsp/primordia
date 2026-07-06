import { Pane, type FolderApi } from 'tweakpane';
import { PARAM_META, type SimParams } from '../core/params';

export interface AppControls {
  paused: boolean;
  stepTicks: number;
  seed: number;
}

export interface PanelCallbacks {
  onRestart: () => void;
  onSave: () => void;
  onLoad: () => void;
  onQuicksave: () => void;
  onQuickload: () => void;
}

/**
 * The whole control panel. Parameter bindings are generated from PARAM_META,
 * so new params show up here for free.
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

  const run = folder('run');
  run.addBinding(app, 'paused');
  run.addButton({ title: 'advance 1 day' }).on('click', () => {
    app.stepTicks += 1000;
  });
  run.addBinding(app, 'seed', { step: 1 });
  run.addButton({ title: 'restart (seed)' }).on('click', cb.onRestart);

  for (const [key, meta] of Object.entries(PARAM_META) as [keyof SimParams, (typeof PARAM_META)[keyof SimParams]][]) {
    folder(meta.folder).addBinding(params, key, {
      label: meta.label,
      min: meta.min,
      max: meta.max,
      step: meta.step,
    });
  }

  const state = folder('state');
  state.addButton({ title: 'save to file' }).on('click', cb.onSave);
  state.addButton({ title: 'load from file' }).on('click', cb.onLoad);
  state.addButton({ title: 'quicksave' }).on('click', cb.onQuicksave);
  state.addButton({ title: 'quickload' }).on('click', cb.onQuickload);

  return pane;
}

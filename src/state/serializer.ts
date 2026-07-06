import type { World, Food } from '../sim/world';
import type { Cell } from '../sim/cell';
import { defaultParams, TICKS_PER_DAY, type SimParams } from '../core/params';
import type { StatsRecorder } from '../sim/stats';

export interface Snapshot {
  version: 1;
  savedAt: string;
  params: SimParams;
  rngState: number;
  tickCount: number;
  foodAccum: number;
  cells: Cell[];
  food: Food[];
  stats: { ticks: number[]; values: Record<string, (number | null)[]> };
}

type LegacyParams = Partial<SimParams> & {
  foodSpawnPerTick?: number;
  ticksPerFrame?: number;
};

function normalizeParams(raw: LegacyParams): SimParams {
  const params = { ...defaultParams(), ...raw };
  if (raw.foodSpawnPerTick !== undefined && raw.foodSpawnPerDay === undefined) {
    params.foodSpawnPerDay = raw.foodSpawnPerTick * TICKS_PER_DAY;
  }
  if (raw.ticksPerFrame !== undefined && raw.daysPerSecond === undefined) {
    params.daysPerSecond = (raw.ticksPerFrame * 60) / TICKS_PER_DAY;
  }
  if (raw.baseMetabolism !== undefined && raw.baseMetabolism <= 1) {
    params.baseMetabolism = raw.baseMetabolism * TICKS_PER_DAY;
  }
  if (raw.moveCost !== undefined && raw.moveCost <= 0.2) {
    params.moveCost = raw.moveCost * TICKS_PER_DAY;
  }
  if (raw.visionCost !== undefined && raw.visionCost <= 0.01) {
    params.visionCost = raw.visionCost * TICKS_PER_DAY;
  }
  return params;
}

export function makeSnapshot(world: World, params: SimParams, stats: StatsRecorder): Snapshot {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    params: { ...params },
    rngState: world.rng.state,
    tickCount: world.tickCount,
    foodAccum: world.foodAccum,
    cells: world.cells.map((c) => ({ ...c, genome: { ...c.genome } })),
    food: world.food.map((f) => ({ ...f })),
    stats: stats.serialize(),
  };
}

/**
 * Restores in place (params object identity is preserved so UI bindings stay
 * live — call pane.refresh() after). Continuation is deterministic: the RNG
 * state comes along for the ride.
 */
export function applySnapshot(
  snap: Snapshot,
  world: World,
  params: SimParams,
  stats: StatsRecorder,
): void {
  Object.assign(params, normalizeParams(snap.params as LegacyParams));
  world.rng.state = snap.rngState >>> 0;
  world.tickCount = snap.tickCount;
  world.foodAccum = snap.foodAccum;
  world.cells = snap.cells.map((c) => ({ ...c, genome: { ...c.genome } }));
  world.food = snap.food.map((f) => ({ ...f }));
  stats.load(snap.stats);
}

export function downloadSnapshot(snap: Snapshot): void {
  const blob = new Blob([JSON.stringify(snap)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `primordia-tick${snap.tickCount}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function pickSnapshotFile(): Promise<Snapshot | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      try {
        resolve(JSON.parse(await file.text()) as Snapshot);
      } catch {
        resolve(null);
      }
    };
    input.click();
  });
}

const QUICKSAVE_KEY = 'primordia.quicksave';

export function quicksave(snap: Snapshot): void {
  localStorage.setItem(QUICKSAVE_KEY, JSON.stringify(snap));
}

export function quickload(): Snapshot | null {
  const raw = localStorage.getItem(QUICKSAVE_KEY);
  return raw ? (JSON.parse(raw) as Snapshot) : null;
}

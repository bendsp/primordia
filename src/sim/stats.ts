import type { World } from './world';

/**
 * A registered metric. Series with the same `chart` id share one plot, so
 * adding a line to an existing chart (or a whole new chart) is one
 * stats.add() call in main.ts.
 */
export interface SeriesDef {
  key: string;
  label: string;
  color: string;
  chart: string;
  compute: (world: World) => number | null;
}

export class StatsRecorder {
  readonly defs: SeriesDef[] = [];
  ticks: number[] = [];
  values = new Map<string, (number | null)[]>();

  constructor(
    readonly sampleEvery = 5,
    readonly maxSamples = 2000,
  ) {}

  add(def: SeriesDef): void {
    this.defs.push(def);
    this.values.set(def.key, []);
  }

  record(world: World): void {
    if (world.tickCount % this.sampleEvery !== 0) return;
    this.ticks.push(world.tickCount);
    for (const def of this.defs) this.values.get(def.key)!.push(def.compute(world));
    if (this.ticks.length > this.maxSamples) {
      this.ticks.shift();
      for (const def of this.defs) this.values.get(def.key)!.shift();
    }
  }

  clear(): void {
    this.ticks = [];
    for (const def of this.defs) this.values.set(def.key, []);
  }

  serialize(): { ticks: number[]; values: Record<string, (number | null)[]> } {
    return { ticks: this.ticks, values: Object.fromEntries(this.values) };
  }

  load(data: { ticks: number[]; values: Record<string, (number | null)[]> }): void {
    this.ticks = data.ticks ?? [];
    for (const def of this.defs) {
      // series missing from an older save render as a gap, not a crash
      this.values.set(def.key, data.values?.[def.key] ?? new Array(this.ticks.length).fill(null));
    }
  }
}

import type { RNG } from '../core/rng';

/**
 * A genome is a flat record of numbers. Adding a gene = adding one GENES
 * entry; mutation, random init, serialization, and stats all pick it up
 * generically. Give it an effect in world.tick() (a cost, a behavior) and
 * selection does the rest.
 */
export interface GeneSpec {
  min: number;
  max: number;
  /** range a fresh random genome draws from (narrower than [min, max] so evolution has room to move) */
  init: [number, number];
  /** std-dev of one mutation step, scaled by params.mutationRate */
  sigma: number;
  /** wrap around instead of clamping (circular genes like hue) */
  wrap?: boolean;
}

export type GeneName = 'speed' | 'vision' | 'hue';

export const GENES: Record<GeneName, GeneSpec> = {
  speed: { min: 0.2, max: 4.0, init: [0.8, 1.6], sigma: 0.15 },
  vision: { min: 5, max: 150, init: [25, 55], sigma: 6 },
  // hue has no fitness effect — a neutral lineage marker (color clusters = families)
  hue: { min: 0, max: 360, init: [0, 360], sigma: 12, wrap: true },
};

export const GENE_NAMES = Object.keys(GENES) as GeneName[];

export type Genome = Record<GeneName, number>;

export function randomGenome(rng: RNG): Genome {
  const g = {} as Genome;
  for (const name of GENE_NAMES) {
    const spec = GENES[name];
    g[name] = rng.range(spec.init[0], spec.init[1]);
  }
  return g;
}

export function mutate(parent: Genome, rng: RNG, mutationRate: number): Genome {
  const g = {} as Genome;
  for (const name of GENE_NAMES) {
    const spec = GENES[name];
    let v = parent[name] + rng.gaussian() * spec.sigma * mutationRate;
    if (spec.wrap) {
      const span = spec.max - spec.min;
      v = ((((v - spec.min) % span) + span) % span) + spec.min;
    } else {
      v = Math.min(spec.max, Math.max(spec.min, v));
    }
    g[name] = v;
  }
  return g;
}

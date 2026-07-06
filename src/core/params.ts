/**
 * Every tunable parameter of the simulation lives here. Adding one is:
 *   1. add the field to SimParams + a default in defaultParams()
 *   2. add a PARAM_META entry — the UI panel is generated from it
 * then use it in the sim.
 */
export interface SimParams {
  foodSpawnPerTick: number;
  foodEnergy: number;
  baseMetabolism: number;
  moveCost: number;
  visionCost: number;
  reproduceThreshold: number;
  reproduceCost: number;
  mutationRate: number;
  initialPopulation: number;
  initialEnergy: number;
  ticksPerFrame: number;
  showVision: boolean;
}

export interface ParamMeta {
  folder: string;
  min?: number;
  max?: number;
  step?: number;
}

export const PARAM_META: Record<keyof SimParams, ParamMeta> = {
  ticksPerFrame: { folder: 'run', min: 1, max: 50, step: 1 },
  foodSpawnPerTick: { folder: 'food', min: 0, max: 10, step: 0.1 },
  foodEnergy: { folder: 'food', min: 1, max: 100, step: 1 },
  baseMetabolism: { folder: 'energy costs', min: 0, max: 1, step: 0.01 },
  moveCost: { folder: 'energy costs', min: 0, max: 0.2, step: 0.005 },
  visionCost: { folder: 'energy costs', min: 0, max: 0.01, step: 0.0005 },
  reproduceThreshold: { folder: 'reproduction', min: 10, max: 400, step: 5 },
  reproduceCost: { folder: 'reproduction', min: 0, max: 100, step: 1 },
  mutationRate: { folder: 'reproduction', min: 0, max: 3, step: 0.05 },
  initialPopulation: { folder: 'world', min: 1, max: 500, step: 1 },
  initialEnergy: { folder: 'world', min: 1, max: 200, step: 1 },
  showVision: { folder: 'world' },
};

export function defaultParams(): SimParams {
  return {
    foodSpawnPerTick: 2,
    foodEnergy: 25,
    baseMetabolism: 0.15,
    moveCost: 0.02,
    visionCost: 0.001,
    reproduceThreshold: 120,
    reproduceCost: 15,
    mutationRate: 0.5,
    initialPopulation: 80,
    initialEnergy: 60,
    ticksPerFrame: 4,
    showVision: false,
  };
}

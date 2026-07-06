/**
 * Every tunable parameter of the simulation lives here. Adding one is:
 *   1. add the field to SimParams + a default in defaultParams()
 *   2. add a PARAM_META entry — the UI panel is generated from it
 * then use it in the sim.
 */
export interface SimParams {
  daysPerSecond: number;
  foodSpawnPerDay: number;
  initialFood: number;
  maxFood: number;
  foodEnergy: number;
  baseMetabolism: number;
  moveCost: number;
  visionCost: number;
  reproduceThreshold: number;
  reproduceCost: number;
  mutationRate: number;
  initialPopulation: number;
  initialEnergy: number;
  showVision: boolean;
}

export interface ParamMeta {
  folder: string;
  label?: string;
  min?: number;
  max?: number;
  step?: number;
}

export const PARAM_META: Record<keyof SimParams, ParamMeta> = {
  daysPerSecond: { folder: 'run', label: 'days / second', min: 0.01, max: 1, step: 0.01 },
  foodSpawnPerDay: { folder: 'food', label: 'food / day', min: 0, max: 1000, step: 5 },
  initialFood: { folder: 'food', label: 'initial food', min: 0, max: 1000, step: 10 },
  maxFood: { folder: 'food', label: 'food cap', min: 0, max: 5000, step: 50 },
  foodEnergy: { folder: 'food', label: 'energy / food', min: 1, max: 100, step: 1 },
  baseMetabolism: { folder: 'energy costs', label: 'base / day', min: 0, max: 1000, step: 10 },
  moveCost: { folder: 'energy costs', label: 'move / day', min: 0, max: 200, step: 5 },
  visionCost: { folder: 'energy costs', label: 'vision / day', min: 0, max: 10, step: 0.1 },
  reproduceThreshold: { folder: 'reproduction', label: 'threshold', min: 10, max: 400, step: 5 },
  reproduceCost: { folder: 'reproduction', label: 'cost', min: 0, max: 100, step: 1 },
  mutationRate: { folder: 'reproduction', label: 'mutation', min: 0, max: 3, step: 0.05 },
  initialPopulation: { folder: 'world', label: 'initial cells', min: 1, max: 500, step: 1 },
  initialEnergy: { folder: 'world', label: 'initial energy', min: 1, max: 200, step: 1 },
  showVision: { folder: 'world', label: 'show vision' },
};

export function defaultParams(): SimParams {
  return {
    daysPerSecond: 0.05,
    foodSpawnPerDay: 120,
    initialFood: 300,
    maxFood: 900,
    foodEnergy: 25,
    baseMetabolism: 25,
    moveCost: 4,
    visionCost: 0.2,
    reproduceThreshold: 120,
    reproduceCost: 15,
    mutationRate: 0.5,
    initialPopulation: 80,
    initialEnergy: 60,
    showVision: false,
  };
}

export const TICKS_PER_DAY = 1000;

import { RNG } from '../core/rng';
import { TICKS_PER_DAY, type SimParams } from '../core/params';
import { CELL_RADIUS, type Cell } from './cell';
import { mutate, randomGenome } from './genome';

export interface Food {
  x: number;
  y: number;
}

export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 1200;
export const FOOD_RADIUS = 4;

const EAT_RADIUS = CELL_RADIUS + FOOD_RADIUS;
const WANDER_JITTER = 0.35;

// spatial hash for food lookups, rebuilt each tick (food counts stay small)
const GRID_SIZE = 50;
const COLS = WORLD_WIDTH / GRID_SIZE;
const ROWS = WORLD_HEIGHT / GRID_SIZE;

/**
 * The whole simulation. Never touches the DOM — headless-runnable,
 * fast-forwardable, and serializable (see state/serializer.ts).
 * Determinism: all randomness goes through this.rng, cells iterate in
 * stable array order.
 */
export class World {
  readonly width = WORLD_WIDTH;
  readonly height = WORLD_HEIGHT;
  cells: Cell[] = [];
  food: Food[] = [];
  tickCount = 0;
  /** fractional food-spawn carryover so foodSpawnPerDay can be below 1/day */
  foodAccum = 0;
  rng: RNG;

  private grid: number[][] = [];
  private eaten: boolean[] = [];

  constructor(readonly params: SimParams, seed: number) {
    this.rng = new RNG(seed);
  }

  /** Fresh run: reseed and repopulate from current params. */
  reset(seed: number): void {
    this.rng = new RNG(seed);
    this.cells = [];
    this.food = [];
    this.tickCount = 0;
    this.foodAccum = 0;
    for (let i = 0; i < this.params.initialPopulation; i++) {
      this.cells.push({
        x: this.rng.range(0, this.width),
        y: this.rng.range(0, this.height),
        heading: this.rng.range(0, Math.PI * 2),
        energy: this.params.initialEnergy,
        age: 0,
        genome: randomGenome(this.rng),
      });
    }
    for (let i = 0; i < this.params.initialFood; i++) this.spawnFood();
  }

  tick(): void {
    const p = this.params;
    this.tickCount++;

    this.foodAccum = Math.min(this.foodAccum + p.foodSpawnPerDay / TICKS_PER_DAY, 100);
    while (this.foodAccum >= 1 && this.food.length < p.maxFood) {
      this.spawnFood();
      this.foodAccum -= 1;
    }

    this.buildGrid();

    const newborns: Cell[] = [];
    for (const cell of this.cells) {
      const g = cell.genome;
      cell.age++;

      // pay for existing: quadratic move cost so speed is a real trade-off
      cell.energy -=
        (p.baseMetabolism + p.moveCost * g.speed * g.speed + p.visionCost * g.vision) /
        TICKS_PER_DAY;
      if (cell.energy <= 0) continue; // dead — removed below, draws no RNG

      // sense: steer toward nearest visible food, otherwise wander
      const target = this.nearestFood(cell.x, cell.y, g.vision);
      if (target >= 0) {
        const f = this.food[target];
        cell.heading = Math.atan2(
          this.wrapDelta(f.y - cell.y, this.height),
          this.wrapDelta(f.x - cell.x, this.width),
        );
      } else {
        cell.heading += (this.rng.next() - 0.5) * 2 * WANDER_JITTER;
      }

      cell.x = this.wrapPos(cell.x + Math.cos(cell.heading) * g.speed, this.width);
      cell.y = this.wrapPos(cell.y + Math.sin(cell.heading) * g.speed, this.height);

      const bite = this.nearestFood(cell.x, cell.y, EAT_RADIUS);
      if (bite >= 0) {
        this.eaten[bite] = true;
        cell.energy += p.foodEnergy;
      }

      if (cell.energy > p.reproduceThreshold) {
        cell.energy = (cell.energy - p.reproduceCost) / 2;
        newborns.push({
          x: cell.x,
          y: cell.y,
          heading: this.rng.range(0, Math.PI * 2),
          energy: cell.energy,
          age: 0,
          genome: mutate(g, this.rng, p.mutationRate),
        });
      }
    }

    if (this.eaten.includes(true)) {
      this.food = this.food.filter((_, i) => !this.eaten[i]);
    }
    this.cells = this.cells.filter((c) => c.energy > 0);
    for (const baby of newborns) this.cells.push(baby);
  }

  private spawnFood(): void {
    this.food.push({ x: this.rng.range(0, this.width), y: this.rng.range(0, this.height) });
  }

  private buildGrid(): void {
    this.grid = Array.from({ length: COLS * ROWS }, () => []);
    this.eaten = new Array(this.food.length).fill(false);
    for (let i = 0; i < this.food.length; i++) {
      const f = this.food[i];
      const gx = Math.min(COLS - 1, Math.floor(f.x / GRID_SIZE));
      const gy = Math.min(ROWS - 1, Math.floor(f.y / GRID_SIZE));
      this.grid[gy * COLS + gx].push(i);
    }
  }

  /** Index of nearest uneaten food within radius r of (x, y), or -1. Toroidal. */
  private nearestFood(x: number, y: number, r: number): number {
    const reach = Math.ceil(r / GRID_SIZE);
    const cx = Math.floor(x / GRID_SIZE);
    const cy = Math.floor(y / GRID_SIZE);
    let best = -1;
    let bestD2 = r * r;
    for (let dy = -reach; dy <= reach; dy++) {
      const gy = (((cy + dy) % ROWS) + ROWS) % ROWS;
      for (let dx = -reach; dx <= reach; dx++) {
        const gx = (((cx + dx) % COLS) + COLS) % COLS;
        for (const i of this.grid[gy * COLS + gx]) {
          if (this.eaten[i]) continue;
          const f = this.food[i];
          const ddx = this.wrapDelta(f.x - x, this.width);
          const ddy = this.wrapDelta(f.y - y, this.height);
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = i;
          }
        }
      }
    }
    return best;
  }

  /** Shortest signed distance on a wrapped axis. */
  private wrapDelta(d: number, size: number): number {
    if (d > size / 2) return d - size;
    if (d < -size / 2) return d + size;
    return d;
  }

  private wrapPos(v: number, size: number): number {
    return ((v % size) + size) % size;
  }
}

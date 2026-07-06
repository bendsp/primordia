/**
 * Run the sim without a browser — for tuning defaults, determinism checks,
 * and long experiments. Usage: npm run headless [-- <days> <seed>]
 */
import { defaultParams, TICKS_PER_DAY } from '../src/core/params';
import { World } from '../src/sim/world';
import { GENES } from '../src/sim/genome';

const days = Number(process.argv[2] ?? 20);
const ticks = Math.round(days * TICKS_PER_DAY);
const seed = Number(process.argv[3] ?? 1337);

const params = defaultParams();
const world = new World(params, seed);
world.reset(seed);

const avgGene = (name: 'speed' | 'vision') =>
  world.cells.length === 0
    ? NaN
    : world.cells.reduce((s, c) => s + c.genome[name], 0) / world.cells.length;

console.log(`seed=${seed} days=${days} ticks=${ticks}`);
console.log('day\tpop\tfood\tavgSpeed\tavgVision');
const report = () =>
  console.log(
    `${(world.tickCount / TICKS_PER_DAY).toFixed(1)}\t${world.cells.length}\t${world.food.length}\t` +
      `${avgGene('speed').toFixed(3)}\t\t${avgGene('vision').toFixed(1)}`,
  );

report();
const start = performance.now();
for (let t = 0; t < ticks; t++) {
  world.tick();
  if (world.tickCount % Math.max(1, Math.floor(ticks / 10)) === 0) report();
  if (world.cells.length === 0) {
    console.log(`EXTINCT at tick ${world.tickCount}`);
    break;
  }
}
const ms = performance.now() - start;
console.log(`${(ticks / (ms / 1000)).toFixed(0)} ticks/sec`);
console.log(`rngState=${world.rng.state} (fingerprint for determinism checks)`);
console.log(`gene bounds: speed [${GENES.speed.min}, ${GENES.speed.max}], vision [${GENES.vision.min}, ${GENES.vision.max}]`);

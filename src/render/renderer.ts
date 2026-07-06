import type { World } from '../sim/world';
import type { SimParams } from '../core/params';
import { CELL_RADIUS } from '../sim/cell';
import { FOOD_RADIUS } from '../sim/world';

const WORLD_BG = '#10141a';
const FOOD_COLOR = '#199e70';

export class Renderer {
  private ctx: CanvasRenderingContext2D;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  draw(world: World, params: SimParams): void {
    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    const cw = this.canvas.clientWidth * dpr;
    const ch = this.canvas.clientHeight * dpr;
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }

    // letterbox the fixed-size world into whatever shape the canvas is
    const scale = Math.min(cw / world.width, ch / world.height);
    const ox = (cw - world.width * scale) / 2;
    const oy = (ch - world.height * scale) / 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);

    ctx.fillStyle = WORLD_BG;
    ctx.fillRect(0, 0, world.width, world.height);

    // food: tiny squares, one batched fill
    ctx.fillStyle = FOOD_COLOR;
    for (const f of world.food) {
      ctx.fillRect(f.x - FOOD_RADIUS, f.y - FOOD_RADIUS, FOOD_RADIUS * 2, FOOD_RADIUS * 2);
    }

    if (params.showVision) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 1 / scale;
      for (const c of world.cells) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.genome.vision, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // cells: hue from genome, dimmer when low on energy
    for (const c of world.cells) {
      const vitality = Math.max(0.35, Math.min(1, c.energy / params.reproduceThreshold));
      ctx.fillStyle = `hsl(${c.genome.hue.toFixed(1)} 65% ${Math.round(35 + 27 * vitality)}%)`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, CELL_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }

    if (world.cells.length === 0) {
      ctx.fillStyle = '#c3c2b7';
      ctx.font = '96px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('extinct', world.width / 2, world.height / 2);
    }
  }
}

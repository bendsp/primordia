import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { TICKS_PER_DAY } from '../core/params';
import type { StatsRecorder, SeriesDef } from '../sim/stats';

const CHART_HEIGHT = 220;

const AXIS = {
  stroke: '#898781',
  grid: { stroke: 'rgba(255, 255, 255, 0.06)', width: 1 },
  ticks: { stroke: 'rgba(255, 255, 255, 0.12)', width: 1 },
};

/**
 * One uPlot per distinct SeriesDef.chart id — registering a series in
 * main.ts is all it takes to appear here.
 */
export class Charts {
  private plots: { u: uPlot; el: HTMLElement; keys: string[] }[] = [];

  constructor(container: HTMLElement, private stats: StatsRecorder) {
    const groups = new Map<string, SeriesDef[]>();
    for (const def of stats.defs) {
      const group = groups.get(def.chart) ?? [];
      group.push(def);
      groups.set(def.chart, group);
    }

    for (const [title, defs] of groups) {
      const el = document.createElement('div');
      el.className = 'chart';
      container.appendChild(el);
      const u = new uPlot(
        {
          title,
          width: el.clientWidth || 300,
          height: CHART_HEIGHT,
          scales: { x: { time: false } },
          series: [
            { label: 'day' },
            ...defs.map((d) => ({
              label: d.label,
              stroke: d.color,
              width: 1.5,
              points: { show: false },
            })),
          ],
          axes: [AXIS, AXIS],
          legend: { live: true },
          cursor: { y: false },
        },
        [[], ...defs.map(() => [])] as uPlot.AlignedData,
        el,
      );
      this.plots.push({ u, el, keys: defs.map((d) => d.key) });
    }

    window.addEventListener('resize', () => this.resize());
    new ResizeObserver(() => this.resize()).observe(container);
  }

  update(): void {
    for (const p of this.plots) {
      p.u.setData([this.stats.ticks.map((tick) => tick / TICKS_PER_DAY), ...p.keys.map((k) => this.stats.values.get(k)!)] as uPlot.AlignedData);
    }
  }

  private resize(): void {
    for (const p of this.plots) {
      p.u.setSize({ width: p.el.clientWidth, height: CHART_HEIGHT });
    }
  }
}

import type { Genome } from './genome';

export const CELL_RADIUS = 4;

export interface Cell {
  x: number;
  y: number;
  /** direction of travel, radians */
  heading: number;
  energy: number;
  age: number;
  genome: Genome;
}

/**
 * A clock-by-clock model of fpga-graphics-renderer/task3/circle.sv.
 * In DRAWING, each iteration takes nine clocks: eight compute one octant's
 * point into s_vga (plotted on the next clock), and a ninth updates
 * offset_y, offset_x and crit. The block stops once offset_x < offset_y.
 */

export const WIDTH = 160;
export const HEIGHT = 120;

export type Phase = 'IDLE' | 'DRAWING' | 'DONE';

export interface Plot {
  x: number;
  y: number;
  /** false when the point was off screen, so vga_plot stayed low. */
  drawn: boolean;
  octant: number;
}

export class CircleBlock {
  phase: Phase = 'IDLE';
  offsetX = 0;
  offsetY = 0;
  crit = 0;
  octant = 0;
  cycles = 0;
  iterations = 0;
  /**
   * The point registered in s_vga_x / s_vga_y, and which octant produced it.
   * The RTL parks it off screen while idle, so the first drawing clock plots nothing.
   */
  private s: { x: number; y: number; octant: number } | null = null;
  /** What vga_x / vga_y / vga_plot showed on the last clock. */
  last: Plot | null = null;
  plotted = 0;
  skipped = 0;
  readonly pixels = new Uint8Array(WIDTH * HEIGHT);

  cx: number;
  cy: number;
  radius: number;

  constructor(cx: number, cy: number, radius: number) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;
  }

  /** The rising edge of start: load the offsets and begin drawing. */
  start(): void {
    this.offsetY = 0;
    this.offsetX = this.radius;
    this.crit = 1 - this.radius;
    this.octant = 0;
    this.phase = 'DRAWING';
  }

  /** The point octant k of the current offsets maps to, before clipping. */
  private point(k: number): { x: number; y: number } {
    // zero-extended to 10-bit signed values, as the RTL does
    const cx = this.cx & 0xff;
    const cy = this.cy & 0x7f;
    const ox = this.offsetX & 0xff;
    const oy = this.offsetY & 0xff;
    switch (k) {
      case 0: return { x: cx + ox, y: cy + oy };
      case 1: return { x: cx + oy, y: cy + ox };
      case 2: return { x: cx - ox, y: cy + oy };
      case 3: return { x: cx - oy, y: cy + ox };
      case 4: return { x: cx - ox, y: cy - oy };
      case 5: return { x: cx - oy, y: cy - ox };
      case 6: return { x: cx + ox, y: cy - oy };
      default: return { x: cx + oy, y: cy - ox };
    }
  }

  /** One clock in DRAWING. */
  clock(): void {
    if (this.phase !== 'DRAWING') return;

    // combinational outputs this cycle, from the registered point
    this.last = null;
    if (this.s) {
      const { x, y, octant } = this.s;
      const drawn = x >= 0 && x <= WIDTH - 1 && y >= 0 && y <= HEIGHT - 1;
      this.last = { x, y, drawn, octant };
      if (drawn) {
        this.pixels[y * WIDTH + x] = 1;
        this.plotted++;
      } else this.skipped++;
    }
    const finishing = this.offsetX < this.offsetY; // n_state = DONE_STATE

    // registered updates at the clock edge
    if (this.octant < 8) {
      this.s = { ...this.point(this.octant), octant: this.octant };
      this.octant++;
    } else {
      this.octant = 0;
      const oy = this.offsetY;
      const ox = this.offsetX;
      this.offsetY = (oy + 1) & 0xff;
      if (this.crit <= 0) this.crit += 2 * oy + 3;
      else {
        this.offsetX = (ox - 1) & 0xff;
        this.crit += 2 * (oy - ox) + 5;
      }
      this.iterations++;
    }
    this.cycles++;
    if (finishing) this.phase = 'DONE';
  }

  /** Clock until the next update cycle has run (one full iteration) or the block is done. */
  iteration(): void {
    const start = this.iterations;
    let guard = 0;
    while (this.phase === 'DRAWING' && this.iterations === start && ++guard < 16) this.clock();
  }

  finish(): void {
    let guard = 0;
    while (this.phase === 'DRAWING' && ++guard < 100000) this.clock();
  }
}

/**
 * A clock-edge model of simple-risc-machine: controller.sv's states and
 * outputs, cpu.sv, datapath.sv, alu.sv, shifter.sv and lab7_top.sv's memory
 * map (RAM with a registered read, switches at 0x140, LEDs at 0x100).
 * Each call to clock() is one rising edge of KEY0.
 */

const MREAD = 1;
const MWRITE = 2;
const SW_ADDR = 0x140;
const LED_ADDR = 0x100;

export type State =
  | 'RST' | 'IF1' | 'IF2' | 'UPDATEPC' | 'DECODE' | 'HALT'
  | 'MOV_IMM' | 'MOV_R1' | 'MOV_R2' | 'MOV_R3'
  | 'ADD_1' | 'ADD_2' | 'ADD_3' | 'ADD_4'
  | 'CMP_1' | 'CMP_2' | 'CMP_3'
  | 'AND_1' | 'AND_2' | 'AND_3' | 'AND_4'
  | 'MVN_1' | 'MVN_2' | 'MVN_3'
  | 'LDR_1' | 'LDR_2' | 'LDR_3' | 'LDR_4' | 'LDR_5'
  | 'STR_1' | 'STR_2' | 'STR_3' | 'STR_4' | 'STR_5';

interface Ctl {
  nsel?: 1 | 2 | 4; // 001 Rn, 010 Rd, 100 Rm
  loada?: boolean; loadb?: boolean; loadc?: boolean; loads?: boolean;
  asel?: boolean; bsel?: boolean;
  vsel?: 0 | 1 | 2 | 3; // C, PC, sximm8, mdata
  write?: boolean;
  load_pc?: boolean; load_ir?: boolean; addr_sel?: boolean; reset_pc?: boolean; load_addr?: boolean;
  mem_cmd?: 0 | 1 | 2;
}

/** controller.sv's output logic, state by state. */
const OUTPUTS: Record<State, Ctl> = {
  RST: { reset_pc: true, load_pc: true },
  IF1: { addr_sel: true, mem_cmd: MREAD },
  IF2: { addr_sel: true, load_ir: true, mem_cmd: MREAD },
  UPDATEPC: { load_pc: true },
  DECODE: {},
  HALT: {},
  MOV_IMM: { nsel: 1, vsel: 2, write: true },
  MOV_R1: { nsel: 4, loadb: true },
  MOV_R2: { loadc: true, asel: true },
  MOV_R3: { nsel: 2, vsel: 0, write: true },
  ADD_1: { nsel: 1, loada: true },
  ADD_2: { nsel: 4, loadb: true },
  ADD_3: { loadc: true },
  ADD_4: { nsel: 2, write: true },
  CMP_1: { nsel: 1, loada: true },
  CMP_2: { nsel: 4, loadb: true },
  CMP_3: { loads: true },
  AND_1: { nsel: 1, loada: true },
  AND_2: { nsel: 4, loadb: true },
  AND_3: { loadc: true },
  AND_4: { nsel: 2, write: true },
  MVN_1: { nsel: 4, loadb: true },
  MVN_2: { loadc: true },
  MVN_3: { nsel: 2, write: true },
  LDR_1: { nsel: 1, loada: true },
  LDR_2: { loadc: true, bsel: true },
  LDR_3: { load_addr: true },
  LDR_4: { mem_cmd: MREAD },
  LDR_5: { vsel: 3, nsel: 2, write: true, mem_cmd: MREAD },
  STR_1: { nsel: 1, loada: true },
  STR_2: { bsel: true, loadc: true },
  STR_3: { load_addr: true, nsel: 2, loadb: true },
  STR_4: { asel: true, loadc: true },
  STR_5: { mem_cmd: MWRITE },
};

/** What each state does, in register-transfer terms. */
export const STATE_TEXT: Record<State, string> = {
  RST: 'PC ← 0',
  IF1: 'Read memory at PC',
  IF2: 'IR ← M[PC]',
  UPDATEPC: 'PC ← PC + 1',
  DECODE: 'Pick the next state from opcode and op',
  HALT: 'Stay here until reset',
  MOV_IMM: 'Rn ← sx(imm8)',
  MOV_R1: 'B ← Rm',
  MOV_R2: 'C ← 0 + shift(B)',
  MOV_R3: 'Rd ← C',
  ADD_1: 'A ← Rn', ADD_2: 'B ← Rm', ADD_3: 'C ← A + shift(B)', ADD_4: 'Rd ← C',
  CMP_1: 'A ← Rn', CMP_2: 'B ← Rm', CMP_3: 'Status ← flags of A − shift(B)',
  AND_1: 'A ← Rn', AND_2: 'B ← Rm', AND_3: 'C ← A & shift(B)', AND_4: 'Rd ← C',
  MVN_1: 'B ← Rm', MVN_2: 'C ← ~shift(B)', MVN_3: 'Rd ← C',
  LDR_1: 'A ← Rn',
  LDR_2: 'C ← A + sx(imm5)',
  LDR_3: 'DA ← C[8:0]',
  LDR_4: 'Read memory at DA',
  LDR_5: 'Rd ← M[DA]',
  STR_1: 'A ← Rn',
  STR_2: 'C ← A + sx(imm5)',
  STR_3: 'DA ← C[8:0], B ← Rd',
  STR_4: 'C ← 0 + shift(B)',
  STR_5: 'M[DA] ← C',
};

const sx = (v: number, bits: number) => {
  const m = 1 << (bits - 1);
  return (((v & ((1 << bits) - 1)) ^ m) - m) & 0xffff;
};

/** The program in simple-risc-machine/data.txt (the rest of memory is zero). */
export const PROGRAM: { word: number; asm: string; note?: string }[] = [
  { word: 0b1101000000001000, asm: 'MOV R0, #8', note: 'address of the .word below' },
  { word: 0b0110000000000000, asm: 'LDR R0, [R0]', note: 'R0 = 0x140' },
  { word: 0b0110000001000000, asm: 'LDR R2, [R0]', note: 'R2 = SW[7:0]' },
  { word: 0b1100000001101010, asm: 'MOV R3, R2, LSL #1', note: 'R3 = 2 × R2' },
  { word: 0b1101000100001001, asm: 'MOV R1, #9' },
  { word: 0b0110000100100000, asm: 'LDR R1, [R1]', note: 'R1 = 0x100' },
  { word: 0b1000000101100000, asm: 'STR R3, [R1]', note: 'LEDR = R3' },
  { word: 0b1110000000000000, asm: 'HALT' },
  { word: 0x0140, asm: '.word 0x0140', note: 'switches' },
  { word: 0x0100, asm: '.word 0x0100', note: 'LEDs' },
];

export class Cpu {
  state: State = 'RST';
  R = new Uint16Array(8);
  A = 0;
  B = 0;
  C = 0;
  Z = false;
  N = false;
  V = false;
  IR = 0;
  PC = 0;
  DA = 0;
  /** The RAM's registered output (dout). */
  dout = 0;
  LED = 0;
  SW = 0;
  cycles = 0;
  mem = new Uint16Array(256);
  /** Which registers the last edge changed, for highlighting. */
  changed = new Set<string>();

  constructor() {
    this.powerOn();
  }

  /** Power-up: memory loaded from data.txt, every register zero, state RST. */
  powerOn(): void {
    this.mem.fill(0);
    PROGRAM.forEach((p, i) => (this.mem[i] = p.word));
    this.R.fill(0);
    this.A = this.B = this.C = this.IR = this.PC = this.DA = this.dout = this.LED = 0;
    this.Z = this.N = this.V = false;
    this.state = 'RST';
    this.cycles = 0;
    this.changed = new Set();
  }

  /**
   * KEY1: the controller goes back to RST. Only the state register has a
   * reset, so the registers, memory and LEDs keep their values.
   */
  reset(): void {
    this.state = 'RST';
    this.cycles = 0;
    this.changed = new Set();
  }

  get halted(): boolean {
    return this.state === 'HALT';
  }

  /** IR fields, decoded like instruction_decoder.sv. */
  fields(ir = this.IR) {
    return {
      opcode: (ir >> 13) & 7,
      op: (ir >> 11) & 3,
      Rn: (ir >> 8) & 7,
      Rd: (ir >> 5) & 7,
      shift: (ir >> 3) & 3,
      Rm: ir & 7,
      imm5: ir & 31,
      imm8: ir & 255,
    };
  }

  /** The address of the instruction being fetched or executed, or null. */
  get current(): number | null {
    if (this.state === 'RST') return null;
    if (this.state === 'IF1' || this.state === 'IF2') return this.PC;
    return (this.PC - 1) & 0x1ff;
  }

  private shifter(v: number, sh: number): number {
    switch (sh) {
      case 1: return (v << 1) & 0xffff;
      case 2: return v >>> 1;
      case 3: return (v >>> 1) | (v & 0x8000);
      default: return v;
    }
  }

  private alu(a: number, b: number, op: number) {
    let out: number;
    let V = false;
    const s = (x: number) => (x & 0x8000) !== 0;
    if (op === 0) {
      out = (a + b) & 0xffff;
      V = (!s(a) && !s(b) && s(out)) || (s(a) && s(b) && !s(out));
    } else if (op === 1) {
      out = (a - b) & 0xffff;
      V = (!s(a) && s(b) && s(out)) || (s(a) && !s(b) && !s(out));
    } else if (op === 2) out = a & b;
    else out = ~b & 0xffff;
    return { out, Z: out === 0, N: s(out), V };
  }

  private next(): State {
    const s = this.state;
    const seq: Partial<Record<State, State>> = {
      RST: 'IF1', IF1: 'IF2', IF2: 'UPDATEPC', UPDATEPC: 'DECODE',
      MOV_IMM: 'IF1', MOV_R1: 'MOV_R2', MOV_R2: 'MOV_R3', MOV_R3: 'IF1',
      ADD_1: 'ADD_2', ADD_2: 'ADD_3', ADD_3: 'ADD_4', ADD_4: 'IF1',
      CMP_1: 'CMP_2', CMP_2: 'CMP_3', CMP_3: 'IF1',
      AND_1: 'AND_2', AND_2: 'AND_3', AND_3: 'AND_4', AND_4: 'IF1',
      MVN_1: 'MVN_2', MVN_2: 'MVN_3', MVN_3: 'IF1',
      LDR_1: 'LDR_2', LDR_2: 'LDR_3', LDR_3: 'LDR_4', LDR_4: 'LDR_5', LDR_5: 'IF1',
      STR_1: 'STR_2', STR_2: 'STR_3', STR_3: 'STR_4', STR_4: 'STR_5', STR_5: 'IF1',
      HALT: 'HALT',
    };
    if (s !== 'DECODE') return seq[s] ?? 'IF1';
    const { opcode, op } = this.fields();
    if (opcode === 0b110) return op === 0b10 ? 'MOV_IMM' : op === 0b00 ? 'MOV_R1' : 'DECODE';
    if (opcode === 0b101) return (['ADD_1', 'CMP_1', 'AND_1', 'MVN_1'] as const)[op];
    if (opcode === 0b011) return op === 0 ? 'LDR_1' : 'DECODE';
    if (opcode === 0b100) return op === 0 ? 'STR_1' : 'DECODE';
    if (opcode === 0b111) return 'HALT';
    return 'IF1';
  }

  /** One rising clock edge. */
  clock(): void {
    const c = OUTPUTS[this.state];
    const f = this.fields();
    const num = c.nsel === 1 ? f.Rn : c.nsel === 2 ? f.Rd : c.nsel === 4 ? f.Rm : 0;
    const dataOut = this.R[num];
    const ain = c.asel ? 0 : this.A;
    const bin = c.bsel ? sx(f.imm5, 5) : this.shifter(this.B, f.shift);
    const alu = this.alu(ain, bin, f.op);
    const addr = c.addr_sel ? this.PC : this.DA;
    const cmd = c.mem_cmd ?? 0;
    const inRam = (addr & 0x100) === 0; // msel
    const readData = cmd === MREAD && addr === SW_ADDR ? this.SW & 0xff : inRam && cmd === MREAD ? this.dout : 0;
    const vsel = c.vsel ?? 0;
    const dataIn = vsel === 0 ? this.C : vsel === 1 ? this.PC : vsel === 2 ? sx(f.imm8, 8) : readData;

    const ch = new Set<string>();
    const set = <K extends 'A' | 'B' | 'C' | 'IR' | 'PC' | 'DA' | 'LED'>(k: K, v: number) => {
      if (this[k] !== v) ch.add(k);
      this[k] = v;
    };

    const nextState = this.next();
    const oldC = this.C;
    if (c.write) {
      if (this.R[num] !== dataIn) ch.add(`R${num}`);
      this.R[num] = dataIn;
    }
    if (c.loada) set('A', dataOut);
    if (c.loadb) set('B', dataOut);
    if (c.loadc) set('C', alu.out);
    if (c.loads) {
      if (this.Z !== alu.Z || this.N !== alu.N || this.V !== alu.V) ch.add('S');
      this.Z = alu.Z;
      this.N = alu.N;
      this.V = alu.V;
    }
    if (c.load_ir) set('IR', readData);
    if (c.load_pc) set('PC', c.reset_pc ? 0 : (this.PC + 1) & 0x1ff);
    if (c.load_addr) set('DA', oldC & 0x1ff);
    if (cmd === MWRITE && inRam) this.mem[addr & 0xff] = oldC;
    if (cmd === MWRITE && addr === LED_ADDR) set('LED', oldC & 0xff);
    this.dout = this.mem[addr & 0xff];

    this.state = nextState;
    this.cycles++;
    this.changed = ch;
  }

  /** Clock until the current instruction finishes (back at IF1) or the CPU halts. */
  step(): void {
    const all = new Set<string>();
    const tick = () => {
      this.clock();
      this.changed.forEach((k) => all.add(k));
    };
    if (this.state === 'RST') tick();
    let guard = 0;
    do tick();
    while (this.state !== 'IF1' && this.state !== 'HALT' && ++guard < 32);
    this.changed = all;
  }

  run(): void {
    const all = new Set<string>();
    let guard = 0;
    while (this.state !== 'HALT' && ++guard < 1000) {
      this.clock();
      this.changed.forEach((k) => all.add(k));
    }
    this.changed = all;
  }
}

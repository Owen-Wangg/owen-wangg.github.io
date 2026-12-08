/**
 * A TypeScript port of the final allocator in
 * memory-allocator/task5/cpen212alloc.c, run over a real byte buffer.
 *
 * Layout: an 8-byte heap-size word, then blocks. Each block is an 8-byte
 * header, the 8-byte-aligned payload, and an 8-byte footer. The header and
 * footer hold the block size with the allocated flag in the lowest bit.
 * size_t is 8 bytes; sizes here are small, so only the low 32 bits are used.
 */

const WORD = 8; // sizeof(size_t) == sizeof(blockHeader)
const ALLOCATED = 1;
const SIZE_MASK = ~ALLOCATED;
const MIN_BLOCK = WORD + WORD; // header + footer: the smallest block worth splitting off

export type HeapEvent =
  | { kind: 'scan'; at: number; size: number; fits: boolean }
  | { kind: 'split'; at: number; used: number; left: number }
  | { kind: 'whole'; at: number; size: number }
  | { kind: 'no-fit' }
  | { kind: 'coalesce-back'; into: number; size: number }
  | { kind: 'coalesce-fwd'; at: number; size: number }
  | { kind: 'shrink'; at: number; size: number }
  | { kind: 'grow-next'; at: number; size: number }
  | { kind: 'grow-prev'; from: number; to: number; size: number }
  | { kind: 'copy'; from: number; to: number };

export interface Block {
  /** Offset of the block header from the start of the heap. */
  offset: number;
  /** Whole block size in bytes, header and footer included. */
  size: number;
  allocated: boolean;
  /** Offset of the payload (what malloc returns). */
  payload: number;
}

export class Heap {
  readonly bytes: Uint8Array;
  private readonly view: DataView;
  /** What the last operation did, in order. */
  events: HeapEvent[] = [];

  readonly heapSize: number;

  constructor(heapSize: number) {
    this.heapSize = heapSize;
    this.bytes = new Uint8Array(heapSize);
    this.view = new DataView(this.bytes.buffer);
    this.init();
  }

  // size_t accessors (little-endian, low 32 bits)
  private rd(off: number): number {
    return this.view.getUint32(off, true);
  }
  private wr(off: number, value: number): void {
    this.view.setUint32(off, value >>> 0, true);
    this.view.setUint32(off + 4, 0, true);
  }

  // cpen212common.h helpers
  private blockSize(b: number): number {
    return this.rd(b) & SIZE_MASK;
  }
  private isAllocated(b: number): boolean {
    return (this.rd(b) & ALLOCATED) !== 0;
  }
  private setAllocated(b: number, allocated: boolean): void {
    const v = this.rd(b);
    this.wr(b, allocated ? v | ALLOCATED : v & SIZE_MASK);
  }
  private setSize(b: number, size: number): void {
    this.wr(b, size); // like `block->size = n`, which also clears the flag
  }
  private setFooter(b: number): void {
    this.wr(b + this.blockSize(b) - WORD, this.rd(b));
  }
  private get size(): number {
    return this.rd(0);
  }

  /** cpen212_init */
  init(): void {
    this.bytes.fill(0);
    this.wr(0, this.heapSize);
    const first = WORD;
    this.setSize(first, this.heapSize - WORD);
    this.setAllocated(first, false);
    this.setFooter(first);
    this.events = [];
  }

  /** cpen212_alloc: returns the payload offset, or null. */
  alloc(nbytes: number): number | null {
    this.events = [];
    return this.allocInner(nbytes);
  }

  private allocInner(nbytes: number): number | null {
    if (nbytes === 0) return null;
    const heapSize = this.size;
    let current = WORD;
    const aligned = (nbytes + 7) & ~7;
    let total = aligned + WORD + WORD;

    while (current < heapSize) {
      const size = this.blockSize(current);
      const fits = !this.isAllocated(current) && size >= total;
      if (!this.isAllocated(current)) this.events.push({ kind: 'scan', at: current, size, fits });
      if (fits) {
        const remaining = size - total;
        if (remaining >= MIN_BLOCK) {
          const next = current + total;
          this.setSize(next, remaining);
          this.setAllocated(next, false);
          this.setFooter(next);
          this.setSize(current, total);
          this.events.push({ kind: 'split', at: current, used: total, left: remaining });
        } else {
          total = size;
          this.events.push({ kind: 'whole', at: current, size });
        }
        this.setAllocated(current, true);
        this.setFooter(current);
        return current + WORD;
      }
      current += size;
    }
    this.events.push({ kind: 'no-fit' });
    return null;
  }

  /** cpen212_free */
  free(p: number): void {
    this.events = [];
    this.freeInner(p);
  }

  private freeInner(p: number): void {
    let block = p - WORD;
    this.setAllocated(block, false);
    const heapSize = this.size;

    // backward coalescing
    if (block > WORD) {
      const prevFooter = this.rd(block - WORD);
      if (!(prevFooter & ALLOCATED)) {
        const prevSize = prevFooter & SIZE_MASK;
        const prev = block - prevSize;
        this.setSize(prev, this.blockSize(prev) + this.blockSize(block));
        this.events.push({ kind: 'coalesce-back', into: prev, size: this.blockSize(prev) });
        block = prev;
      }
    }

    // forward coalescing
    const next = block + this.blockSize(block);
    if (next < heapSize && !this.isAllocated(next)) {
      this.setSize(block, this.blockSize(block) + this.blockSize(next));
      this.events.push({ kind: 'coalesce-fwd', at: block, size: this.blockSize(block) });
    }
    this.setFooter(block);
  }

  /** cpen212_realloc: returns the (possibly moved) payload offset, or null. */
  realloc(prev: number, nbytes: number): number | null {
    this.events = [];
    const old = prev - WORD;
    const oldSize = this.blockSize(old) - WORD - WORD;

    const aligned = (nbytes + 7) & ~7;
    const total = aligned + WORD + WORD;

    // shrink in place
    const current = this.blockSize(old);
    if (total <= current) {
      const remaining = current - total;
      if (remaining >= MIN_BLOCK) {
        const nb = old + total;
        this.setSize(nb, remaining);
        this.setAllocated(nb, false);
        this.setFooter(nb);
        this.setSize(old, total);
        this.setAllocated(old, true);
        this.setFooter(old);
      }
      this.events.push({ kind: 'shrink', at: old, size: this.blockSize(old) });
      return prev;
    }

    // grow into the next block
    const next = old + this.blockSize(old);
    const heapSize = this.size;
    if (next < heapSize && !this.isAllocated(next)) {
      const combined = this.blockSize(old) + this.blockSize(next);
      if (combined >= total) {
        this.setSize(old, combined);
        this.setAllocated(old, true);
        this.setFooter(old);
        const remaining = combined - total;
        if (remaining >= MIN_BLOCK) {
          const nb = old + total;
          this.setSize(nb, remaining);
          this.setAllocated(nb, false);
          this.setFooter(nb);
          this.setSize(old, total);
          this.setAllocated(old, true);
          this.setFooter(old);
        }
        this.events.push({ kind: 'grow-next', at: old, size: this.blockSize(old) });
        return prev;
      }
    }

    // grow into the previous block (memmove the data down)
    if (old > WORD) {
      const prevFooter = this.rd(old - WORD);
      if (!(prevFooter & ALLOCATED)) {
        const prevBlock = old - (prevFooter & SIZE_MASK);
        const combined = this.blockSize(prevBlock) + this.blockSize(old);
        if (combined >= total) {
          const newPayload = prevBlock + WORD;
          this.bytes.copyWithin(newPayload, prev, prev + oldSize); // memmove
          this.setSize(prevBlock, combined);
          this.setAllocated(prevBlock, true);
          this.setFooter(prevBlock);
          const remaining = combined - total;
          if (remaining >= MIN_BLOCK) {
            const nb = prevBlock + total;
            this.setSize(nb, remaining);
            this.setAllocated(nb, false);
            this.setFooter(nb);
            this.setSize(prevBlock, total);
            this.setAllocated(prevBlock, true);
            this.setFooter(prevBlock);
          }
          this.events.push({ kind: 'grow-prev', from: old, to: prevBlock, size: this.blockSize(prevBlock) });
          return newPayload;
        }
      }
    }

    // fall back: allocate, copy, free
    const moved = this.allocInner(nbytes);
    if (moved === null) return null;
    this.bytes.copyWithin(moved, prev, prev + Math.min(oldSize, nbytes));
    this.events.push({ kind: 'copy', from: old, to: moved - WORD });
    this.freeInner(prev);
    return moved;
  }

  /** Walk the heap block by block, reading headers like the C code does. */
  blocks(): Block[] {
    const out: Block[] = [];
    let b = WORD;
    while (b < this.size) {
      const size = this.blockSize(b);
      if (size < MIN_BLOCK) throw new Error(`corrupt block at ${b}`);
      out.push({ offset: b, size, allocated: this.isAllocated(b), payload: b + WORD });
      b += size;
    }
    return out;
  }

  /** Header and footer agree for every block, and the blocks tile the heap. */
  check(): void {
    let end = WORD;
    for (const blk of this.blocks()) {
      if (blk.offset !== end) throw new Error('gap between blocks');
      if (this.rd(blk.offset) !== this.rd(blk.offset + blk.size - WORD)) throw new Error(`footer mismatch at ${blk.offset}`);
      end += blk.size;
    }
    if (end !== this.size) throw new Error('blocks do not cover the heap');
  }

  /** Payload bytes available in a block. */
  static payloadSize(blk: Block): number {
    return blk.size - WORD - WORD;
  }
}

export const HEADER_BYTES = WORD;

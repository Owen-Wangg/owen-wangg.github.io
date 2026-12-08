---
title: Dynamic Memory Allocator
role: Implementation in C
outcome: malloc, free and realloc over a caller-provided heap, with block splitting, bidirectional coalescing and in-place realloc, validated with trace-driven tests.
tech: [C, Systems programming]
githubUrl: https://github.com/owen-wangg/memory-allocator
date: 2025-02-01
demo: allocator
---

## What it does

`malloc`, `free` and `realloc` over a memory region the caller provides. All state lives inside that region, with no globals, so several independent heaps can run at once. The rules: no system calls or libc allocation, at most 64 bytes of overhead per heap, and 8-byte alignment.

## Design

Every block has an 8-byte header and footer holding its size, with the low bit as the allocated flag. That bit is free because sizes are multiples of 8.

- **Allocate.** First fit over an implicit list, splitting the block when the leftover can hold another one. Requests large enough to overflow `size_t` once padded return `NULL`.
- **Free.** The footer gives the previous block's size in constant time, so a freed block merges with free neighbours on both sides.
- **Realloc.** Shrink in place, then grow into the next block, then into the previous one (with `memmove`, since the regions can overlap), and copy only as a last resort.

I built it in 5 stages, from a pointer-arithmetic warm-up to in-place `realloc`, and tested each stage with the course's trace-driven harness.

## What I'd change

First fit over an implicit list is O(n) in the number of blocks. An explicit or segregated free list would make allocation faster.

<p class="meta">Built for UBC CPEN 212 (Computing Systems II). The course supplied the test harness.</p>

---
title: Dynamic Memory Allocator
role: Implementation in C
outcome: malloc, free and realloc over a caller-provided heap, with block splitting, bidirectional coalescing and in-place realloc, validated with trace-driven tests.
tech: [C, Systems programming]
githubUrl: https://github.com/owen-wangg/memory-allocator
date: 2025-02-01
demo: allocator
---

A dynamic memory allocator with `malloc`, `free` and `realloc`, built in 5 stages. It uses an implicit free list with first-fit placement, block splitting, boundary tags and 8-byte alignment. Free blocks coalesce in both directions, and `realloc` grows into neighbouring free blocks before falling back to a copy. All state lives in the heap region, so several heaps can run at once. Validated with trace-driven tests written as Lua scripts.

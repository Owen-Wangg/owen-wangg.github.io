---
title: "crash: Unix Shell"
role: Implementation in C
outcome: A Unix shell with job control that tracks up to 32 concurrent foreground and background jobs.
metrics: ["32 concurrent jobs"]
tech: [C, Processes, Signals]
githubUrl: https://github.com/owen-wangg/crash-shell
date: 2025-03-01
demo: shell
---

## What it does

A job-control shell in C. It runs programs in the foreground or background, tracks up to 32 jobs, forwards Ctrl+C, Ctrl+Z and Ctrl+\ to the foreground job, and supports `jobs`, `fg`, `bg` and `nuke`.

## Design

The hard part is concurrency: the `SIGCHLD` handler and the main loop both touch the job table.

- **No lost children.** Before `fork`, the shell blocks `SIGCHLD` and the keyboard signals, so a child can't exit and be reaped before it is in the job table.
- **Process groups.** Each child gets its own process group, so keyboard signals reach only the shell, which decides where to forward them.
- **One place to reap.** Only the `SIGCHLD` handler calls `waitpid`. A foreground wait sleeps in `sigsuspend`, which unblocks signals and sleeps in one atomic step, so a signal that arrives just before the wait can't be missed.
- **Safe handlers.** Handlers use only async-signal-safe calls, save and restore `errno`, and print through a small `write()`-based formatter so messages never interleave.

I built it in 5 stages. An earlier stage called `printf` and `free` from a signal handler, and the final stage replaced that.

<p class="meta">Built for UBC CPEN 212 (Computing Systems II). The course template supplied the command-line parser and <code>quit</code>.</p>

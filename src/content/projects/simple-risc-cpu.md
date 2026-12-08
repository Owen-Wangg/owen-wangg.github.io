---
title: 16-bit RISC CPU
role: "Solo build: datapath, control FSM and memory-mapped I/O"
outcome: A 16-bit multicycle RISC processor in SystemVerilog, verified in simulation and running on a DE1-SoC FPGA.
tech: [SystemVerilog, FPGA, ModelSim, Quartus Prime]
githubUrl: https://github.com/owen-wangg/simple-risc-machine
date: 2024-11-01
demo: cpu
---

## What it does

A 16-bit multicycle processor that runs programs from on-chip RAM on a DE1-SoC. It has 8 registers, an ALU with N/V/Z flags, a shifter, and memory-mapped I/O: programs read the board's switches and write its LEDs with ordinary load and store instructions.

## Design

- **Datapath.** A register file, A/B/C registers around the shifter and ALU, a status register, and a write-back mux that selects the ALU result, an immediate, the PC or data from memory.
- **Control.** A multicycle FSM: fetch takes two states, then the PC update, decode, and an execute sequence for each opcode. `ADD` takes four states and `LDR`/`STR` take five.
- **Memory map.** Address bit 8 selects RAM or I/O. The RAM drives the shared read bus through a tri-state buffer, so only the selected device drives it at a time.

## Verification

I tested the datapath and the full CPU with ModelSim testbenches, then ran programs on the board, using the course's assembler to build the memory images.

<p class="meta">Built for UBC CPEN 211 (Introduction to Microcomputers).</p>

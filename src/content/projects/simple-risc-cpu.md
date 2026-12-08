---
title: 16-bit RISC CPU
role: "Solo build: datapath, control FSM and memory-mapped I/O"
outcome: A 16-bit multicycle RISC processor in SystemVerilog, verified in simulation and running on a DE1-SoC FPGA.
tech: [SystemVerilog, FPGA, ModelSim, Quartus Prime]
githubUrl: https://github.com/owen-wangg/simple-risc-machine
date: 2024-11-01
demo: cpu
---

A multicycle processor for the course instruction set: an ALU with N/V/Z flags, an 8-register file, a shifter, an instruction decoder, the datapath and a multicycle control FSM. It fetches instructions from on-chip RAM, supports LDR/STR memory access, and maps the board's switches and LEDs into memory. Verified with ModelSim testbenches, then run on a DE1-SoC.

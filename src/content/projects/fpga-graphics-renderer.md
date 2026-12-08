---
title: FPGA Graphics Renderer
role: "Solo build: state machines and testbenches"
outcome: Hardware shape plotting to VGA with state machines on a DE1-SoC, including a full-screen fill within a 19,210-cycle budget.
tech: [SystemVerilog, FPGA, ModelSim, Quartus Prime]
githubUrl: https://github.com/owen-wangg/fpga-graphics-renderer
date: 2025-09-01
demo: circle
---

A full-screen fill, a Bresenham circle generator and Reuleaux-triangle cycle logic in SystemVerilog, built as state machines that drive a VGA core one pixel per cycle. The fill finishes within a 19,210-cycle budget. I wrote RTL and post-synthesis ModelSim testbenches and validated the design on a DE1-SoC with Quartus Prime.

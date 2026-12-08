---
title: FPGA Graphics Renderer
role: "Solo build: state machines and testbenches"
outcome: Hardware shape plotting to VGA with state machines on a DE1-SoC, including a full-screen fill within a 19,210-cycle budget.
tech: [SystemVerilog, FPGA, ModelSim, Quartus Prime]
githubUrl: https://github.com/owen-wangg/fpga-graphics-renderer
date: 2025-09-01
demo: circle
---

## What it does

Three hardware renderers that draw on a VGA monitor from a DE1-SoC: a full-screen colour fill, a Bresenham circle and a Reuleaux triangle. Each one is a datapath and a state machine that writes one pixel per clock into a 160 × 120 framebuffer. The course supplied the VGA adapter core.

## Design

- **Fill.** Nested counters sweep all 19,200 pixels and finish within a 19,210-cycle budget. Later tasks reuse it to clear the screen.
- **Circle.** The integer-only midpoint algorithm spends eight cycles plotting the eight symmetric points of each step, then one cycle updating the decision variable. Coordinates are signed, so points that fall off the screen are skipped instead of wrapping around.
- **Reuleaux triangle.** It reuses the circle core three times, once per vertex. The vertex offsets involve √3, so I used Q12 fixed-point constants, and each arc is clipped so only the outline is drawn.

## Verification

Each renderer has RTL and post-synthesis testbenches, for the module and for the full top level. They check plotted pixels against expected coordinates and colours, check that `done` arrives within the cycle budget, and test restarting with a new colour. The post-synthesis tests watch only the exported VGA ports, because internal signals don't survive synthesis.

<p class="meta">Built for UBC CPEN 311 (Digital Systems Design).</p>

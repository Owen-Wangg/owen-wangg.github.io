---
title: Baccarat Game Engine
role: Solo build in SystemVerilog
outcome: Punto Banco baccarat in hardware on a DE1-SoC, with an FSM controller that applies the third-card drawing rules and shows every card on seven-segment displays.
tech: [SystemVerilog, FPGA, DE1-SoC, ModelSim, Quartus Prime]
githubUrl: https://github.com/owen-wangg/baccarat
date: 2025-09-01
demo: baccarat
---

An FSM controller implements baccarat's third-card drawing rules and drives a datapath with 6 card registers, pseudo-random card generation, modulo-10 score computation and seven-segment display drivers. I verified it with RTL and post-synthesis testbenches in ModelSim and synthesized it in Quartus Prime.

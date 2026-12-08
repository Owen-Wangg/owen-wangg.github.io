---
title: Baccarat Game Engine
role: Solo build in SystemVerilog
outcome: Punto Banco baccarat in hardware on a DE1-SoC, with an FSM controller that applies the third-card drawing rules and shows every card on seven-segment displays.
tech: [SystemVerilog, FPGA, DE1-SoC, ModelSim, Quartus Prime]
githubUrl: https://github.com/owen-wangg/baccarat
date: 2025-09-01
demo: baccarat
---

## What it does

Punto Banco baccarat has no player decisions: the rules decide every draw. That makes it a good fit for hardware. Each press of a button advances the game one state, cards appear on the six seven-segment displays, and LEDs show both scores and the winner.

## Design

I built the FSM controller and the datapath it drives. The datapath has 6 card registers (3 per hand), modulo-10 scoring and the seven-segment card decoder. The course supplied the pseudo-random card generator, which samples a fast counter when the button is pressed.

The controller deals the first four cards, checks for a natural (8 or 9), then applies the third-card table. The dealer's decision depends on the player's third card, so I gave that check its own state, after the card is in its register, rather than reading a value that hadn't loaded yet.

## Verification

I wrote unit testbenches for the scorer, datapath and state machine, plus a top-level testbench covering naturals, every dealer-draw case and the score boundaries at 0, 5, 6 and 7. I ran them against both the RTL and the post-synthesis netlist, then ran the design on the board.

<p class="meta">Built for a UBC digital systems course lab.</p>

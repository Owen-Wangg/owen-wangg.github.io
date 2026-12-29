---
title: Parallel ARC4 Decryption Engine
role: Architecture and RTL in SystemVerilog
outcome: A 24-core ARC4 key-search engine on an FPGA that found the demo key in about 2 seconds on the board, down from about 35 seconds with my 2-core design.
metrics: ["24 cores", "17.5× faster than 2 cores", "Fmax 92 MHz"]
tech: [SystemVerilog, FPGA, DE1-SoC, Quartus Prime]
skills: [ModelSim]
githubUrl: https://github.com/owen-wangg/arc4-decryption-engine
featured: false
date: 2025-11-01
diagram: arc4
demo: arc4
---

## The idea

Brute-forcing an ARC4 key is embarrassingly parallel, but only if the cores don't fight over memory.

## Design

- **No shared bus.** Each of the 24 cores gets its own distributed M10K memory, which removes bus contention entirely.
- **Leaner state machines.** I cut states from the KSA and PRGA stages. The design meets timing with an Fmax of 92 MHz against its 50 MHz clock.
- **Skip bad keys early.** A runtime ASCII check moves to the next key as soon as decrypted output can't be valid text.
- **Report instantly.** A success register latches the key the moment one core finds it.
- **No reset between runs.** A mailbox protocol lets a host load a ciphertext, start the search and read back the key, then send the next one.

## Result

On the DE1-SoC, the demo key took about 35 seconds with my 2-core design and about 2.0 seconds with the 24-core one: roughly 17.5× faster. The memories are runtime-modifiable, so I loaded ciphertexts through the In-System Memory Content Editor while testing on the board.

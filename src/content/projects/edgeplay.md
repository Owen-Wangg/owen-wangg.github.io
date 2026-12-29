---
title: Edgeplay
role: Solo build in Swift and Python
outcome: An exact blackjack odds engine and card reader for an iPhone and smart glasses, matching a published reference to within a millionth on all 1,650 cells.
metrics: ["281 tests", "1,650 cells within 1e-6", "3% → 61% on real photos"]
tech: [Swift 6, Swift Testing, Python, YOLO, SwiftUI, Core ML]
featured: true
date: 2026-12-18
ongoing: true
diagram: edgeplay
---

## What it is

A personal research project: a blackjack table-analysis aid for one person at home, on an iPhone and Ray-Ban Meta glasses. The camera reads the cards, I confirm them, and an exact math engine works out the expected value of every legal action from every card seen since the shuffle. The explanations are built only from the engine's numbers, so no model ever produces a number.

It's a prototype. The Swift package and its command-line tool build and pass their tests on Windows. The iOS app is written, but it needs a Mac to compile, so it hasn't run on a phone or the glasses yet. The repository is private, so there is no code link.

## Exact math

- **Odds from the actual shoe.** For each hand, the engine computes stand, hit, double and split from the exact cards left, along with the dealer's final-total probabilities, a generated basic-strategy chart and the return of the whole game.
- **Checked against a published table.** All 1,650 stand, hit and double cells of the Wizard of Odds six-deck table match within 1e-6. The worst is off by 6.2e-7.
- **Checked against a simulation.** A seeded 500-million-round run gives a house edge of −0.401% ± 0.010%, and the engine's exact −0.404% falls inside it.
- **It found an error in the reference.** The published values for splitting tens were lower than the worst resplit policy the page's own rules allow. A 4-million-round simulation landed 59 standard errors from the published number and within a quarter of one from the engine's.
- **Counting.** The shoe and the Hi-Lo count carry across rounds until a shuffle, and a "counter vs exact" line shows how much a Hi-Lo player using the standard Illustrious 18 and Fab 4 deviations gives up, per decision and per session.

## A card reader trained on generated images

There's no labelled set of photos of my table, so I wrote a generator of synthetic table scenes and trained a small YOLO26n detector on it (5.5 MB). It's scored on a public set of real photos of a deck it never trains on. The first model read 93% of cards on synthetic test scenes and 3.1% on the real photos.

I closed most of that gap as a log of experiments, each with a hypothesis, a keep rule set before the run and confidence intervals on paired before-and-after scores. Each fix came from a diagnosis: a controlled render that changed one factor at a time to find what the model was getting wrong.

| Model | What changed | Real photos |
|---|---|---|
| v2 | Synthetic scenes only | 3.1% |
| v3 | Cards dealt from four real, permissively licensed deck designs | 17.8% |
| v4 | Dark, dull red ink, because it told red suits from black by hue | 23.5% |
| v5 | Rows of large dealt cards and phone-style sharpening | 39.5% |
| v6 | Card sizes matched to the test photos | 49.6% |
| v7 | Longer training on the same scenes | 50.9% |
| v8 | Decks with a flat-topped 3, which it had read as a 5 | 60.7% |

61% isn't good enough for live use, so cards are entered and confirmed by hand until the detector is trained on real photos.

## From camera to advice

- **Tracker.** Pairs the two corner indices of each card, follows the card across frames and votes over time. It only proposes cards. On 30 replayed synthetic sequences it reports 165 of 173 cards correctly.
- **Session log.** An append-only event log. Undo is an event that revokes an earlier one, so a correction recomputes everything after it, and a session survives a crash and a relaunch.
- **Readiness gate.** No recommendation is shown while any card is unconfirmed.
- **Speed.** A dealer-probability cache cut the slowest of 640 screen cases from 908 ms to 243 ms on my laptop, and later decisions in a round take 2.1 ms or less. That's still over the 50 ms budget I set for the phone, and it hasn't been measured on an iPhone.

## Testing

281 tests in Swift Testing across seven targets, all passing on Windows, including the full reference table and replays of recorded tracker sequences. The core targets import only Foundation, so all of the logic is tested without a phone, under Swift 6's strict concurrency checks.

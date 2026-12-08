/**
 * A clock-edge model of the baccarat repo's task5: statemachine.sv's states
 * and Moore outputs, the datapath's six reg4 card registers, scorehand.sv and
 * card7seg.sv. Each call to clock() is one rising edge of KEY0.
 *
 * Cards are 1-13 (A, 2-10, J, Q, K) and 0 means no card. A register loads on
 * the edge that leaves its dealing state, so a card appears one press after
 * its state is entered.
 */

export type State =
  | 'WAIT' | 'P1' | 'D1' | 'P2' | 'D2' | 'EVAL' | 'NATURAL'
  | 'P3' | 'P3_CHECK' | 'D3' | 'SCORE';

export type Hand = 'player' | 'dealer';

/** States in the order the README's table lists them. */
export const STATES: readonly State[] = [
  'WAIT', 'P1', 'D1', 'P2', 'D2', 'EVAL', 'NATURAL', 'P3', 'P3_CHECK', 'D3', 'SCORE',
];

export const STATE_TEXT: Record<State, string> = {
  WAIT: 'Reset state. The next press starts the deal.',
  P1: 'load_pcard1 is high: the next press loads the player’s first card.',
  D1: 'load_dcard1 is high: the next press loads the dealer’s first card.',
  P2: 'load_pcard2 is high: the next press loads the player’s second card.',
  D2: 'load_dcard2 is high: the next press loads the dealer’s second card.',
  EVAL: 'Check for a natural, otherwise decide who draws a third card.',
  NATURAL: 'A natural: the winner lights are on. The next press goes to SCORE.',
  P3: 'load_pcard3 is high: the next press loads the player’s third card.',
  P3_CHECK: 'Apply the dealer’s drawing table to the player’s third card.',
  D3: 'load_dcard3 is high: the next press loads the dealer’s third card.',
  SCORE: 'Final result on the winner lights. Holds until reset.',
};

/** card7seg.sv: active-low segments, bit 0 = a (top) ... bit 6 = g (middle). */
export const SEG7: readonly number[] = [
  0b1111111, // blank
  0b0001000, // A
  0b0100100, // 2
  0b0110000, // 3
  0b0011001, // 4
  0b0010010, // 5
  0b0000010, // 6
  0b1111000, // 7
  0b0000000, // 8
  0b0010000, // 9
  0b1000000, // 10 shows 0
  0b1100001, // J
  0b0011000, // Q shows q
  0b0001001, // K shows H
];

export const CARD_NAMES = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

/** scorehand.sv: A-9 count face value, 10/J/Q/K and no card count 0. */
export const points = (card: number): number => (card >= 1 && card <= 9 ? card : 0);
export const score = (cards: readonly number[]): number => cards.reduce((s, c) => s + points(c), 0) % 10;

/** The dealer's drawing table from statemachine.sv's P3_CHECK state. */
export function dealerDraws(dscore: number, pcard3: number): boolean {
  switch (dscore) {
    case 7: return false;
    case 6: return pcard3 === 6 || pcard3 === 7;
    case 5: return pcard3 >= 4 && pcard3 <= 7;
    case 4: return pcard3 >= 2 && pcard3 <= 7;
    case 3: return pcard3 !== 8;
    default: return true; // 0-2 (8 and 9 never get here)
  }
}

/** Which register each dealing state loads. */
const LOADS: Partial<Record<State, { hand: Hand; slot: 0 | 1 | 2 }>> = {
  P1: { hand: 'player', slot: 0 },
  D1: { hand: 'dealer', slot: 0 },
  P2: { hand: 'player', slot: 1 },
  D2: { hand: 'dealer', slot: 1 },
  P3: { hand: 'player', slot: 2 },
  D3: { hand: 'dealer', slot: 2 },
};

export interface Edge {
  from: State;
  to: State;
  loaded?: { hand: Hand; slot: number; card: number };
  /** Why the FSM branched, for EVAL and P3_CHECK. */
  reason?: string;
}

export class Baccarat {
  state: State = 'WAIT';
  player = [0, 0, 0];
  dealer = [0, 0, 0];
  presses = 0;

  get pscore(): number { return score(this.player); }
  get dscore(): number { return score(this.dealer); }

  /** The register the next press will load, if any. */
  get pendingLoad(): { hand: Hand; slot: 0 | 1 | 2 } | undefined {
    return LOADS[this.state];
  }

  get done(): boolean { return this.state === 'SCORE'; }

  /** LEDR8 (player) and LEDR9 (dealer): both on for a tie. */
  get lights(): { player: boolean; dealer: boolean } {
    if (this.state !== 'NATURAL' && this.state !== 'SCORE') return { player: false, dealer: false };
    const p = this.pscore, d = this.dscore;
    return { player: p >= d, dealer: d >= p };
  }

  /** LEDR[9:0] as a number: win lights, then dscore and pscore in binary. */
  get ledr(): number {
    const l = this.lights;
    return (+l.dealer << 9) | (+l.player << 8) | (this.dscore << 4) | this.pscore;
  }

  private next(): { to: State; reason?: string } {
    const p = this.pscore, d = this.dscore;
    switch (this.state) {
      case 'WAIT': return { to: 'P1' };
      case 'P1': return { to: 'D1' };
      case 'D1': return { to: 'P2' };
      case 'P2': return { to: 'D2' };
      case 'D2': return { to: 'EVAL' };
      case 'EVAL':
        if (p >= 8 || d >= 8) return { to: 'NATURAL', reason: `Natural: player ${p}, dealer ${d}. No more cards.` };
        if (p >= 6) {
          return d <= 5
            ? { to: 'D3', reason: `Player stands on ${p}; dealer has ${d}, so only the dealer draws.` }
            : { to: 'SCORE', reason: `Player stands on ${p}; dealer stands on ${d}.` };
        }
        return { to: 'P3', reason: `Player has ${p}, so the player draws a third card.` };
      case 'P3': return { to: 'P3_CHECK' };
      case 'P3_CHECK': {
        const c = this.player[2];
        const draws = dealerDraws(d, c);
        return {
          to: draws ? 'D3' : 'SCORE',
          reason: `Player’s third card is ${CARD_NAMES[c]}; dealer has ${d}, so the dealer ${draws ? 'draws' : 'stands'}.`,
        };
      }
      default: return { to: 'SCORE' };
    }
  }

  /** One rising edge of KEY0. `card` is the dealcard counter's value at the edge. */
  clock(card: number): Edge {
    const from = this.state;
    const { to, reason } = this.next();
    const load = LOADS[from];
    const edge: Edge = { from, to, reason };
    if (load) {
      (load.hand === 'player' ? this.player : this.dealer)[load.slot] = card;
      edge.loaded = { ...load, card };
    }
    this.state = to;
    this.presses++;
    return edge;
  }

  /** KEY3: synchronous reset of the FSM and all six card registers. */
  reset(): void {
    this.state = 'WAIT';
    this.player = [0, 0, 0];
    this.dealer = [0, 0, 0];
    this.presses = 0;
  }
}

/** Seven-segment outline points in a 60 x 100 box, segments a-g in bit order. */
export const SEGMENT_POINTS: readonly string[] = [
  '15,4 45,4 50,9 45,14 15,14 10,9', // a
  '51,10 56,15 56,45 51,50 46,45 46,15', // b
  '51,50 56,55 56,85 51,90 46,85 46,55', // c
  '15,86 45,86 50,91 45,96 15,96 10,91', // d
  '9,50 14,55 14,85 9,90 4,85 4,55', // e
  '9,10 14,15 14,45 9,50 4,45 4,15', // f
  '15,45 45,45 50,50 45,55 15,55 10,50', // g
];

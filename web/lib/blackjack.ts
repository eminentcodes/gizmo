import type { Outcome, TableGame } from "./types";

export const DECK_SIZE = 52;
export const MIN_WAGER = 100_000;
export const MAX_WAGER = 10_000_000;
export const MAX_CLIENT_SEED_LEN = 64;

const RANK_LABELS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const SUIT_SYMBOLS = ["\u2663", "\u2666", "\u2665", "\u2660"];
const SUIT_NAMES = ["clubs", "diamonds", "hearts", "spades"];

export interface SuitInfo {
  symbol: string;
  name: string;
  red: boolean;
}

export function cardSuitIndex(card: number): number {
  return Math.floor(card / 13);
}

export function cardRankIndex(card: number): number {
  return card % 13;
}

export function cardRank(card: number): string {
  if (card < 0 || card > 51) return "?";
  return RANK_LABELS[card % 13];
}

export function cardSuit(card: number): SuitInfo {
  const suit = cardSuitIndex(card);
  return {
    symbol: SUIT_SYMBOLS[suit] ?? "?",
    name: SUIT_NAMES[suit] ?? "unknown",
    red: suit === 1 || suit === 2,
  };
}

export function cardLabel(card: number): string {
  if (card < 0 || card > 51) return "?";
  return cardRank(card) + cardSuit(card).symbol;
}

export function cardPoints(card: number): number {
  const rank = card % 13;
  if (rank <= 8) return rank + 2;
  if (rank === 12) return 11;
  return 10;
}

export function handValue(cards: number[]): number {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card % 13 === 12) aces += 1;
    total += cardPoints(card);
  }
  while (aces > 0 && total > 21) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

export function isSoftHand(cards: number[]): boolean {
  let hard = 0;
  let hasAce = false;
  for (const card of cards) {
    if (card % 13 === 12) {
      hasAce = true;
      hard += 1;
    } else {
      hard += cardPoints(card);
    }
  }
  return hasAce && hard + 10 <= 21;
}

export function isNatural(cards: number[]): boolean {
  return cards.length === 2 && handValue(cards) === 21;
}

export function payoutFor(outcome: string, wager: number, natural: boolean): number {
  if (wager <= 0) return 0;
  if (outcome === "push") return wager;
  if (outcome !== "win") return 0;
  if (natural) return Math.floor((wager * 5) / 2);
  return wager * 2;
}

// ---------------------------------------------------------------------------
// Provably fair shuffle: a bit-for-bit TypeScript port of cards/deck.gno.
// ---------------------------------------------------------------------------

const MASK_64 = (1n << 64n) - 1n;
const SPLITMIX_GAMMA = 0x9e3779b97f4a7c15n;
const SPLITMIX_MUL_1 = 0xbf58476d1ce4e5b9n;
const SPLITMIX_MUL_2 = 0x94d049bb133111ebn;

function splitMixNext(state: bigint): [bigint, bigint] {
  let next = (state + SPLITMIX_GAMMA) & MASK_64;
  let z = next;
  z = ((z ^ (z >> 30n)) * SPLITMIX_MUL_1) & MASK_64;
  z = ((z ^ (z >> 27n)) * SPLITMIX_MUL_2) & MASK_64;
  z = (z ^ (z >> 31n)) & MASK_64;
  return [next, z];
}

export function solveDeck(seed: bigint | string): number[] {
  let state = BigInt(seed) & MASK_64;
  const deck = Array.from({ length: DECK_SIZE }, (_, index) => index);
  for (let i = deck.length - 1; i > 0; i--) {
    const value = splitMixNext(state);
    state = value[0];
    const j = Number(value[1] % BigInt(i + 1));
    const swap = deck[i];
    deck[i] = deck[j];
    deck[j] = swap;
  }
  return deck;
}

export interface VerifyResult {
  verifiable: boolean;
  ok: boolean;
  expectedDeck: number[] | null;
  reason: string;
}

export function verifyReveal(game: Pick<TableGame, "seed" | "hand" | "dealer" | "deck">): VerifyResult {
  if (!game.seed || !game.deck || game.hand.length < 2 || game.dealer.length < 2) {
    return { verifiable: false, ok: false, expectedDeck: null, reason: "The seed and deck are revealed when a hand settles." };
  }
  if (!/^\d+$/.test(game.seed)) {
    return { verifiable: false, ok: false, expectedDeck: null, reason: "Seed is not a decimal uint64." };
  }

  const expected = solveDeck(game.seed);
  // Deal order in cards.gno: player, dealer, player, dealer, then all player
  // hits, then all dealer hits. Every draw pops the last card of the deck.
  const drawn = [
    game.hand[0],
    game.dealer[0],
    game.hand[1],
    game.dealer[1],
    ...game.hand.slice(2),
    ...game.dealer.slice(2),
  ];

  if (drawn.length + game.deck.length !== DECK_SIZE) {
    return { verifiable: true, ok: false, expectedDeck: expected, reason: "Card count does not add up to 52." };
  }
  for (let i = 0; i < drawn.length; i++) {
    if (drawn[i] !== expected[DECK_SIZE - 1 - i]) {
      return {
        verifiable: true,
        ok: false,
        expectedDeck: expected,
        reason: `Card ${i + 1} in the deal order does not match SolveDeck(seed).`,
      };
    }
  }
  for (let i = 0; i < game.deck.length; i++) {
    if (game.deck[i] !== expected[i]) {
      return {
        verifiable: true,
        ok: false,
        expectedDeck: expected,
        reason: "The remaining deck does not match SolveDeck(seed).",
      };
    }
  }
  return {
    verifiable: true,
    ok: true,
    expectedDeck: expected,
    reason: "Deal order and remaining deck match SolveDeck(seed) exactly.",
  };
}

export function generateSeed(): string {
  if (typeof globalThis.crypto !== "undefined" && "getRandomValues" in globalThis.crypto) {
    const words = new Uint32Array(2);
    globalThis.crypto.getRandomValues(words);
    const value = (BigInt(words[0]) << 32n) | BigInt(words[1]);
    return value.toString();
  }
  return ((BigInt(Date.now()) * SPLITMIX_GAMMA) & MASK_64).toString();
}

export function randomClientSeed(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let out = "gizmo-";
  if (typeof globalThis.crypto !== "undefined" && "getRandomValues" in globalThis.crypto) {
    const bytes = new Uint8Array(10);
    globalThis.crypto.getRandomValues(bytes);
    for (const byte of bytes) out += alphabet[byte % alphabet.length];
    return out;
  }
  for (let i = 0; i < 10; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export function sanitizeClientSeed(value: string): string {
  return value.trim().slice(0, MAX_CLIENT_SEED_LEN);
}

// ---------------------------------------------------------------------------
// Local demo table. Rules and payout math mirror cards.gno so the browser
// demo behaves exactly like the realm, without needing a wallet.
// ---------------------------------------------------------------------------

export interface DemoHand extends TableGame {
  seed: string;
  clientSeed: string;
  deck: number[];
}

function nowUnix(): number {
  return Math.floor(Date.now() / 1000);
}

function settleDemo(hand: DemoHand, outcome: Outcome, natural: boolean, detail: string): DemoHand {
  return {
    ...hand,
    status: "done",
    dealerHidden: false,
    dealerTotal: handValue(hand.dealer),
    playerTotal: handValue(hand.hand),
    outcome,
    payout: payoutFor(outcome, hand.wager, natural),
    detail,
    settledAt: nowUnix(),
  };
}

function resolveDealerDemo(hand: DemoHand): DemoHand {
  const dealer = [...hand.dealer];
  const deck = [...hand.deck];
  while (handValue(dealer) < 17) {
    const card = deck.pop();
    if (card === undefined) break;
    dealer.push(card);
  }
  const withDealer: DemoHand = {
    ...hand,
    dealer,
    deck,
    dealerTotal: handValue(dealer),
    playerTotal: handValue(hand.hand),
  };
  const playerTotal = handValue(withDealer.hand);
  const dealerTotal = handValue(dealer);
  if (dealerTotal > 21) return settleDemo(withDealer, "win", false, `dealer busts with ${dealerTotal}`);
  if (playerTotal > dealerTotal) {
    return settleDemo(withDealer, "win", false, `player ${playerTotal} beats dealer ${dealerTotal}`);
  }
  if (playerTotal < dealerTotal) {
    return settleDemo(withDealer, "loss", false, `dealer ${dealerTotal} beats player ${playerTotal}`);
  }
  return settleDemo(withDealer, "push", false, `push on ${playerTotal}`);
}

export function startDemoHand(wager: number, clientSeed: string, player = "demo-table"): DemoHand {
  const practice = wager === 0;
  const safeWager = practice ? 0 : Math.min(MAX_WAGER, Math.max(MIN_WAGER, Math.floor(wager)));
  const seed = generateSeed();
  const deck = solveDeck(seed);
  const hand = [deck[DECK_SIZE - 1], deck[DECK_SIZE - 3]];
  const dealer = [deck[DECK_SIZE - 2], deck[DECK_SIZE - 4]];
  const remaining = deck.slice(0, DECK_SIZE - 4);
  const base: DemoHand = {
    player,
    wager: safeWager,
    practice,
    status: "player",
    seed,
    clientSeed: sanitizeClientSeed(clientSeed),
    hand,
    dealer,
    deck: remaining,
    dealerHidden: true,
    playerTotal: handValue(hand),
    dealerTotal: handValue([dealer[0]]),
    playerNatural: isNatural(hand),
    outcome: "",
    payout: 0,
    detail: "",
    startedAt: nowUnix(),
    settledAt: 0,
  };

  const playerNatural = isNatural(base.hand);
  const dealerNatural = isNatural(base.dealer);
  if (playerNatural && dealerNatural) return settleDemo(base, "push", false, "both natural 21");
  if (playerNatural) return settleDemo(base, "win", true, "natural blackjack");
  if (dealerNatural) return settleDemo(base, "loss", false, "dealer natural blackjack");
  return base;
}

export function hitDemoHand(hand: DemoHand): DemoHand {
  if (hand.status !== "player") return hand;
  const deck = [...hand.deck];
  const card = deck.pop();
  if (card === undefined) return hand;
  const cards = [...hand.hand, card];
  const total = handValue(cards);
  const next: DemoHand = {
    ...hand,
    hand: cards,
    deck,
    playerTotal: total,
    playerNatural: false,
  };
  if (total > 21) return settleDemo(next, "loss", false, `bust with ${total}`);
  if (total === 21) return resolveDealerDemo(next);
  return next;
}

export function standDemoHand(hand: DemoHand): DemoHand {
  if (hand.status !== "player") return hand;
  return resolveDealerDemo(hand);
}

// The browser always holds the full demo hand, but the table only exposes
// what a live chain view would expose: no hole card, seed, or deck until done.
export function publicDemoView(hand: DemoHand): DemoHand {
  if (hand.status === "done") return { ...hand, dealerHidden: false, dealerTotal: handValue(hand.dealer) };
  const visibleDealer = hand.dealer.slice(0, 1);
  return {
    ...hand,
    dealer: visibleDealer,
    dealerHidden: true,
    dealerTotal: handValue(visibleDealer),
    playerTotal: handValue(hand.hand),
    seed: "",
    clientSeed: "",
    deck: [],
  };
}

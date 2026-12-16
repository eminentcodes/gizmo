import type {
  GameInfo,
  HouseStats,
  HubStats,
  LeaderboardEntry,
  MatchRecord,
  PlayerProfile,
} from "./types";

const ADDRESSES = [
  "g1nkm83ukar24v9y5vz5f8s4x7cjwexe00cj45jk",
  "g1unqm8f72a73hz6ghnf6u2gwt7t5u20xdzj6pg5",
  "g1agflksqdnapd75eptmnz9g6ulx5984kre2mjaw",
  "g13h4ltmm5t397aj9d0akf8s0ex6ulmkzjrutwqz",
  "g17dna8slvr3xy5j23rgrdapk9rh67vc84waccf7",
  "g1kwehmcdly3pv66wd57pe7dxm03sr6vxepngecc",
  "g1drwvf7e6ejk5znc8usev5dl3l88gl4nz55dalt",
  "g1zgc2ru8mrcz6ypps4zp4nq7qfqg0pgrz7pjc5c",
] as const;

const DEMO_ADMIN = "g19w8putdnj03c8uw6xpu6q2z82wqhwmfvwm28e4";

export const DEMO_STATS: HubStats = {
  games: 4,
  activeGames: 1,
  players: 137,
  rounds: 1348,
  wagered: 2_218_400_000,
  paidOut: 2_164_900_000,
  totalXp: 36_285,
  admin: DEMO_ADMIN,
};

export const DEMO_GAMES: GameInfo[] = [
  {
    id: "cards",
    slug: "cards",
    name: "Gizmo Cards",
    tagline: "Thirty-second on-chain blackjack",
    modulePath: "gno.land/r/gizmo/cards",
    category: "Cards",
    minWager: 100_000,
    maxWager: 10_000_000,
    active: true,
    registeredAt: 1_797_100_000,
  },
  {
    id: "high-low",
    slug: "high-low",
    name: "High-Low",
    tagline: "Call the next card. Cash out before the run ends.",
    modulePath: "gno.land/r/gizmo/highlow",
    category: "Cards",
    minWager: 100_000,
    maxWager: 5_000_000,
    active: false,
    registeredAt: 0,
  },
  {
    id: "gnodice",
    slug: "gnodice",
    name: "GnoDice",
    tagline: "Roll over or under a target. Every roll replayable.",
    modulePath: "gno.land/r/gizmo/dice",
    category: "Dice",
    minWager: 100_000,
    maxWager: 10_000_000,
    active: false,
    registeredAt: 0,
  },
  {
    id: "mines",
    slug: "mines",
    name: "Mines",
    tagline: "Reveal tiles, build a multiplier, step off the grid.",
    modulePath: "gno.land/r/gizmo/mines",
    category: "Grid",
    minWager: 100_000,
    maxWager: 5_000_000,
    active: false,
    registeredAt: 0,
  },
];

export const DEMO_HOUSE: HouseStats = {
  gameId: "cards",
  name: "On-Chain Blackjack",
  houseBankroll: 184_500_000,
  minWager: 100_000,
  maxWager: 10_000_000,
  totalRounds: 1348,
  totalWagered: 2_218_400_000,
  totalPaid: 2_164_900_000,
  totalFunded: 250_000_000,
  totalWithdrawn: 12_500_000,
  activeTables: 3,
  admin: DEMO_ADMIN,
};

export const DEMO_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, address: ADDRESSES[0], xp: 4820, gamesPlayed: 118, wins: 63, winRateBps: 5338, bestStreak: 7 },
  { rank: 2, address: ADDRESSES[1], xp: 3715, gamesPlayed: 96, wins: 49, winRateBps: 5104, bestStreak: 6 },
  { rank: 3, address: ADDRESSES[2], xp: 2960, gamesPlayed: 81, wins: 40, winRateBps: 4938, bestStreak: 5 },
  { rank: 4, address: ADDRESSES[3], xp: 1845, gamesPlayed: 54, wins: 25, winRateBps: 4629, bestStreak: 4 },
  { rank: 5, address: ADDRESSES[4], xp: 1290, gamesPlayed: 39, wins: 18, winRateBps: 4615, bestStreak: 3 },
  { rank: 6, address: ADDRESSES[5], xp: 870, gamesPlayed: 27, wins: 12, winRateBps: 4444, bestStreak: 3 },
  { rank: 7, address: ADDRESSES[6], xp: 460, gamesPlayed: 17, wins: 7, winRateBps: 4117, bestStreak: 2 },
  { rank: 8, address: ADDRESSES[7], xp: 235, gamesPlayed: 11, wins: 4, winRateBps: 3636, bestStreak: 2 },
];

interface DemoProfileDetail {
  pushes: number;
  practiceGames: number;
  wagered: number;
  won: number;
  streak: number;
  lastPlayed: number;
}

const PROFILE_DETAILS: DemoProfileDetail[] = [
  { pushes: 4, practiceGames: 19, wagered: 148_600_000, won: 163_800_000, streak: 3, lastPlayed: 1_797_334_800 },
  { pushes: 3, practiceGames: 14, wagered: 92_400_000, won: 98_150_000, streak: 0, lastPlayed: 1_797_332_100 },
  { pushes: 2, practiceGames: 11, wagered: 71_900_000, won: 75_300_000, streak: 2, lastPlayed: 1_797_329_600 },
  { pushes: 1, practiceGames: 8, wagered: 42_600_000, won: 44_100_000, streak: 1, lastPlayed: 1_797_326_400 },
  { pushes: 2, practiceGames: 6, wagered: 27_800_000, won: 28_950_000, streak: 0, lastPlayed: 1_797_322_800 },
  { pushes: 0, practiceGames: 5, wagered: 16_450_000, won: 17_200_000, streak: 1, lastPlayed: 1_797_319_500 },
  { pushes: 1, practiceGames: 3, wagered: 8_700_000, won: 8_260_000, streak: 0, lastPlayed: 1_797_315_200 },
  { pushes: 0, practiceGames: 2, wagered: 4_150_000, won: 3_480_000, streak: 0, lastPlayed: 1_797_311_000 },
];

export const DEMO_RECENT_MATCHES: MatchRecord[] = [
  { seq: 1348, player: ADDRESSES[0], gameId: "cards", outcome: "win", wager: 2_000_000, payout: 5_000_000, practice: false, detail: "natural blackjack", height: 6_482_191 },
  { seq: 1347, player: ADDRESSES[2], gameId: "cards", outcome: "loss", wager: 500_000, payout: 0, practice: false, detail: "dealer 20 beats player 18", height: 6_482_186 },
  { seq: 1346, player: ADDRESSES[1], gameId: "cards", outcome: "win", wager: 1_000_000, payout: 2_000_000, practice: false, detail: "dealer busts with 24", height: 6_482_180 },
  { seq: 1345, player: ADDRESSES[4], gameId: "cards", outcome: "push", wager: 1_000_000, payout: 1_000_000, practice: false, detail: "push on 19", height: 6_482_174 },
  { seq: 1344, player: ADDRESSES[0], gameId: "cards", outcome: "win", wager: 500_000, payout: 1_000_000, practice: false, detail: "player 20 beats dealer 17", height: 6_482_169 },
  { seq: 1343, player: ADDRESSES[5], gameId: "cards", outcome: "loss", wager: 100_000, payout: 0, practice: false, detail: "bust with 22", height: 6_482_161 },
  { seq: 1342, player: ADDRESSES[2], gameId: "cards", outcome: "win", wager: 2_500_000, payout: 6_250_000, practice: false, detail: "natural blackjack", height: 6_482_155 },
  { seq: 1341, player: ADDRESSES[3], gameId: "cards", outcome: "win", wager: 0, payout: 0, practice: true, detail: "dealer busts with 23", height: 6_482_150 },
];

export function getDemoPlayer(address: string): PlayerProfile | null {
  const index = DEMO_LEADERBOARD.findIndex((entry) => entry.address === address);
  if (index < 0) return null;
  const entry = DEMO_LEADERBOARD[index];
  const detail = PROFILE_DETAILS[index];
  return {
    address: entry.address,
    gamesPlayed: entry.gamesPlayed,
    practiceGames: detail.practiceGames,
    wins: entry.wins,
    losses: entry.gamesPlayed - entry.wins - detail.pushes,
    pushes: detail.pushes,
    xp: entry.xp,
    wagered: detail.wagered,
    won: detail.won,
    streak: detail.streak,
    bestStreak: entry.bestStreak,
    winRateBps: entry.winRateBps,
    lastPlayed: detail.lastPlayed,
  };
}

const EXTRA_HISTORY: Array<Pick<MatchRecord, "outcome" | "wager" | "payout" | "detail" | "practice">> = [
  { outcome: "win", wager: 1_000_000, payout: 2_000_000, detail: "player 19 beats dealer 17", practice: false },
  { outcome: "loss", wager: 500_000, payout: 0, detail: "dealer 21 beats player 18", practice: false },
  { outcome: "win", wager: 0, payout: 0, detail: "dealer busts with 25", practice: true },
  { outcome: "push", wager: 500_000, payout: 500_000, detail: "push on 20", practice: false },
  { outcome: "win", wager: 2_000_000, payout: 4_000_000, detail: "dealer busts with 22", practice: false },
  { outcome: "loss", wager: 100_000, payout: 0, detail: "bust with 23", practice: false },
];

export function getDemoMatches(address: string): MatchRecord[] {
  const index = DEMO_LEADERBOARD.findIndex((entry) => entry.address === address);
  if (index < 0) return [];
  const known = DEMO_RECENT_MATCHES.filter((match) => match.player === address);
  const generated: MatchRecord[] = [];
  for (let i = 0; known.length + generated.length < 6 && i < EXTRA_HISTORY.length; i++) {
    const template = EXTRA_HISTORY[(i + index) % EXTRA_HISTORY.length];
    const seq = 1322 - index * 9 - i;
    generated.push({
      ...template,
      seq,
      player: address,
      gameId: "cards",
      height: 6_481_000 - index * 40 - i * 7,
    });
  }
  return [...known, ...generated];
}

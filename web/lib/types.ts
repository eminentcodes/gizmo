export type Outcome = "win" | "loss" | "push";
export type PlayMode = "demo" | "chain";

export interface HubStats {
  games: number;
  activeGames: number;
  players: number;
  rounds: number;
  wagered: number;
  paidOut: number;
  totalXp: number;
  admin: string;
}

export interface GameInfo {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  modulePath: string;
  category: string;
  minWager: number;
  maxWager: number;
  active: boolean;
  registeredAt: number;
}

export interface LeaderboardEntry {
  rank: number;
  address: string;
  xp: number;
  gamesPlayed: number;
  wins: number;
  winRateBps: number;
  bestStreak: number;
}

export interface MatchRecord {
  seq: number;
  player: string;
  gameId: string;
  outcome: Outcome | string;
  wager: number;
  payout: number;
  practice: boolean;
  detail: string;
  height: number;
}

export interface PlayerProfile {
  address: string;
  gamesPlayed: number;
  practiceGames: number;
  wins: number;
  losses: number;
  pushes: number;
  xp: number;
  wagered: number;
  won: number;
  streak: number;
  bestStreak: number;
  winRateBps: number;
  lastPlayed: number;
}

export interface PlayerResponse {
  found: boolean;
  profile: PlayerProfile | null;
}

export interface HouseStats {
  gameId: string;
  name: string;
  houseBankroll: number;
  minWager: number;
  maxWager: number;
  totalRounds: number;
  totalWagered: number;
  totalPaid: number;
  totalFunded: number;
  totalWithdrawn: number;
  activeTables: number;
  admin: string;
}

export interface TableGame {
  player: string;
  wager: number;
  practice: boolean;
  status: "player" | "done" | string;
  hand: number[];
  dealer: number[];
  dealerHidden: boolean;
  playerTotal: number;
  dealerTotal: number;
  playerNatural: boolean;
  outcome: Outcome | string;
  payout: number;
  detail: string;
  startedAt: number;
  settledAt: number;
  seed?: string;
  clientSeed?: string;
  deck?: number[];
}

export interface TableSnapshot {
  active: boolean;
  game?: TableGame;
  last?: TableGame | null;
}

export type DataSource = "chain" | "demo";

export interface SourceMeta {
  source: DataSource;
  reason?: string;
}

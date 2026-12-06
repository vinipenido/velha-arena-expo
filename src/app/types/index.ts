export type PlayerSymbol = 'X' | 'O';
export type CellValue = PlayerSymbol | null;
export type BoardState = CellValue[];
export type Difficulty = 'easy' | 'medium' | 'hard';
export type MatchStatus = 'waiting' | 'playing' | 'finished';
export type MatchWinner = PlayerSymbol | 'draw' | null;

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  score: number;
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RankedUser extends UserProfile {
  position: number;
  isCurrentUser: boolean;
}

export interface RankingWindowResult {
  entries: RankedUser[];
  totalPlayers: number;
  currentUserPosition: number | null;
}

export interface MatchPlayer {
  uid: string;
  name: string;
}

export interface SeriesScore {
  X: number;
  O: number;
  draws: number;
}

export interface MultiplayerMatch {
  id: string;
  code: string;
  playerX: MatchPlayer;
  playerO: MatchPlayer | null;
  participantUids: string[];
  board: BoardState;
  currentTurn: PlayerSymbol;
  startingSymbol: PlayerSymbol;
  status: MatchStatus;
  winner: MatchWinner;
  winningLine: number[] | null;
  roundNumber: number;
  seriesScore: SeriesScore;
  scoredBy: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

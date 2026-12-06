import type {
  BoardState,
  Difficulty,
  MatchWinner,
  PlayerSymbol,
  RankedUser,
  RankingWindowResult,
  UserProfile,
} from '../types';

export const WINNING_COMBINATIONS: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Fácil',
  medium: 'Médio',
  hard: 'Difícil',
};

export const DIFFICULTY_POINTS: Record<Difficulty, number> = {
  easy: 10,
  medium: 20,
  hard: 30,
};

export const MULTIPLAYER_WIN_POINTS = 30;

export function createEmptyBoard(): BoardState {
  return Array<null>(9).fill(null);
}

export function evaluateBoard(board: BoardState): {
  winner: MatchWinner;
  winningLine: number[] | null;
} {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], winningLine: combo };
    }
  }

  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', winningLine: null };
  }

  return { winner: null, winningLine: null };
}

function getAvailableMoves(board: BoardState): number[] {
  const moves: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) moves.push(i);
  }
  return moves;
}

function findImmediateWinningMove(
  board: BoardState,
  symbol: PlayerSymbol
): number | null {
  for (const idx of getAvailableMoves(board)) {
    const copy = [...board];
    copy[idx] = symbol;
    if (evaluateBoard(copy).winner === symbol) {
      return idx;
    }
  }
  return null;
}

function minimax(
  board: BoardState,
  depth: number,
  isMaximizing: boolean,
  cpuSymbol: PlayerSymbol,
  humanSymbol: PlayerSymbol
): number {
  const { winner } = evaluateBoard(board);
  if (winner === cpuSymbol) return 10 - depth;
  if (winner === humanSymbol) return depth - 10;
  if (winner === 'draw') return 0;

  const available = getAvailableMoves(board);

  if (isMaximizing) {
    let best = -Infinity;
    for (const idx of available) {
      board[idx] = cpuSymbol;
      best = Math.max(best, minimax(board, depth + 1, false, cpuSymbol, humanSymbol));
      board[idx] = null;
    }
    return best;
  }

  let best = Infinity;
  for (const idx of available) {
    board[idx] = humanSymbol;
    best = Math.min(best, minimax(board, depth + 1, true, cpuSymbol, humanSymbol));
    board[idx] = null;
  }
  return best;
}

function findBestMinimaxMove(
  board: BoardState,
  cpuSymbol: PlayerSymbol
): number | null {
  const available = getAvailableMoves(board);
  if (available.length === 0) return null;

  const humanSymbol: PlayerSymbol = cpuSymbol === 'X' ? 'O' : 'X';
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const idx of available) {
    const copy = [...board];
    copy[idx] = cpuSymbol;
    const score = minimax(copy, 0, false, cpuSymbol, humanSymbol);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

export function chooseCpuMove(
  board: BoardState,
  cpuSymbol: PlayerSymbol,
  difficulty: Difficulty
): number | null {
  const available = getAvailableMoves(board);
  if (available.length === 0) return null;

  const humanSymbol: PlayerSymbol = cpuSymbol === 'X' ? 'O' : 'X';

  if (difficulty === 'easy') {
    return available[Math.floor(Math.random() * available.length)];
  }

  if (difficulty === 'medium') {
    const winMove = findImmediateWinningMove(board, cpuSymbol);
    if (winMove !== null) return winMove;

    if (Math.random() < 0.75) {
      const blockMove = findImmediateWinningMove(board, humanSymbol);
      if (blockMove !== null) return blockMove;
    }

    if (board[4] === null && Math.random() < 0.5) {
      return 4;
    }

    return available[Math.floor(Math.random() * available.length)];
  }

  return findBestMinimaxMove(board, cpuSymbol);
}

/**
 * Ordena os jogadores por pontuação decrescente e constrói a janela de ranking
 * com no mínimo 9 usuários (quando disponíveis): 4 acima, o usuário atual e 4 abaixo.
 */
export function buildRankingWindow(
  users: UserProfile[],
  currentUserId: string
): RankingWindowResult {
  const eligible = users.filter(
    (u) => (u.gamesPlayed ?? 0) > 0 || u.score > 0 || u.uid === currentUserId
  );

  const sorted = [...eligible].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if ((b.wins ?? 0) !== (a.wins ?? 0)) return (b.wins ?? 0) - (a.wins ?? 0);
    return a.name.localeCompare(b.name, 'pt-BR');
  });

  const totalPlayers = sorted.length;
  const myIndex = sorted.findIndex((u) => u.uid === currentUserId);
  const currentUserPosition = myIndex >= 0 ? myIndex + 1 : null;

  if (totalPlayers === 0) {
    return { entries: [], totalPlayers: 0, currentUserPosition: null };
  }

  const windowSize = 9;
  let start = 0;
  let end = totalPlayers;

  if (totalPlayers > windowSize) {
    if (myIndex === -1) {
      start = 0;
      end = windowSize;
    } else {
      start = Math.max(0, myIndex - 4);
      end = start + windowSize;
      if (end > totalPlayers) {
        end = totalPlayers;
        start = Math.max(0, end - windowSize);
      }
    }
  }

  const entries: RankedUser[] = sorted.slice(start, end).map((user, idx) => ({
    ...user,
    position: start + idx + 1,
    isCurrentUser: user.uid === currentUserId,
  }));

  return {
    entries,
    totalPlayers,
    currentUserPosition,
  };
}

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  BoardState,
  MatchPlayer,
  MultiplayerMatch,
  PlayerSymbol,
} from '../types';
import {
  createEmptyBoard,
  evaluateBoard,
  MULTIPLAYER_WIN_POINTS,
} from '../utils/gameLogic';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

function getTimestampMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (
    typeof value === 'object' &&
    value !== null &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function mapMatchDoc(id: string, data: Record<string, unknown>): MultiplayerMatch {
  return {
    id,
    code: String(data.code ?? ''),
    playerX: data.playerX as MatchPlayer,
    playerO: (data.playerO as MatchPlayer | null) ?? null,
    participantUids: Array.isArray(data.participantUids)
      ? (data.participantUids as string[])
      : [],
    board: Array.isArray(data.board)
      ? (data.board as BoardState)
      : createEmptyBoard(),
    currentTurn: (data.currentTurn as PlayerSymbol) ?? 'X',
    startingSymbol: (data.startingSymbol as PlayerSymbol) ?? 'X',
    status: (data.status as MultiplayerMatch['status']) ?? 'waiting',
    winner: (data.winner as MultiplayerMatch['winner']) ?? null,
    winningLine: Array.isArray(data.winningLine)
      ? (data.winningLine as number[])
      : null,
    roundNumber: Number(data.roundNumber ?? 1),
    seriesScore: (data.seriesScore as MultiplayerMatch['seriesScore']) ?? {
      X: 0,
      O: 0,
      draws: 0,
    },
    scoredBy: Array.isArray(data.scoredBy) ? (data.scoredBy as string[]) : [],
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export async function createMultiplayerMatch(
  creator: MatchPlayer
): Promise<{ id: string; code: string }> {
  const code = generateRoomCode();
  const docRef = await addDoc(collection(db, 'matches'), {
    code,
    playerX: creator,
    playerO: null,
    participantUids: [creator.uid],
    board: createEmptyBoard(),
    currentTurn: 'X',
    startingSymbol: 'X',
    status: 'waiting',
    winner: null,
    winningLine: null,
    roundNumber: 1,
    seriesScore: { X: 0, O: 0, draws: 0 },
    scoredBy: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return { id: docRef.id, code };
}

export async function joinMatchById(
  matchId: string,
  player: MatchPlayer
): Promise<void> {
  const matchRef = doc(db, 'matches', matchId);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(matchRef);
    if (!snap.exists()) {
      throw new Error('Partida não encontrada.');
    }

    const data = mapMatchDoc(snap.id, snap.data());

    if (data.participantUids.includes(player.uid)) {
      return;
    }

    if (data.status !== 'waiting' || data.playerO !== null) {
      throw new Error('Esta sala já está cheia ou foi finalizada.');
    }

    tx.update(matchRef, {
      playerO: player,
      participantUids: [data.playerX.uid, player.uid],
      status: 'playing',
      updatedAt: serverTimestamp(),
    });
  });
}

export async function joinMatchByCode(
  rawCode: string,
  player: MatchPlayer
): Promise<string> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    throw new Error('Informe o código da sala.');
  }

  const q = query(collection(db, 'matches'), where('code', '==', code));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    throw new Error('Nenhuma sala encontrada com este código.');
  }

  const targetDoc =
    snapshot.docs.find((d) => d.data().status === 'waiting') ?? snapshot.docs[0];

  await joinMatchById(targetDoc.id, player);
  return targetDoc.id;
}

export function subscribeOpenMatches(
  onData: (matches: MultiplayerMatch[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'matches'), where('status', '==', 'waiting'));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapMatchDoc(d.id, d.data()))
        .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function subscribeMyMatches(
  uid: string,
  onData: (matches: MultiplayerMatch[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'matches'),
    where('participantUids', 'array-contains', uid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapMatchDoc(d.id, d.data()))
        .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt));
      onData(list);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function subscribeMatch(
  matchId: string,
  onData: (match: MultiplayerMatch | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'matches', matchId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(mapMatchDoc(snapshot.id, snapshot.data()));
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function makeMultiplayerMove(
  matchId: string,
  uid: string,
  cellIndex: number
): Promise<void> {
  const matchRef = doc(db, 'matches', matchId);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(matchRef);
    if (!snap.exists()) {
      throw new Error('Partida não encontrada.');
    }

    const match = mapMatchDoc(snap.id, snap.data());

    if (match.status !== 'playing') {
      throw new Error('A partida não está em andamento.');
    }

    let mySymbol: PlayerSymbol | null = null;
    if (match.playerX.uid === uid) mySymbol = 'X';
    else if (match.playerO?.uid === uid) mySymbol = 'O';

    if (!mySymbol) {
      throw new Error('Você não participa desta partida.');
    }

    if (match.currentTurn !== mySymbol) {
      throw new Error('Aguarde a vez do outro jogador.');
    }

    if (match.board[cellIndex] !== null) {
      throw new Error('Esta casa já está ocupada.');
    }

    const nextBoard = [...match.board];
    nextBoard[cellIndex] = mySymbol;

    const { winner, winningLine } = evaluateBoard(nextBoard);

    if (winner !== null) {
      const nextSeriesScore = { ...match.seriesScore };
      if (winner === 'X') nextSeriesScore.X += 1;
      else if (winner === 'O') nextSeriesScore.O += 1;
      else nextSeriesScore.draws += 1;

      tx.update(matchRef, {
        board: nextBoard,
        status: 'finished',
        winner,
        winningLine,
        seriesScore: nextSeriesScore,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    tx.update(matchRef, {
      board: nextBoard,
      currentTurn: mySymbol === 'X' ? 'O' : 'X',
      updatedAt: serverTimestamp(),
    });
  });
}

/**
 * Sincroniza no documento do próprio usuário (users/{uid}) a pontuação e estatísticas
 * da rodada finalizada, garantindo idempotência por rodada.
 */
export async function syncMultiplayerRoundOutcome(
  matchId: string,
  uid: string
): Promise<void> {
  const matchRef = doc(db, 'matches', matchId);
  const userRef = doc(db, 'users', uid);

  await runTransaction(db, async (tx) => {
    const [matchSnap, userSnap] = await Promise.all([
      tx.get(matchRef),
      tx.get(userRef),
    ]);

    if (!matchSnap.exists() || !userSnap.exists()) return;

    const match = mapMatchDoc(matchSnap.id, matchSnap.data());
    if (match.status !== 'finished' || !match.winner) return;

    let mySymbol: PlayerSymbol | null = null;
    if (match.playerX.uid === uid) mySymbol = 'X';
    else if (match.playerO?.uid === uid) mySymbol = 'O';
    if (!mySymbol) return;

    const scoreKey = `${match.roundNumber}_${uid}`;
    if (match.scoredBy.includes(scoreKey)) return;

    const userData = userSnap.data();
    const isWin = match.winner === mySymbol;
    const isDraw = match.winner === 'draw';

    tx.update(matchRef, {
      scoredBy: [...match.scoredBy, scoreKey],
    });

    tx.update(userRef, {
      score: Number(userData.score ?? 0) + (isWin ? MULTIPLAYER_WIN_POINTS : 0),
      wins: Number(userData.wins ?? 0) + (isWin ? 1 : 0),
      losses: Number(userData.losses ?? 0) + (!isWin && !isDraw ? 1 : 0),
      draws: Number(userData.draws ?? 0) + (isDraw ? 1 : 0),
      gamesPlayed: Number(userData.gamesPlayed ?? 0) + 1,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function startNextMultiplayerRound(
  matchId: string,
  uid: string
): Promise<void> {
  const matchRef = doc(db, 'matches', matchId);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(matchRef);
    if (!snap.exists()) {
      throw new Error('Partida não encontrada.');
    }

    const match = mapMatchDoc(snap.id, snap.data());

    if (!match.participantUids.includes(uid)) {
      throw new Error('Você não participa desta partida.');
    }

    if (match.status !== 'finished' || !match.playerO) {
      throw new Error('A rodada atual ainda não foi concluída.');
    }

    const nextStarter: PlayerSymbol = match.startingSymbol === 'X' ? 'O' : 'X';

    tx.update(matchRef, {
      board: createEmptyBoard(),
      startingSymbol: nextStarter,
      currentTurn: nextStarter,
      status: 'playing',
      winner: null,
      winningLine: null,
      roundNumber: match.roundNumber + 1,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function cancelWaitingMatch(matchId: string, uid: string): Promise<void> {
  const matchRef = doc(db, 'matches', matchId);
  const snap = await runTransaction(db, async (tx) => {
    const docSnap = await tx.get(matchRef);
    if (!docSnap.exists()) return false;
    const data = mapMatchDoc(docSnap.id, docSnap.data());
    if (data.playerX.uid === uid && data.status === 'waiting') {
      return true;
    }
    return false;
  });

  if (snap) {
    await deleteDoc(matchRef);
  }
}

import {
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { RankingWindowResult, UserProfile } from '../types';
import { buildRankingWindow } from '../utils/gameLogic';

function mapUsersFromSnapshot(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>
): UserProfile[] {
  return docs.map((docItem) => {
    const data = docItem.data();
    return {
      uid: (data.uid as string) || docItem.id,
      name: (data.name as string) || 'Jogador',
      email: (data.email as string) || '',
      score: Number(data.score ?? 0),
      wins: Number(data.wins ?? 0),
      losses: Number(data.losses ?? 0),
      draws: Number(data.draws ?? 0),
      gamesPlayed: Number(data.gamesPlayed ?? 0),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  });
}

export function subscribeRanking(
  currentUserId: string,
  onData: (result: RankingWindowResult) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'users'), orderBy('score', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const users = mapUsersFromSnapshot(snapshot.docs);
      onData(buildRankingWindow(users, currentUserId));
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function fetchRankingOnce(
  currentUserId: string
): Promise<RankingWindowResult> {
  const q = query(collection(db, 'users'), orderBy('score', 'desc'));
  const snapshot = await getDocs(q);
  const users = mapUsersFromSnapshot(snapshot.docs);
  return buildRankingWindow(users, currentUserId);
}

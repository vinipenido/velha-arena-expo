import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { UserProfile } from '../types';

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<UserProfile> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await updateProfile(credential.user, { displayName: cleanName });

  const profileData: UserProfile = {
    uid: credential.user.uid,
    name: cleanName,
    email: cleanEmail,
    score: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    gamesPlayed: 0,
  };

  await setDoc(doc(db, 'users', credential.user.uid), {
    ...profileData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return profileData;
}

export async function loginUser(email: string, password: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);

  const userRef = doc(db, 'users', credential.user.uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    await setDoc(userRef, {
      uid: credential.user.uid,
      name: credential.user.displayName || cleanEmail.split('@')[0],
      email: credential.user.email || cleanEmail,
      score: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      gamesPlayed: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(snapshot.data() as UserProfile);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function recordSinglePlayerResult(
  uid: string,
  outcome: 'win' | 'loss' | 'draw',
  pointsEarned: number
): Promise<void> {
  const userRef = doc(db, 'users', uid);

  await updateDoc(userRef, {
    score: increment(outcome === 'win' ? pointsEarned : 0),
    wins: increment(outcome === 'win' ? 1 : 0),
    losses: increment(outcome === 'loss' ? 1 : 0),
    draws: increment(outcome === 'draw' ? 1 : 0),
    gamesPlayed: increment(1),
    updatedAt: serverTimestamp(),
  });
}

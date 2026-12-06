import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { Auth, getAuth, initializeAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

/**
 * Configure via variáveis EXPO_PUBLIC_FIREBASE_* no arquivo src/.env
 * ou preencha os valores abaixo com os dados do seu app Web no Firebase Console.
 */
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? 'SUA_API_KEY',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? 'SEU_PROJETO.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'SEU_PROJETO',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? 'SEU_PROJETO.firebasestorage.app',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? 'SEU_SENDER_ID',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? 'SEU_APP_ID',
};

export const isFirebaseConfigured =
  Boolean(firebaseConfig.apiKey) &&
  firebaseConfig.apiKey !== 'SUA_API_KEY' &&
  Boolean(firebaseConfig.projectId) &&
  firebaseConfig.projectId !== 'SEU_PROJETO';

const app: FirebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

function createAuthInstance(firebaseApp: FirebaseApp): Auth {
  if (Platform.OS === 'web') {
    return getAuth(firebaseApp);
  }

  try {
    const authModule = FirebaseAuth as unknown as {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
    };

    if (typeof authModule.getReactNativePersistence === 'function') {
      return initializeAuth(firebaseApp, {
        persistence: authModule.getReactNativePersistence(AsyncStorage),
      });
    }
  } catch {
    // Em reloads (Fast Refresh), initializeAuth pode lançar se a instância já existir.
  }

  return getAuth(firebaseApp);
}

export const auth: Auth = createAuthInstance(app);
export const db: Firestore = getFirestore(app);
export default app;

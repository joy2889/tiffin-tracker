// Optional Free Firebase Firestore Real-Time Cloud Sync (Spark Free Plan)
// When VITE_FIREBASE_* env vars are set in .env.local or Vercel, DabbaNote
// automatically syncs entries, plans, and settings in real time across devices!
// Otherwise it falls back smoothly to localStorage.

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, onSnapshot, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

const DOC_COLLECTION = 'dabbanote_households';
const DOC_ID = import.meta.env.VITE_FIREBASE_DOC_ID || 'primary';

let dbInstance = null;

function getDb() {
  if (!isFirebaseConfigured) return null;
  if (!dbInstance) {
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    dbInstance = getFirestore(app);
  }
  return dbInstance;
}

/**
 * Subscribe to real-time updates from Firestore.
 * Calls onRemoteState(data) whenever another device saves a change.
 */
export function subscribeRemoteState(onRemoteState, onStatus) {
  const db = getDb();
  if (!db) {
    onStatus?.('local');
    return () => {};
  }

  onStatus?.('syncing');
  const ref = doc(db, DOC_COLLECTION, DOC_ID);

  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        // Avoid re-applying local snapshots that already match
        if (data?.state) {
          onRemoteState(data.state, data.updatedAt || 0);
        }
      }
      onStatus?.('synced');
    },
    (err) => {
      console.warn('[DabbaNote Firebase sync error]', err);
      onStatus?.('error');
    }
  );
}

/**
 * Push local state to Firestore (debounced by caller).
 */
export async function pushRemoteState(state, updatedAt) {
  const db = getDb();
  if (!db) return false;
  try {
    const ref = doc(db, DOC_COLLECTION, DOC_ID);
    await setDoc(ref, { state, updatedAt }, { merge: true });
    return true;
  } catch (err) {
    console.warn('[DabbaNote Firebase push error]', err);
    return false;
  }
}

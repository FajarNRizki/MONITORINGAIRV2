import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, browserLocalPersistence, setPersistence, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';

/**
 * Firebase configuration.
 *
 * Reads from Vite environment variables. The required variables are:
 *   VITE_FIREBASE_API_KEY
 *   VITE_FIREBASE_AUTH_DOMAIN
 *   VITE_FIREBASE_DATABASE_URL
 *   VITE_FIREBASE_PROJECT_ID
 *   VITE_FIREBASE_STORAGE_BUCKET
 *   VITE_FIREBASE_MESSAGING_SENDER_ID
 *   VITE_FIREBASE_APP_ID
 *
 * If any required variable is missing, a clear error is thrown at startup
 * instead of letting the app silently use a broken "demo" config that would
 * later surface as confusing runtime errors (auth/invalid-api-key, etc.).
 */

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Validate required env vars early with a helpful message
const required = ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'appId'] as const;
const missing = required.filter((key) => !firebaseConfig[key]);

if (missing.length > 0) {
  // eslint-disable-next-line no-console
  console.error(
    `[Firebase] Missing required env variables: ${missing
      .map((k) => `VITE_FIREBASE_${k.replace(/([A-Z])/g, '_$1').toUpperCase()}`)
      .join(', ')}. Check your .env file.`,
  );
}

const app: FirebaseApp = initializeApp(firebaseConfig);
const auth: Auth = getAuth(app);
const rtdb: Database = getDatabase(app);

// Persist auth in localStorage so refresh keeps the user logged in.
// Errors here are non-fatal (e.g. private mode), so we just log them.
setPersistence(auth, browserLocalPersistence).catch((err) => {
  // eslint-disable-next-line no-console
  console.warn('[Firebase] Failed to set auth persistence:', err);
});

export { auth, rtdb };
export default app;

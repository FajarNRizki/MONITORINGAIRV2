/**
 * One-time script to set existing user as admin.
 * Run: npx vite-node scripts/set-admin.ts
 */
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get, set } from 'firebase/database';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCvv9IX0eLpNNykl63befIG4esHigOf2kQ",
  authDomain: "monitoringair-a90b3.firebaseapp.com",
  databaseURL: "https://monitoringair-a90b3-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "monitoringair-a90b3",
  storageBucket: "monitoringair-a90b3.firebasestorage.app",
  messagingSenderId: "327532958868",
  appId: "1:327532958868:web:1c3aafaa4620efc01cd081",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

async function setAdmin() {
  // Sign in to get the uid
  const email = 'test@aquamonitor.com';
  const password = 'Test1234';

  console.log(`Signing in as ${email}...`);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;
  console.log(`UID: ${uid}`);

  // Check if user profile already exists
  const userRef = ref(db, `users/${uid}`);
  const snapshot = await get(userRef);

  if (snapshot.exists()) {
    console.log('User profile exists, updating role to admin...');
    await set(ref(db, `users/${uid}/role`), 'admin');
  } else {
    console.log('Creating user profile as admin...');
    await set(userRef, {
      uid,
      email,
      role: 'admin',
      createdAt: Date.now(),
      lastLoginAt: Date.now(),
    });
  }

  console.log('✓ User set as admin!');
  console.log('\nNow logout and login again in the app to see admin features.');
  process.exit(0);
}

setAdmin().catch((err) => {
  console.error('Failed:', err);
  process.exit(1);
});

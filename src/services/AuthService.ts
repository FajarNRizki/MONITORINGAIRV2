import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  type User,
  type Unsubscribe,
} from 'firebase/auth';
import { ref, get, set, update } from 'firebase/database';
import { auth, rtdb } from '@/firebase/config';
import { isValidEmail, isValidPassword } from '@/domain/validation';
import type { UserRole, UserProfile } from '@/types';

const LAST_LOGIN_KEY = 'wqm_last_login_at';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Get user role from Firebase RTDB.
 * First registered user becomes admin automatically.
 */
export async function getUserRole(uid: string): Promise<UserRole> {
  const userRef = ref(rtdb, `users/${uid}`);
  const snapshot = await get(userRef);

  if (snapshot.exists()) {
    const data = snapshot.val() as UserProfile;
    return data.role;
  }

  return 'user';
}

/**
 * Save user profile to Firebase RTDB.
 */
async function saveUserProfile(user: User, role: UserRole): Promise<void> {
  const profile: UserProfile = {
    uid: user.uid,
    email: user.email ?? '',
    role,
    createdAt: Date.now(),
    lastLoginAt: Date.now(),
  };
  await set(ref(rtdb, `users/${user.uid}`), profile);
}

/**
 * Update last login time.
 */
async function updateLastLogin(uid: string): Promise<void> {
  const userRef = ref(rtdb, `users/${uid}/lastLoginAt`);
  await set(userRef, Date.now());
}

/**
 * Check if any users exist (first user becomes admin).
 */
async function isFirstUser(): Promise<boolean> {
  const usersRef = ref(rtdb, 'users');
  const snapshot = await get(usersRef);
  return !snapshot.exists();
}

/**
 * Ensure user profile exists in RTDB.
 * If a user is in Firebase Auth but has no profile in the database,
 * this will auto-create one. Fixes users who registered but whose
 * profile save failed.
 */
export async function ensureUserProfile(user: User): Promise<void> {
  const userRef = ref(rtdb, `users/${user.uid}`);
  const snapshot = await get(userRef);

  if (!snapshot.exists()) {
    // Profile doesn't exist — create it with default 'user' role.
    await saveUserProfile(user, 'user');
    return;
  }

  // Profile exists but might be incomplete — repair only the missing fields,
  // and always bump lastLoginAt. We send a strict, typed Partial<UserProfile>
  // so unknown fields cannot leak into the DB and trip validate rules.
  const data = snapshot.val() as Partial<UserProfile>;
  const updates: Partial<UserProfile> = {
    lastLoginAt: Date.now(),
  };

  if (!data.email && user.email) updates.email = user.email;
  if (typeof data.createdAt !== 'number') updates.createdAt = Date.now();
  if (data.role !== 'admin' && data.role !== 'user') updates.role = 'user';
  if (!data.uid) updates.uid = user.uid;

  await update(userRef, updates);
}

export async function signIn(email: string, password: string): Promise<User> {
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    localStorage.setItem(LAST_LOGIN_KEY, String(Date.now()));
    // Ensure profile exists and update last login
    ensureUserProfile(credential.user).catch(console.error);
    return credential.user;
  } catch {
    throw new Error('Email atau password salah');
  }
}

export async function signUp(email: string, password: string): Promise<User> {
  if (!isValidEmail(email)) {
    throw new Error('Format email tidak valid');
  }

  const pwValidation = isValidPassword(password);
  if (!pwValidation.valid) {
    if (!pwValidation.hasMinLength) {
      throw new Error('Password minimal 8 karakter');
    }
    if (!pwValidation.hasLetter) {
      throw new Error('Password harus mengandung minimal 1 huruf');
    }
    if (!pwValidation.hasDigit) {
      throw new Error('Password harus mengandung minimal 1 angka');
    }
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    localStorage.setItem(LAST_LOGIN_KEY, String(Date.now()));

    // Check if this is the first user (becomes admin)
    // Must be done AFTER auth so the user is authenticated for RTDB read
    let role: UserRole = 'user';
    try {
      const firstUser = await isFirstUser();
      role = firstUser ? 'admin' : 'user';
    } catch {
      // If check fails, default to 'user'
    }

    // Save user profile with role
    try {
      await saveUserProfile(credential.user, role);
    } catch (profileErr) {
      console.error('Failed to save user profile:', profileErr);
    }

    return credential.user;
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error) {
      const firebaseError = error as { code: string };
      if (firebaseError.code === 'auth/email-already-in-use') {
        throw new Error('Email sudah terdaftar');
      }
      if (firebaseError.code === 'auth/weak-password') {
        throw new Error('Password terlalu lemah');
      }
    }
    throw new Error('Registrasi gagal. Silakan coba lagi.');
  }
}

export async function signOut(): Promise<void> {
  localStorage.removeItem(LAST_LOGIN_KEY);
  await firebaseSignOut(auth);
}

export function onAuthStateChanged(
  callback: (user: User | null) => void,
): Unsubscribe {
  return firebaseOnAuthStateChanged(auth, callback);
}

export function getCurrentUser(): User | null {
  return auth.currentUser;
}

export function isSessionExpired(): boolean {
  const lastLogin = localStorage.getItem(LAST_LOGIN_KEY);
  if (!lastLogin) return true;
  return Date.now() - Number(lastLogin) > SESSION_MAX_AGE_MS;
}

/**
 * Get all users (admin only).
 *
 * Returns sanitized profiles: any missing field is filled with a sensible
 * default so the UI never has to deal with `undefined`. We do NOT auto-repair
 * the database here on every read because (a) it would race with admin edits
 * and (b) the security rules only accept the strict UserProfile shape.
 * Repair happens on the affected user's next sign-in via `ensureUserProfile`.
 */
export async function getAllUsers(): Promise<UserProfile[]> {
  const usersRef = ref(rtdb, 'users');
  const snapshot = await get(usersRef);

  if (!snapshot.exists()) return [];

  const raw = snapshot.val() as Record<string, Partial<UserProfile>>;
  const users: UserProfile[] = [];

  for (const [uid, data] of Object.entries(raw)) {
    users.push({
      uid: data.uid ?? uid,
      email: data.email ?? '',
      role: data.role === 'admin' ? 'admin' : 'user',
      createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
      lastLoginAt: typeof data.lastLoginAt === 'number' ? data.lastLoginAt : 0,
    });
  }

  return users.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

/**
 * Update a user's role (admin only).
 */
export async function updateUserRole(uid: string, role: UserRole): Promise<void> {
  await set(ref(rtdb, `users/${uid}/role`), role);
}

/**
 * Update a user's profile fields (admin only).
 * Only allows updating `email` and `role`; other UserProfile fields are
 * preserved untouched. We use `update` (partial write) instead of `set`
 * so that `createdAt`, `lastLoginAt`, etc. are not overwritten.
 */
export async function updateUserProfile(
  uid: string,
  updates: Partial<Pick<UserProfile, 'email' | 'role'>>,
): Promise<void> {
  const userRef = ref(rtdb, `users/${uid}`);
  const snapshot = await get(userRef);
  if (!snapshot.exists()) {
    throw new Error('User tidak ditemukan');
  }

  // Build a typed partial update — never pass through unknown keys.
  const safe: Partial<UserProfile> = {};
  if (typeof updates.email === 'string') safe.email = updates.email;
  if (updates.role === 'admin' || updates.role === 'user') safe.role = updates.role;

  if (Object.keys(safe).length === 0) return;
  await update(userRef, safe);
}

/**
 * Delete a user's profile from the database (admin only).
 * Note: This only removes the database profile. The Firebase Auth
 * account must be deleted separately via Firebase Console or Admin SDK.
 */
export async function deleteUserProfile(uid: string): Promise<void> {
  const { remove } = await import('firebase/database');
  await remove(ref(rtdb, `users/${uid}`));
}

// Auth-related types

export type UserRole = 'admin' | 'user';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: number;
  lastLoginAt: number;
}

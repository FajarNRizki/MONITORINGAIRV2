import { ref, push, get, query, orderByChild, limitToLast } from 'firebase/database';
import { rtdb } from '@/firebase/config';

export interface ActivityLogEntry {
  id?: string;
  action: string;
  detail: string;
  userId: string;
  userEmail: string;
  timestamp: number;
}

/**
 * Write a new activity log entry.
 */
export async function logActivity(
  action: string,
  detail: string,
  userId: string,
  userEmail: string,
): Promise<void> {
  const logRef = ref(rtdb, 'activityLogs');
  await push(logRef, {
    action,
    detail,
    userId,
    userEmail,
    timestamp: Date.now(),
  });
}

/**
 * Get recent activity logs (max 100).
 */
export async function getActivityLogs(limit: number = 100): Promise<ActivityLogEntry[]> {
  const logsRef = query(
    ref(rtdb, 'activityLogs'),
    orderByChild('timestamp'),
    limitToLast(limit),
  );
  const snapshot = await get(logsRef);
  if (!snapshot.exists()) return [];

  const entries: ActivityLogEntry[] = [];
  snapshot.forEach((child) => {
    entries.push({ id: child.key ?? '', ...child.val() });
  });

  return entries.sort((a, b) => b.timestamp - a.timestamp);
}

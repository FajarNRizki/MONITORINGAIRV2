import {
  ref,
  onValue,
  query,
  orderByChild,
  startAt,
  endAt,
  push,
  update,
  type Unsubscribe,
} from 'firebase/database';
import { rtdb } from '@/firebase/config';
import { withRetry } from './retry';
import { isValidSensorValue } from '@/domain/validation';
import type { SensorReading, SensorReadingInput, SensorConfig } from '@/types';

/**
 * Subscribe to the latest reading for a given sensor type.
 */
export function subscribeLatest(
  sensorType: string,
  cb: (reading: SensorReading | null) => void,
): Unsubscribe {
  const latestRef = ref(rtdb, `latest/${sensorType}`);
  return onValue(latestRef, (snapshot) => {
    const data = snapshot.val() as SensorReading | null;
    cb(data);
  });
}

/**
 * Get historical readings for a sensor within a time range.
 */
export async function getHistory(
  sensorType: string,
  fromTs: number,
  toTs: number,
): Promise<SensorReading[]> {
  const { get } = await import('firebase/database');
  const readingsRef = ref(rtdb, `readings/${sensorType}`);
  const q = query(
    readingsRef,
    orderByChild('timestamp'),
    startAt(fromTs),
    endAt(toTs),
  );

  const snapshot = await get(q);
  const readings: SensorReading[] = [];

  if (snapshot.exists()) {
    snapshot.forEach((child) => {
      const data = child.val() as SensorReading;
      readings.push(data);
    });
  }

  return readings.sort((a, b) => b.timestamp - a.timestamp);
}

/**
 * Write a new sensor reading with validation and retry.
 */
export async function writeReading(
  reading: SensorReadingInput,
  config: SensorConfig,
): Promise<void> {
  const validation = isValidSensorValue(reading.value, config);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Validasi gagal');
  }

  const timestamp = reading.timestamp ?? Date.now();
  const fullReading: SensorReading = {
    ...reading,
    timestamp,
  };

  await withRetry(async () => {
    const newKey = push(ref(rtdb, `readings/${reading.sensorType}`)).key;
    if (!newKey) throw new Error('Failed to generate push key');

    const updates: Record<string, SensorReading> = {
      [`readings/${reading.sensorType}/${newKey}`]: fullReading,
      [`latest/${reading.sensorType}`]: fullReading,
    };

    await update(ref(rtdb), updates);
  });
}

/**
 * Subscribe to Firebase connection status.
 */
export function subscribeConnection(
  cb: (connected: boolean) => void,
): Unsubscribe {
  const connectedRef = ref(rtdb, '.info/connected');
  return onValue(connectedRef, (snapshot) => {
    cb(snapshot.val() === true);
  });
}

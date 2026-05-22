import {
  ref,
  onValue,
  set,
  type Unsubscribe,
} from 'firebase/database';
import { rtdb } from '@/firebase/config';
import { withRetry } from './retry';
import { validateClassification } from '@/domain/validation';
import { getDefaultPhClassification } from '@/domain/classification';
import type { SensorConfig, ClassificationSetting } from '@/types';

/**
 * Subscribe to all sensor configurations.
 */
export function subscribeSensorConfigs(
  cb: (configs: Record<string, SensorConfig>) => void,
): Unsubscribe {
  const configsRef = ref(rtdb, 'sensorConfigs');
  return onValue(configsRef, (snapshot) => {
    const data = (snapshot.val() as Record<string, SensorConfig>) ?? {};
    cb(data);
  });
}

/**
 * Subscribe to classification settings for a specific sensor type.
 */
export function subscribeClassification(
  sensorType: string,
  cb: (setting: ClassificationSetting | null) => void,
): Unsubscribe {
  const classRef = ref(rtdb, `classifications/${sensorType}`);
  return onValue(classRef, (snapshot) => {
    const data = snapshot.val() as ClassificationSetting | null;
    cb(data);
  });
}

/**
 * Subscribe to all classification settings.
 */
export function subscribeAllClassifications(
  cb: (classifications: Record<string, ClassificationSetting>) => void,
): Unsubscribe {
  const classRef = ref(rtdb, 'classifications');
  return onValue(classRef, (snapshot) => {
    const data = (snapshot.val() as Record<string, ClassificationSetting>) ?? {};
    cb(data);
  });
}

/**
 * Save a classification setting (with validation).
 */
export async function saveClassification(
  sensorType: string,
  setting: ClassificationSetting,
): Promise<void> {
  const result = validateClassification(setting);
  if (!result.valid) {
    throw new Error(result.error ?? 'Validasi klasifikasi gagal');
  }

  await withRetry(async () => {
    const classRef = ref(rtdb, `classifications/${sensorType}`);
    await set(classRef, setting);
  });
}

/**
 * Get default classification for a sensor type.
 */
export function getDefaultClassification(
  sensorType: string,
): ClassificationSetting {
  if (sensorType === 'ph') {
    return getDefaultPhClassification();
  }

  // Fallback for unknown sensor types
  return {
    sensorType,
    ranges: [
      { label: 'Rendah', min: 0, max: 50, color: 'bg-orange-500' },
      { label: 'Normal', min: 50, max: 100, color: 'bg-green-500' },
    ],
  };
}

/**
 * Check if a sensor config has all required fields.
 */
export function isConfigComplete(config: SensorConfig): boolean {
  return !!(
    config.name &&
    config.unit &&
    config.minValue !== undefined &&
    config.maxValue !== undefined
  );
}

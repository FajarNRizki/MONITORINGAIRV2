import type { SensorReading, ClassificationSetting } from '@/types';
import { classify } from './classification';

export interface StatsResult {
  avg: number;
  min: number;
  max: number;
  count: number;
}

/**
 * Compute statistics for an array of sensor readings.
 * Returns avg rounded to 1 decimal place.
 */
export function computeStats(readings: SensorReading[]): StatsResult {
  if (readings.length === 0) {
    return { avg: 0, min: 0, max: 0, count: 0 };
  }

  let sum = 0;
  let min = Infinity;
  let max = -Infinity;

  for (const reading of readings) {
    sum += reading.value;
    if (reading.value < min) min = reading.value;
    if (reading.value > max) max = reading.value;
  }

  const avg = Math.round((sum / readings.length) * 10) / 10;

  return { avg, min, max, count: readings.length };
}

export interface DistributionEntry {
  label: string;
  color: string;
  count: number;
  percentage: number;
}

/**
 * Compute distribution of readings across classification ranges.
 * Percentage rounded to 1 decimal place.
 */
export function computeDistribution(
  readings: SensorReading[],
  setting: ClassificationSetting,
): DistributionEntry[] {
  const counts = new Map<string, { count: number; color: string }>();

  // Initialize all ranges
  for (const range of setting.ranges) {
    counts.set(range.label, { count: 0, color: range.color });
  }

  // Count readings per classification
  for (const reading of readings) {
    const range = classify(reading.value, setting);
    if (range) {
      const entry = counts.get(range.label);
      if (entry) {
        entry.count++;
      }
    }
  }

  const total = readings.length;

  return setting.ranges.map((range) => {
    const entry = counts.get(range.label);
    const count = entry?.count ?? 0;
    const percentage = total > 0
      ? Math.round((count / total) * 1000) / 10
      : 0;

    return {
      label: range.label,
      color: range.color,
      count,
      percentage,
    };
  });
}

/**
 * Filter readings by timestamp range.
 */
export function filterByRange(
  readings: SensorReading[],
  fromTs: number,
  toTs: number,
): SensorReading[] {
  return readings.filter((r) => r.timestamp >= fromTs && r.timestamp <= toTs);
}

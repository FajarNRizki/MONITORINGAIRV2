import type { ClassificationRange, ClassificationSetting } from '@/types';

/**
 * Classify a value into a classification range.
 * 
 * Rules:
 * - Lower bound is inclusive, upper bound is exclusive
 * - Exception: the last range's upper bound is inclusive
 * - Returns null if value is outside the full range
 */
export function classify(
  value: number,
  setting: ClassificationSetting,
): ClassificationRange | null {
  const { ranges } = setting;
  if (ranges.length === 0) return null;

  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i]!;
    const isLast = i === ranges.length - 1;

    if (isLast) {
      // Last range: inclusive on both ends
      if (value >= range.min && value <= range.max) {
        return range;
      }
    } else {
      // Other ranges: inclusive lower, exclusive upper
      if (value >= range.min && value < range.max) {
        return range;
      }
    }
  }

  return null;
}

/**
 * Get the default pH classification setting.
 * 
 * Categories:
 * - Sangat Asam: 0–3
 * - Asam: 3–6
 * - Normal: 6–8
 * - Basa: 8–11
 * - Sangat Basa: 11–14
 */
export function getDefaultPhClassification(): ClassificationSetting {
  return {
    sensorType: 'ph',
    ranges: [
      { label: 'Sangat Asam', min: 0, max: 3, color: 'bg-red-700' },
      { label: 'Asam', min: 3, max: 6, color: 'bg-orange-500' },
      { label: 'Normal', min: 6, max: 8, color: 'bg-green-500' },
      { label: 'Basa', min: 8, max: 11, color: 'bg-blue-500' },
      { label: 'Sangat Basa', min: 11, max: 14, color: 'bg-purple-700' },
    ],
  };
}

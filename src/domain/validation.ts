import type { ClassificationSetting, SensorConfig } from '@/types';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate a classification setting.
 * 
 * Rules:
 * - At least 2 ranges
 * - Ranges sorted ascending by min
 * - No overlap between ranges
 * - Continuous (no gap between consecutive ranges)
 * - Each boundary value has at most 1 decimal place
 */
export function validateClassification(
  setting: ClassificationSetting,
): ValidationResult {
  const { ranges } = setting;

  if (ranges.length < 2) {
    return { valid: false, error: 'Minimal 2 kategori klasifikasi diperlukan' };
  }

  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i]!;

    // Check decimal places
    if (countDecimalPlaces(range.min) > 1) {
      return {
        valid: false,
        error: `Batas bawah "${range.label}" tidak boleh lebih dari 1 desimal`,
      };
    }
    if (countDecimalPlaces(range.max) > 1) {
      return {
        valid: false,
        error: `Batas atas "${range.label}" tidak boleh lebih dari 1 desimal`,
      };
    }

    // Check range is valid (min < max)
    if (range.min >= range.max) {
      return {
        valid: false,
        error: `Kategori "${range.label}" memiliki batas yang tidak valid (min >= max)`,
      };
    }
  }

  // Check sorted ascending and continuity
  for (let i = 1; i < ranges.length; i++) {
    const prev = ranges[i - 1]!;
    const curr = ranges[i]!;

    if (curr.min < prev.max) {
      return {
        valid: false,
        error: `Kategori "${prev.label}" dan "${curr.label}" memiliki rentang yang tumpang tindih`,
      };
    }

    if (curr.min > prev.max) {
      return {
        valid: false,
        error: `Terdapat celah antara kategori "${prev.label}" dan "${curr.label}"`,
      };
    }
  }

  return { valid: true };
}

/**
 * Validate email format.
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength.
 * Requirements: ≥8 chars, ≥1 letter, ≥1 digit
 */
export function isValidPassword(password: string): {
  valid: boolean;
  hasMinLength: boolean;
  hasLetter: boolean;
  hasDigit: boolean;
} {
  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigit = /\d/.test(password);

  return {
    valid: hasMinLength && hasLetter && hasDigit,
    hasMinLength,
    hasLetter,
    hasDigit,
  };
}

/**
 * Validate sensor value against config range.
 */
export function isValidSensorValue(
  value: unknown,
  config: SensorConfig,
): ValidationResult {
  if (typeof value !== 'number' || isNaN(value)) {
    return { valid: false, error: 'Nilai sensor harus berupa angka' };
  }

  if (value < config.minValue || value > config.maxValue) {
    return {
      valid: false,
      error: `Nilai harus dalam rentang ${config.minValue}–${config.maxValue} ${config.unit}`,
    };
  }

  return { valid: true };
}

function countDecimalPlaces(n: number): number {
  const str = String(n);
  const dotIndex = str.indexOf('.');
  if (dotIndex === -1) return 0;
  return str.length - dotIndex - 1;
}

import { useState, useEffect } from 'react';
import type { SensorReading, ClassificationRange } from '@/types';

interface AlertBannerProps {
  reading: SensorReading | null;
  classification: ClassificationRange | null;
  sensorName: string;
}

/**
 * Shows a warning banner when a sensor reading is in an abnormal classification.
 * Normal classifications are detected by checking for common "normal" keywords.
 */
export function AlertBanner({ reading, classification, sensorName }: AlertBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const [prevValue, setPrevValue] = useState<number | null>(null);

  // Reset dismissed state when value changes significantly
  useEffect(() => {
    if (reading && prevValue !== null && Math.abs(reading.value - prevValue) > 0.5) {
      setDismissed(false);
    }
    if (reading) setPrevValue(reading.value);
  }, [reading?.value]);

  if (!reading || !classification || dismissed) return null;

  // Check if classification is "normal" (case-insensitive match)
  const normalKeywords = ['normal', 'baik', 'aman', 'netral'];
  const isNormal = normalKeywords.some((kw) =>
    classification.label.toLowerCase().includes(kw)
  );

  if (isNormal) return null;

  // Determine severity
  const dangerKeywords = ['sangat', 'bahaya', 'kritis', 'buruk'];
  const isDanger = dangerKeywords.some((kw) =>
    classification.label.toLowerCase().includes(kw)
  );

  return (
    <div className={`alert-banner ${isDanger ? 'alert-banner--danger' : 'alert-banner--warning'}`}>
      <div className="alert-banner__icon">
        {isDanger ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )}
      </div>
      <div className="alert-banner__content">
        <p className="alert-banner__title">
          {isDanger ? '⚠️ Peringatan Kritis' : '⚡ Perhatian'}
        </p>
        <p className="alert-banner__text">
          {sensorName} menunjukkan nilai <strong>{reading.value.toFixed(1)}</strong> — terklasifikasi sebagai <strong>{classification.label}</strong>
        </p>
      </div>
      <button onClick={() => setDismissed(true)} className="alert-banner__close" title="Tutup">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

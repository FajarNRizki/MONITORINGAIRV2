import { useState, useEffect, useRef } from 'react';
import * as SensorService from '@/services/SensorService';
import { classify } from '@/domain/classification';
import { useConfig } from '@/contexts/ConfigContext';
import type { SensorReading, ClassificationRange } from '@/types';

export type SensorStatus = 'online' | 'offline' | 'no-data';

interface UseSensorReadingResult {
  reading: SensorReading | null;
  status: SensorStatus;
  classification: ClassificationRange | null;
}

const OFFLINE_THRESHOLD_MS = 60_000; // 60 seconds

export function useSensorReading(sensorType: string): UseSensorReadingResult {
  const [reading, setReading] = useState<SensorReading | null>(null);
  const [status, setStatus] = useState<SensorStatus>('no-data');
  const { classifications } = useConfig();
  const readingRef = useRef<SensorReading | null>(null);

  useEffect(() => {
    const unsubscribe = SensorService.subscribeLatest(sensorType, (data) => {
      setReading(data);
      readingRef.current = data;
    });

    return () => unsubscribe();
  }, [sensorType]);

  // Status check interval
  useEffect(() => {
    const checkStatus = () => {
      const r = readingRef.current;
      if (!r) {
        setStatus('no-data');
        return;
      }
      const elapsed = Date.now() - r.timestamp;
      setStatus(elapsed > OFFLINE_THRESHOLD_MS ? 'offline' : 'online');
    };

    checkStatus();
    const interval = setInterval(checkStatus, 1000);
    return () => clearInterval(interval);
  }, [reading]);

  // Compute classification
  const classificationSetting = classifications[sensorType];
  const classification = reading && classificationSetting
    ? classify(reading.value, classificationSetting)
    : null;

  return { reading, status, classification };
}

import { useState, useEffect, useCallback } from 'react';
import * as SensorService from '@/services/SensorService';
import type { SensorReading } from '@/types';

type TimeRange = '24h' | '7d' | '30d';

interface UseSensorHistoryResult {
  data: SensorReading[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function getRangeTimestamps(range: TimeRange): { fromTs: number; toTs: number } {
  const now = Date.now();
  const msPerHour = 60 * 60 * 1000;

  switch (range) {
    case '24h':
      return { fromTs: now - 24 * msPerHour, toTs: now };
    case '7d':
      return { fromTs: now - 7 * 24 * msPerHour, toTs: now };
    case '30d':
      return { fromTs: now - 30 * 24 * msPerHour, toTs: now };
  }
}

export function useSensorHistory(
  sensorType: string,
  range: TimeRange,
): UseSensorHistoryResult {
  const [data, setData] = useState<SensorReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { fromTs, toTs } = getRangeTimestamps(range);
      const readings = await SensorService.getHistory(sensorType, fromTs, toTs);
      setData(readings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [sensorType, range]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

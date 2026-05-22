import { useState, useEffect } from 'react';
import * as SensorService from '@/services/SensorService';

export function useConnectionStatus(): boolean {
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const unsubscribe = SensorService.subscribeConnection((isConnected) => {
      if (isConnected) {
        // Clear debounce and immediately set connected
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        setConnected(true);
      } else {
        // Debounce disconnection by up to 5s to avoid flicker
        timeoutId = setTimeout(() => {
          setConnected(false);
        }, 5000);
      }
    });

    return () => {
      unsubscribe();
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  return connected;
}

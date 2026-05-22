import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import * as ConfigService from '@/services/ConfigService';
import type { SensorConfig, ClassificationSetting } from '@/types';
import { useAuth } from './AuthContext';

interface ConfigContextType {
  configs: Record<string, SensorConfig>;
  classifications: Record<string, ClassificationSetting>;
  loading: boolean;
}

const ConfigContext = createContext<ConfigContextType | null>(null);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [configs, setConfigs] = useState<Record<string, SensorConfig>>({});
  const [classifications, setClassifications] = useState<Record<string, ClassificationSetting>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setConfigs({});
      setClassifications({});
      setLoading(false);
      return;
    }

    let configLoaded = false;
    let classLoaded = false;

    const checkDone = () => {
      if (configLoaded && classLoaded) setLoading(false);
    };

    const unsubConfigs = ConfigService.subscribeSensorConfigs((data) => {
      setConfigs(data);
      configLoaded = true;
      checkDone();
    });

    const unsubClass = ConfigService.subscribeAllClassifications((data) => {
      setClassifications(data);
      classLoaded = true;
      checkDone();
    });

    return () => {
      unsubConfigs();
      unsubClass();
    };
  }, [user]);

  return (
    <ConfigContext.Provider value={{ configs, classifications, loading }}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig(): ConfigContextType {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used within ConfigProvider');
  return ctx;
}

export function useSensorConfig(sensorType?: string) {
  const { configs, classifications } = useConfig();

  if (sensorType) {
    return {
      config: configs[sensorType] ?? null,
      classification: classifications[sensorType] ?? null,
    };
  }

  return { configs, classifications };
}

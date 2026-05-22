import { useConfig } from '@/contexts/ConfigContext';
import { useSensorReading } from '@/hooks/useSensorReading';
import { SensorCard } from '@/components/sensor/SensorCard';
import { AlertBanner } from '@/components/sensor/AlertBanner';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { isConfigComplete } from '@/services/ConfigService';
import type { SensorConfig } from '@/types';

function SensorCardContainer({ config }: { config: SensorConfig }) {
  const { reading, status, classification } = useSensorReading(config.sensorType);

  const cardStatus = !isConfigComplete(config)
    ? 'config-incomplete' as const
    : status;

  return (
    <>
      {/* Alert when reading is abnormal */}
      <AlertBanner
        reading={reading}
        classification={classification}
        sensorName={config.name}
      />
      <SensorCard
        config={config}
        reading={reading}
        classification={classification}
        status={cardStatus}
      />
    </>
  );
}

export function DashboardPage() {
  const { configs, loading } = useConfig();

  if (loading) {
    return <LoadingSpinner size="lg" />;
  }

  const enabledConfigs = Object.values(configs).filter((c) => c.enabled);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-surface-50">Dashboard</h1>
        <p className="text-surface-400 mt-1">Monitoring kualitas air secara real-time</p>
      </div>

      {/* Sensor cards grid */}
      {enabledConfigs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {enabledConfigs.map((config) => (
            <SensorCardContainer key={config.sensorType} config={config} />
          ))}
        </div>
      ) : (
        <div className="glass rounded-xl p-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-surface-800 mb-4">
            <svg className="w-8 h-8 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-surface-300">Belum ada sensor aktif</h3>
          <p className="text-surface-500 mt-1 text-sm">
            Tambahkan konfigurasi sensor melalui halaman Pengaturan atau Firebase console
          </p>
        </div>
      )}
    </div>
  );
}

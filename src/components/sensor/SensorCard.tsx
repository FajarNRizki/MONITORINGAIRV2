import type { SensorConfig, SensorReading, ClassificationRange } from '@/types';
import type { SensorStatus } from '@/hooks/useSensorReading';
import { SensorValueDisplay } from './SensorValueDisplay';
import { ClassificationBadge } from './ClassificationBadge';
import { GaugeIndicator } from './GaugeIndicator';
import { formatTimestamp } from '@/domain/formatting';

interface SensorCardProps {
  config: SensorConfig;
  reading: SensorReading | null;
  classification: ClassificationRange | null;
  status: SensorStatus | 'config-incomplete';
}

export function SensorCard({ config, reading, classification, status }: SensorCardProps) {
  if (status === 'config-incomplete') {
    return (
      <div className="glass rounded-xl p-6 animate-fade-in">
        <div className="flex items-center gap-3 text-amber-400">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span className="text-sm font-medium">Konfigurasi sensor tidak lengkap</span>
        </div>
        <p className="mt-2 text-xs text-surface-500">{config.name}</p>
      </div>
    );
  }

  const statusConfig = {
    online: { color: 'bg-green-400', label: 'Online', shadowColor: 'shadow-[0_0_8px_rgba(34,197,94,0.5)]' },
    offline: { color: 'bg-surface-500', label: 'Offline', shadowColor: '' },
    'no-data': { color: 'bg-amber-400', label: 'Tidak ada data', shadowColor: '' },
  };

  const currentStatus = statusConfig[status];

  // Get gauge color from classification
  const gaugeColor = classification
    ? getClassificationColor(classification.color)
    : 'oklch(0.60 0.18 190)';

  return (
    <div className={`glass rounded-xl p-6 transition-all duration-300 hover:shadow-card-hover animate-slide-up ${
      status === 'offline' ? 'opacity-60' : ''
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">
          {config.name}
        </h3>
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${currentStatus.color} ${currentStatus.shadowColor} ${
            status === 'online' ? 'animate-pulse-soft' : ''
          }`} />
          <span className="text-xs text-surface-500">{currentStatus.label}</span>
        </div>
      </div>

      {/* Body */}
      {status === 'no-data' ? (
        <div className="py-6 text-center">
          <p className="text-surface-500 text-lg">Tidak ada data</p>
          <p className="text-surface-600 text-xs mt-1">Menunggu data dari sensor...</p>
        </div>
      ) : (
        <>
          {/* Gauge + Value Row */}
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0" style={{ width: '80px' }}>
              <GaugeIndicator
                value={reading?.value}
                min={config.minValue}
                max={config.maxValue}
                color={gaugeColor}
              />
            </div>
            <div className="flex-1">
              <SensorValueDisplay
                value={reading?.value}
                unit={config.unit}
                decimalPlaces={config.decimalPlaces}
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <ClassificationBadge range={classification} />
            {reading && (
              <span className="text-xs text-surface-500">
                {formatTimestamp(reading.timestamp)}
              </span>
            )}
          </div>

          {status === 'offline' && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-surface-500">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728m-2.829-2.829a5 5 0 000-7.07m-2.828 2.828a1 1 0 010 1.414" />
              </svg>
              Sensor offline
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Convert Tailwind-style color class to CSS color for gauge.
 */
function getClassificationColor(cssClass: string): string {
  const colorMap: Record<string, string> = {
    'bg-red-700': 'oklch(0.45 0.22 25)',
    'bg-red-500': 'oklch(0.55 0.22 25)',
    'bg-orange-500': 'oklch(0.70 0.18 55)',
    'bg-green-500': 'oklch(0.72 0.19 155)',
    'bg-blue-500': 'oklch(0.60 0.18 250)',
    'bg-purple-700': 'oklch(0.40 0.20 300)',
    'bg-amber-500': 'oklch(0.75 0.15 75)',
  };
  return colorMap[cssClass] ?? 'oklch(0.60 0.18 190)';
}

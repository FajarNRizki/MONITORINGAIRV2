import { formatSensorValue } from '@/domain/formatting';

interface SensorValueDisplayProps {
  value: number | null | undefined;
  unit: string;
  decimalPlaces?: number;
}

export function SensorValueDisplay({
  value,
  unit,
  decimalPlaces = 1,
}: SensorValueDisplayProps) {
  const displayValue = formatSensorValue(value, decimalPlaces);

  return (
    <div className="flex items-baseline gap-2">
      <span className="text-5xl font-bold tracking-tight text-surface-50">
        {displayValue}
      </span>
      <span className="text-lg text-surface-400 font-medium">{unit}</span>
    </div>
  );
}

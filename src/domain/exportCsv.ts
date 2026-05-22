import type { SensorReading } from '@/types';
import { formatTimestamp } from './formatting';

/**
 * Export sensor readings to CSV and trigger browser download.
 */
export function exportToCsv(
  readings: SensorReading[],
  filename: string = 'sensor_data',
): void {
  if (readings.length === 0) return;

  const headers = ['Timestamp', 'Sensor Type', 'Value', 'Unit', 'Device ID'];
  const rows = readings.map((r) => [
    formatTimestamp(r.timestamp),
    r.sensorType,
    r.value.toString(),
    r.unit,
    r.deviceId ?? '',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export a simple table to CSV.
 */
export function exportTableToCsv(
  headers: string[],
  rows: string[][],
  filename: string,
): void {
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

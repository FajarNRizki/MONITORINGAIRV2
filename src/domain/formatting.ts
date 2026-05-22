/**
 * Format a Unix epoch ms timestamp to DD/MM/YYYY HH:mm:ss in local timezone.
 */
export function formatTimestamp(ts: number): string {
  const date = new Date(ts);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');

  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
}

/**
 * Format a sensor value with specified decimal places.
 */
export function formatSensorValue(
  value: number | null | undefined,
  decimalPlaces: number = 1,
): string {
  if (value == null) return '—';
  return value.toFixed(decimalPlaces);
}

/**
 * Format a number as percentage with 1 decimal place.
 */
export function formatPercent(n: number): string {
  return `${n.toFixed(1)}%`;
}

/**
 * Format a large number with thousands separators.
 */
export function formatNumber(n: number): string {
  return n.toLocaleString('id-ID');
}

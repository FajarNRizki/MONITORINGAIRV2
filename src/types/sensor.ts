// Sensor-related types

export interface SensorReading {
  sensorType: string;      // 'ph', 'tds', 'turbidity', 'do', 'temperature'
  value: number;
  unit: string;            // 'pH', 'ppm', 'NTU', 'mg/L', '°C'
  timestamp: number;       // Unix epoch ms (UTC)
  deviceId: string;        // id perangkat sensor fisik
}

export type SensorReadingInput = Omit<SensorReading, 'timestamp'> & {
  timestamp?: number;      // default: Date.now()
};

export interface SensorConfig {
  sensorType: string;
  name: string;            // "pH", "Total Dissolved Solids"
  unit: string;
  minValue: number;
  maxValue: number;
  decimalPlaces: number;   // default 1
  enabled: boolean;        // toggle on/off without deletion
}

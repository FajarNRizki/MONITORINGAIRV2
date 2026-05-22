// Classification-related types

export interface ClassificationRange {
  label: string;           // "Normal", "Asam", dll
  min: number;             // inclusive
  max: number;             // exclusive, except last range
  color: string;           // hex or Tailwind token (e.g. "bg-green-500")
}

export interface ClassificationSetting {
  sensorType: string;
  ranges: ClassificationRange[]; // minimum 2, sorted ascending, continuous
}

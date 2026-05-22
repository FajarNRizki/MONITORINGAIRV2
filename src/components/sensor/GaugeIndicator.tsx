interface GaugeIndicatorProps {
  value: number | null | undefined;
  min: number;
  max: number;
  color?: string;
}

/**
 * A small arc gauge indicator showing a value within a range.
 * Used in SensorCard for a visual representation.
 */
export function GaugeIndicator({ value, min, max, color = 'oklch(0.60 0.18 190)' }: GaugeIndicatorProps) {
  const safeVal = value ?? min;
  const range = max - min || 1;
  const pct = Math.max(0, Math.min(1, (safeVal - min) / range));
  const angle = -90 + pct * 180; // -90° to 90°

  // SVG arc path
  const radius = 40;
  const cx = 50;
  const cy = 50;

  const polarToCartesian = (a: number) => {
    const rad = ((a - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const startAngle = -180;
  const endAngle = 0;
  const s = polarToCartesian(startAngle);
  const e = polarToCartesian(endAngle);
  const arcBg = `M ${s.x} ${s.y} A ${radius} ${radius} 0 0 1 ${e.x} ${e.y}`;

  // Value arc
  const valAngle = startAngle + pct * (endAngle - startAngle);
  const v = polarToCartesian(valAngle);
  const largeArc = pct > 0.5 ? 1 : 0;
  const arcVal = `M ${s.x} ${s.y} A ${radius} ${radius} 0 ${largeArc} 1 ${v.x} ${v.y}`;

  // Needle endpoint
  const needleAngle = startAngle + pct * (endAngle - startAngle);
  const needle = polarToCartesian(needleAngle);

  return (
    <div className="gauge-indicator">
      <svg viewBox="5 5 90 50" className="gauge-svg">
        {/* Background arc */}
        <path d={arcBg} fill="none" stroke="oklch(0.25 0.015 260)" strokeWidth="6" strokeLinecap="round" />
        {/* Value arc */}
        {value != null && (
          <path d={arcVal} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" opacity="0.85" />
        )}
        {/* Needle */}
        {value != null && (
          <>
            <line x1={cx} y1={cy} x2={needle.x} y2={needle.y} stroke={color} strokeWidth="2" strokeLinecap="round" />
            <circle cx={cx} cy={cy} r="3" fill={color} />
          </>
        )}
        {/* Min/Max labels */}
        <text x="12" y="52" fontSize="6" fill="oklch(0.55 0.012 250)" textAnchor="middle">{min}</text>
        <text x="88" y="52" fontSize="6" fill="oklch(0.55 0.012 250)" textAnchor="middle">{max}</text>
      </svg>
    </div>
  );
}

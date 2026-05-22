import { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  type ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { SensorReading } from '@/types';
import type { ClassificationSetting } from '@/types';

// Register chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface PhLineChartProps {
  readings: SensorReading[];
  classification?: ClassificationSetting;
  timeRange: '24h' | '7d' | '30d';
}

export function PhLineChart({ readings, classification, timeRange }: PhLineChartProps) {
  const { labels, values } = useMemo(() => {
    // Sort by timestamp ascending for the chart
    const sorted = [...readings].sort((a, b) => a.timestamp - b.timestamp);

    // Downsample if too many points (max ~100 points for performance)
    const maxPoints = 100;
    let sampled = sorted;
    if (sorted.length > maxPoints) {
      const step = Math.ceil(sorted.length / maxPoints);
      sampled = sorted.filter((_, i) => i % step === 0);
      // Always include the last point
      const lastPoint = sorted[sorted.length - 1];
      if (lastPoint && sampled[sampled.length - 1] !== lastPoint) {
        sampled.push(lastPoint);
      }
    }

    const formatLabel = (ts: number) => {
      const d = new Date(ts);
      if (timeRange === '24h') {
        return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      }
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    };

    return {
      labels: sampled.map((r) => formatLabel(r.timestamp)),
      values: sampled.map((r) => r.value),
    };
  }, [readings, timeRange]);

  // Build classification zone colors for background bands
  const classificationZones = useMemo(() => {
    if (!classification?.ranges) return [];
    return classification.ranges.map((r) => ({
      label: r.label,
      min: r.min,
      max: r.max,
      color: r.color,
    }));
  }, [classification]);

  const chartData = {
    labels,
    datasets: [
      {
        label: 'pH',
        data: values,
        borderColor: 'oklch(0.60 0.18 190)',
        backgroundColor: 'oklch(0.50 0.18 190 / 0.1)',
        borderWidth: 2,
        pointRadius: values.length > 50 ? 0 : 3,
        pointHoverRadius: 5,
        pointBackgroundColor: 'oklch(0.60 0.18 190)',
        pointBorderColor: 'oklch(0.70 0.15 190)',
        pointBorderWidth: 1,
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(20, 20, 30, 0.95)',
        titleColor: '#e2e8f0',
        bodyColor: '#94a3b8',
        borderColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        cornerRadius: 8,
        padding: 12,
        titleFont: { size: 13, weight: 'bold' },
        bodyFont: { size: 12 },
        callbacks: {
          label: (ctx) => {
            const val = ctx.parsed.y;
            if (val === null || val === undefined) return '';
            let label = `pH: ${val.toFixed(1)}`;
            if (classificationZones.length > 0) {
              const zone = classificationZones.find((z) => val >= z.min && val < z.max);
              if (zone) label += ` (${zone.label})`;
            }
            return label;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(255, 255, 255, 0.04)',
        },
        ticks: {
          color: 'rgba(255, 255, 255, 0.4)',
          font: { size: 11 },
          maxTicksLimit: 8,
          maxRotation: 0,
        },
        border: {
          color: 'rgba(255, 255, 255, 0.06)',
        },
      },
      y: {
        min: 0,
        max: 14,
        grid: {
          color: 'rgba(255, 255, 255, 0.04)',
        },
        ticks: {
          color: 'rgba(255, 255, 255, 0.4)',
          font: { size: 11 },
          stepSize: 2,
          callback: (value) => `${value}`,
        },
        border: {
          color: 'rgba(255, 255, 255, 0.06)',
        },
      },
    },
  };

  if (readings.length === 0) {
    return (
      <div className="chart-empty">
        <svg className="w-10 h-10 text-surface-600 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <p className="text-surface-500 text-sm">Tidak ada data untuk ditampilkan</p>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <Line data={chartData} options={options} />
    </div>
  );
}

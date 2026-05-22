import { useState } from 'react';
import { useSensorHistory } from '@/hooks/useSensorHistory';
import { usePagination } from '@/hooks/usePagination';
import { useConfig } from '@/contexts/ConfigContext';
import { computeStats, computeDistribution } from '@/domain/statistics';
import { formatTimestamp, formatSensorValue, formatPercent, formatNumber } from '@/domain/formatting';
import { exportToCsv } from '@/domain/exportCsv';
import { classify } from '@/domain/classification';
import { ClassificationBadge } from '@/components/sensor/ClassificationBadge';
import { PhLineChart } from '@/components/sensor/PhLineChart';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

type TimeRange = '24h' | '7d' | '30d';

function StatCard({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <div className="glass rounded-xl p-5">
      <p className="text-xs font-medium text-surface-500 uppercase tracking-wider">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
      <p className="text-xs text-surface-500 mt-0.5">{unit}</p>
    </div>
  );
}

export function StatisticsPage() {
  const [range, setRange] = useState<TimeRange>('24h');
  const { data, loading, error, refetch } = useSensorHistory('ph', range);
  const { classifications } = useConfig();
  const classification = classifications['ph'];
  const stats = computeStats(data);
  const distribution = classification ? computeDistribution(data, classification) : [];
  const { page, setPage, totalPages, pageItems } = usePagination(data, 20);

  const rangeOpts: { value: TimeRange; label: string }[] = [
    { value: '24h', label: '24 Jam' },
    { value: '7d', label: '7 Hari' },
    { value: '30d', label: '30 Hari' },
  ];

  if (loading) return <LoadingSpinner size="lg" />;

  if (error) {
    return (
      <div className="glass rounded-xl p-8 text-center animate-fade-in">
        <p className="text-surface-300 mb-4">{error}</p>
        <Button onClick={refetch} variant="secondary">Coba lagi</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-50">Statistik</h1>
          <p className="text-surface-400 mt-1">Analisis data pH air</p>
        </div>
        <div className="flex gap-1 bg-surface-800 rounded-lg p-1">
          {rangeOpts.map((o) => (
            <button key={o.value} onClick={() => setRange(o.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all min-h-[44px] ${
                range === o.value ? 'bg-primary-500 text-white shadow-md' : 'text-surface-400 hover:text-surface-200 hover:bg-surface-700'
              }`}>{o.label}</button>
          ))}
        </div>
        {data.length > 0 && (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => exportToCsv(data, `ph_${range}`)}>
              📥 Export CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              🖨️ Cetak / PDF
            </Button>
          </div>
        )}
      </div>

      {data.length === 0 ? (
        <div className="glass rounded-xl p-12 text-center">
          <h3 className="text-lg font-medium text-surface-300">Tidak ada data untuk periode ini</h3>
          <p className="text-surface-500 mt-1 text-sm">Coba pilih rentang waktu yang berbeda</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Rata-rata" value={formatSensorValue(stats.avg, 1)} unit="pH" color="text-primary-300" />
            <StatCard label="Minimum" value={formatSensorValue(stats.min, 1)} unit="pH" color="text-green-400" />
            <StatCard label="Maksimum" value={formatSensorValue(stats.max, 1)} unit="pH" color="text-red-400" />
            <StatCard label="Total Data" value={formatNumber(stats.count)} unit="reading" color="text-blue-400" />
          </div>

          {/* pH Line Chart */}
          <div className="glass rounded-xl p-6">
            <h2 className="text-lg font-semibold text-surface-100 mb-4">Grafik pH</h2>
            <PhLineChart readings={data} classification={classification} timeRange={range} />
          </div>

          {distribution.length > 0 && (
            <div className="glass rounded-xl p-6">
              <h2 className="text-lg font-semibold text-surface-100 mb-4">Distribusi Klasifikasi</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {distribution.map((d) => (
                  <div key={d.label} className="bg-surface-800/50 rounded-lg p-4 text-center">
                    <ClassificationBadge range={{ label: d.label, min: 0, max: 0, color: d.color }} />
                    <p className="text-2xl font-bold text-surface-100 mt-2">{formatPercent(d.percentage)}</p>
                    <p className="text-xs text-surface-500">{formatNumber(d.count)} data</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="glass rounded-xl overflow-hidden">
            <div className="p-6 border-b border-surface-800">
              <h2 className="text-lg font-semibold text-surface-100">Riwayat Data</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-surface-800/50">
                    <th className="px-6 py-3 text-left text-xs font-medium text-surface-400 uppercase">Waktu</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-surface-400 uppercase">pH</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-surface-400 uppercase">Klasifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-800">
                  {pageItems.map((r, i) => (
                    <tr key={`${r.timestamp}-${i}`} className="hover:bg-surface-800/30 transition-colors">
                      <td className="px-6 py-4 text-sm text-surface-300">{formatTimestamp(r.timestamp)}</td>
                      <td className="px-6 py-4 text-sm text-surface-100 font-mono font-medium">{formatSensorValue(r.value, 1)}</td>
                      <td className="px-6 py-4">{classification && <ClassificationBadge range={classify(r.value, classification)} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-surface-800">
                <span className="text-sm text-surface-500">Halaman {page} dari {totalPages}</span>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setPage(page - 1)} disabled={page <= 1}>← Prev</Button>
                  <Button variant="ghost" size="sm" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>Next →</Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useConfig } from '@/contexts/ConfigContext';
import { useAuth } from '@/contexts/AuthContext';
import { validateClassification } from '@/domain/validation';
import { getDefaultPhClassification } from '@/domain/classification';
import * as ConfigService from '@/services/ConfigService';
import * as ActivityLogService from '@/services/ActivityLogService';
import { ref, set } from 'firebase/database';
import { rtdb } from '@/firebase/config';
import { Button } from '@/components/common/Button';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import type { ClassificationRange, ClassificationSetting } from '@/types';

export function SettingsPage() {
  const { classifications } = useConfig();
  const { user: currentUser } = useAuth();
  const currentSetting = classifications['ph'] ?? getDefaultPhClassification();
  const [ranges, setRanges] = useState<ClassificationRange[]>(currentSetting.ranges);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (currentSetting.ranges.length > 0) setRanges(currentSetting.ranges);
  }, [currentSetting]);

  const setting: ClassificationSetting = { sensorType: 'ph', ranges };
  const validation = validateClassification(setting);

  const updateRange = (i: number, field: keyof ClassificationRange, val: string) => {
    setRanges(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: field === 'min' || field === 'max' ? parseFloat(val) || 0 : val } : r));
    setSuccess(false);
  };

  const addRange = () => {
    const last = ranges[ranges.length - 1];
    setRanges([...ranges, { label: 'Baru', min: last?.max ?? 0, max: (last?.max ?? 0) + 2, color: 'bg-green-500' }]);
  };

  const removeRange = (i: number) => setRanges(prev => prev.filter((_, idx) => idx !== i));

  const resetDefaults = () => { setRanges(getDefaultPhClassification().ranges); setSuccess(false); };

  const handleSave = async () => {
    setSaving(true); setError(null); setSuccess(false);
    try {
      await ConfigService.saveClassification('ph', setting);
      setSuccess(true);
      if (currentUser) {
        ActivityLogService.logActivity('classification_save', 'Menyimpan klasifikasi pH', currentUser.uid, currentUser.email ?? '').catch(console.error);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menyimpan'); }
    finally { setSaving(false); }
  };

  const seedSensorConfigs = async () => {
    setSeeding(true);
    try {
      const sensorConfigs = {
        tds: { sensorType: 'tds', name: 'TDS (Total Dissolved Solids)', unit: 'ppm', minValue: 0, maxValue: 1000, decimalPlaces: 0, enabled: true },
        turbidity: { sensorType: 'turbidity', name: 'Kekeruhan (Turbidity)', unit: 'NTU', minValue: 0, maxValue: 100, decimalPlaces: 1, enabled: true },
        dissolved_oxygen: { sensorType: 'dissolved_oxygen', name: 'Oksigen Terlarut (DO)', unit: 'mg/L', minValue: 0, maxValue: 20, decimalPlaces: 1, enabled: true },
        temperature: { sensorType: 'temperature', name: 'Suhu Air', unit: '°C', minValue: 0, maxValue: 50, decimalPlaces: 1, enabled: true },
      };
      const classConfigs: Record<string, ClassificationSetting> = {
        tds: { sensorType: 'tds', ranges: [
          { label: 'Murni', min: 0, max: 50, color: 'bg-blue-500' },
          { label: 'Baik', min: 50, max: 300, color: 'bg-green-500' },
          { label: 'Sedang', min: 300, max: 600, color: 'bg-orange-500' },
          { label: 'Buruk', min: 600, max: 1000, color: 'bg-red-700' },
        ]},
        turbidity: { sensorType: 'turbidity', ranges: [
          { label: 'Jernih', min: 0, max: 5, color: 'bg-blue-500' },
          { label: 'Normal', min: 5, max: 25, color: 'bg-green-500' },
          { label: 'Keruh', min: 25, max: 50, color: 'bg-orange-500' },
          { label: 'Sangat Keruh', min: 50, max: 100, color: 'bg-red-700' },
        ]},
        dissolved_oxygen: { sensorType: 'dissolved_oxygen', ranges: [
          { label: 'Kritis', min: 0, max: 4, color: 'bg-red-700' },
          { label: 'Rendah', min: 4, max: 6, color: 'bg-orange-500' },
          { label: 'Normal', min: 6, max: 12, color: 'bg-green-500' },
          { label: 'Tinggi', min: 12, max: 20, color: 'bg-blue-500' },
        ]},
        temperature: { sensorType: 'temperature', ranges: [
          { label: 'Dingin', min: 0, max: 20, color: 'bg-blue-500' },
          { label: 'Normal', min: 20, max: 30, color: 'bg-green-500' },
          { label: 'Hangat', min: 30, max: 40, color: 'bg-orange-500' },
          { label: 'Panas', min: 40, max: 50, color: 'bg-red-700' },
        ]},
      };

      for (const [key, config] of Object.entries(sensorConfigs)) {
        await set(ref(rtdb, `sensorConfigs/${key}`), config);
      }
      for (const [key, classConfig] of Object.entries(classConfigs)) {
        await set(ref(rtdb, `classifications/${key}`), classConfig);
      }

      if (currentUser) {
        ActivityLogService.logActivity('sensor_seed', 'Menambahkan konfigurasi sensor TDS, Turbidity, DO, Suhu', currentUser.uid, currentUser.email ?? '').catch(console.error);
      }
      setSuccess(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menambahkan sensor'); }
    finally { setSeeding(false); }
  };

  const colorOpts = [
    { value: 'bg-red-700', label: 'Merah Tua' },
    { value: 'bg-orange-500', label: 'Oranye' },
    { value: 'bg-green-500', label: 'Hijau' },
    { value: 'bg-blue-500', label: 'Biru' },
    { value: 'bg-purple-700', label: 'Ungu' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-surface-50">Pengaturan</h1>
        <p className="text-surface-400 mt-1">Konfigurasi klasifikasi pH</p>
      </div>

      <div className="glass rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-surface-100">Klasifikasi pH</h2>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={resetDefaults}>Reset Default</Button>
            <Button variant="ghost" size="sm" onClick={addRange}>+ Tambah</Button>
          </div>
        </div>

        {error && <div className="mb-4"><ErrorBanner message={error} onDismiss={() => setError(null)} /></div>}
        {success && (
          <div className="mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-sm text-green-300 animate-fade-in flex items-center gap-2">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Klasifikasi berhasil disimpan</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-surface-400 uppercase">
                <th className="px-3 py-2 text-left">Label</th>
                <th className="px-3 py-2 text-left">Min</th>
                <th className="px-3 py-2 text-left">Max</th>
                <th className="px-3 py-2 text-left">Warna</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-800">
              {ranges.map((r, i) => (
                <tr key={i}>
                  <td className="px-3 py-2">
                    <input value={r.label} onChange={(e) => updateRange(i, 'label', e.target.value)}
                      className="w-full bg-surface-800 border border-surface-600 rounded px-3 py-2 text-sm text-surface-100 min-h-[44px]" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" step="0.1" value={r.min} onChange={(e) => updateRange(i, 'min', e.target.value)}
                      className="w-20 bg-surface-800 border border-surface-600 rounded px-3 py-2 text-sm text-surface-100 min-h-[44px]" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" step="0.1" value={r.max} onChange={(e) => updateRange(i, 'max', e.target.value)}
                      className="w-20 bg-surface-800 border border-surface-600 rounded px-3 py-2 text-sm text-surface-100 min-h-[44px]" />
                  </td>
                  <td className="px-3 py-2">
                    <select value={r.color} onChange={(e) => updateRange(i, 'color', e.target.value)}
                      className="bg-surface-800 border border-surface-600 rounded px-3 py-2 text-sm text-surface-100 min-h-[44px]">
                      {colorOpts.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <button onClick={() => removeRange(i)} disabled={ranges.length <= 2}
                      title="Hapus kategori"
                      className="text-red-400 hover:text-red-300 disabled:opacity-30 min-h-[44px] min-w-[44px] flex items-center justify-center">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!validation.valid && (
          <p className="mt-3 text-sm text-amber-400 flex items-center gap-2">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span>{validation.error}</span>
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <Button onClick={handleSave} loading={saving} disabled={!validation.valid}>Simpan</Button>
        </div>
      </div>

      {/* Seed Sensor Config */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-lg font-semibold text-surface-100 mb-2">Tambah Sensor Baru</h2>
        <p className="text-surface-500 text-sm mb-4">
          Tambahkan konfigurasi sensor TDS, Turbidity, Dissolved Oxygen, dan Suhu ke database.
          Arsitektur extensible sudah siap — sensor baru akan otomatis muncul di Dashboard.
        </p>
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">TDS (ppm)</span>
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/20">Turbidity (NTU)</span>
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">DO (mg/L)</span>
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-orange-500/10 text-orange-400 border border-orange-500/20">Suhu (°C)</span>
        </div>
        <Button variant="secondary" onClick={seedSensorConfigs} loading={seeding}>
          Tambahkan 4 Sensor
        </Button>
      </div>
    </div>
  );
}

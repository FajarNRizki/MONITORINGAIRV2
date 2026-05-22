import { useState, useEffect, useCallback } from 'react';
import * as ActivityLogService from '@/services/ActivityLogService';
import type { ActivityLogEntry } from '@/services/ActivityLogService';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

const ACTION_ICONS: Record<string, string> = {
  'role_change': '🛡️',
  'user_edit': '✏️',
  'user_delete': '🗑️',
  'classification_save': '⚙️',
  'sensor_seed': '🌡️',
  'login': '🔑',
};

export function ActivityLogPage() {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ActivityLogService.getActivityLogs(200);
      setLogs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat log');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = filter
    ? logs.filter(
        (l) =>
          l.action.toLowerCase().includes(filter.toLowerCase()) ||
          l.detail.toLowerCase().includes(filter.toLowerCase()) ||
          l.userEmail.toLowerCase().includes(filter.toLowerCase())
      )
    : logs;

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-50">Log Aktivitas</h1>
          <p className="text-surface-400 mt-1">{logs.length} aktivitas tercatat</p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Cari aktivitas..."
            className="admin-form-input"
            style={{ maxWidth: '220px' }}
          />
          <Button variant="secondary" size="sm" onClick={fetchLogs}>
            ↻ Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="glass rounded-xl p-6 text-center">
          <p className="text-red-400 mb-3">{error}</p>
          <Button variant="secondary" size="sm" onClick={fetchLogs}>Coba Lagi</Button>
        </div>
      )}

      <div className="glass rounded-xl overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-surface-500">
            {filter ? 'Tidak ada aktivitas yang cocok dengan pencarian' : 'Belum ada aktivitas tercatat'}
          </div>
        ) : (
          <div className="activity-log-list">
            {filteredLogs.map((log) => (
              <div key={log.id} className="activity-log-item">
                <div className="activity-log-icon">
                  {ACTION_ICONS[log.action] ?? '📋'}
                </div>
                <div className="activity-log-content">
                  <div className="activity-log-header">
                    <span className="activity-log-action">{log.action.replace(/_/g, ' ')}</span>
                    <span className="activity-log-time">{formatDate(log.timestamp)}</span>
                  </div>
                  <p className="activity-log-detail">{log.detail}</p>
                  <p className="activity-log-user">oleh {log.userEmail}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

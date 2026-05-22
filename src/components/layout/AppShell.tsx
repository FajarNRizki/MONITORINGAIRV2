import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { OfflineIndicator } from '@/components/common/OfflineIndicator';
import { useConnectionStatus } from '@/hooks/useConnectionStatus';

export function AppShell() {
  const connected = useConnectionStatus();

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-shell__content">
        {!connected && (
          <div className="px-4 sm:px-6 mt-4">
            <OfflineIndicator />
          </div>
        )}
        <main className="app-shell__main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

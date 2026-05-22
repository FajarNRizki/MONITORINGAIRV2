import { useState, useEffect, useCallback } from 'react';
import * as AuthService from '@/services/AuthService';
import * as ActivityLogService from '@/services/ActivityLogService';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import type { UserProfile, UserRole } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

/* ─── Types ─── */
interface ModalState {
  type: 'edit' | 'delete' | null;
  user: UserProfile | null;
}

/* ─── Main Component ─── */
export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: null, user: null });
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await AuthService.getAllUsers();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      const message = err instanceof Error ? err.message : 'Gagal memuat data pengguna';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (uid: string, newRole: UserRole) => {
    if (uid === currentUser?.uid) return;
    setUpdating(uid);
    try {
      await AuthService.updateUserRole(uid, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.uid === uid ? { ...u, role: newRole } : u))
      );
      showToast(`Role berhasil diubah ke ${newRole}`);
      // Log activity
      if (currentUser) {
        ActivityLogService.logActivity(
          'role_change',
          `Mengubah role user ${users.find(u => u.uid === uid)?.email ?? uid} ke ${newRole}`,
          currentUser.uid,
          currentUser.email ?? ''
        ).catch(console.error);
      }
    } catch (err) {
      console.error('Failed to update role:', err);
      const message = err instanceof Error ? err.message : 'Gagal mengubah role';
      setError(message);
    } finally {
      setUpdating(null);
    }
  };

  const handleEditSave = async (uid: string, updates: { email: string; role: UserRole }) => {
    setUpdating(uid);
    try {
      await AuthService.updateUserProfile(uid, updates);
      setUsers((prev) =>
        prev.map((u) => (u.uid === uid ? { ...u, ...updates } : u))
      );
      setModal({ type: null, user: null });
      showToast('Data user berhasil diperbarui');
      // Log activity
      if (currentUser) {
        ActivityLogService.logActivity(
          'user_edit',
          `Mengedit profil user ${updates.email}`,
          currentUser.uid,
          currentUser.email ?? ''
        ).catch(console.error);
      }
    } catch (err) {
      console.error('Failed to update user:', err);
      const message = err instanceof Error ? err.message : 'Gagal memperbarui user';
      setError(message);
    } finally {
      setUpdating(null);
    }
  };

  const handleDelete = async (uid: string) => {
    setUpdating(uid);
    try {
      await AuthService.deleteUserProfile(uid);
      setUsers((prev) => prev.filter((u) => u.uid !== uid));
      setModal({ type: null, user: null });
      showToast('User berhasil dihapus dari database');
      // Log activity
      if (currentUser) {
        ActivityLogService.logActivity(
          'user_delete',
          `Menghapus user ${users.find(u => u.uid === uid)?.email ?? uid}`,
          currentUser.uid,
          currentUser.email ?? ''
        ).catch(console.error);
      }
    } catch (err) {
      console.error('Failed to delete user:', err);
      const message = err instanceof Error ? err.message : 'Gagal menghapus user';
      setError(message);
    } finally {
      setUpdating(null);
    }
  };

  const formatDate = (ts: number) => {
    if (!ts || ts <= 0) return '—';
    return new Date(ts).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-surface-50">Kelola User</h1>
        </div>
        <div className="glass rounded-xl p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-red-500/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-surface-100">Gagal Memuat Data</h2>
          <p className="text-surface-400 max-w-md mx-auto">
            {error.includes('Permission denied')
              ? 'Anda tidak memiliki izin untuk mengakses data pengguna. Pastikan akun Anda memiliki role Admin di Firebase Database.'
              : error}
          </p>
          <Button variant="primary" size="sm" onClick={() => { setError(null); fetchUsers(); }}>
            Coba Lagi
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast notification */}
      {toast && (
        <div className="admin-toast">
          <svg className="w-4 h-4 text-green-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-50">Kelola User</h1>
          <p className="text-surface-400 mt-1">
            {users.length} pengguna terdaftar
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari email atau role..."
            className="admin-form-input"
            style={{ maxWidth: '200px' }}
          />
          <Button variant="secondary" size="sm" onClick={fetchUsers}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Users table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-surface-800/50">
                <th className="px-6 py-4 text-left text-xs font-medium text-surface-400 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-surface-400 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-surface-400 uppercase tracking-wider">
                  Terdaftar
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-surface-400 uppercase tracking-wider">
                  Login Terakhir
                </th>
                <th className="px-6 py-4 text-center text-xs font-medium text-surface-400 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-800">
              {users
                .filter((u) =>
                  !search ||
                  (u.email ?? '').toLowerCase().includes(search.toLowerCase()) ||
                  u.role.toLowerCase().includes(search.toLowerCase()) ||
                  u.uid.toLowerCase().includes(search.toLowerCase())
                )
                .map((u) => {
                const isSelf = u.uid === currentUser?.uid;
                return (
                  <tr
                    key={u.uid}
                    className={`hover:bg-surface-800/30 transition-colors ${
                      isSelf ? 'bg-primary-500/5' : ''
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {(u.email ?? '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-surface-100 truncate">
                            {u.email || '(tidak ada email)'}
                          </p>
                          {isSelf && (
                            <span className="text-xs text-primary-400">
                              (Anda)
                            </span>
                          )}
                          <p className="text-xs text-surface-600 truncate font-mono">
                            {u.uid.slice(0, 12)}…
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.role === 'admin'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : 'bg-surface-700 text-surface-400 border border-surface-600'
                        }`}
                      >
                        {u.role === 'admin' ? 'Admin' : 'User'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-surface-400">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-sm text-surface-400">
                      {formatDate(u.lastLoginAt)}
                    </td>
                    <td className="px-6 py-4">
                      {isSelf ? (
                        <span className="text-xs text-surface-600 block text-center">—</span>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                          {/* Toggle role */}
                          <button
                            onClick={() =>
                              handleRoleChange(
                                u.uid,
                                u.role === 'admin' ? 'user' : 'admin'
                              )
                            }
                            disabled={updating === u.uid}
                            className="admin-action-btn admin-action-btn--role"
                            title={u.role === 'admin' ? 'Jadikan User' : 'Jadikan Admin'}
                          >
                            {updating === u.uid ? (
                              <LoadingSpinnerSmall />
                            ) : (
                              <ShieldIcon />
                            )}
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => setModal({ type: 'edit', user: u })}
                            className="admin-action-btn admin-action-btn--edit"
                            title="Edit User"
                          >
                            <EditIcon />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setModal({ type: 'delete', user: u })}
                            className="admin-action-btn admin-action-btn--delete"
                            title="Hapus User"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {users.length === 0 && (
          <div className="p-12 text-center text-surface-500">
            Belum ada pengguna terdaftar
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {modal.type === 'edit' && modal.user && (
        <EditUserModal
          user={modal.user}
          loading={updating === modal.user.uid}
          onSave={(updates) => handleEditSave(modal.user!.uid, updates)}
          onClose={() => setModal({ type: null, user: null })}
        />
      )}

      {/* Delete Confirmation Modal */}
      {modal.type === 'delete' && modal.user && (
        <DeleteUserModal
          user={modal.user}
          loading={updating === modal.user.uid}
          onConfirm={() => handleDelete(modal.user!.uid)}
          onClose={() => setModal({ type: null, user: null })}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════
   Edit User Modal
   ═══════════════════════════════════════ */

function EditUserModal({
  user,
  loading,
  onSave,
  onClose,
}: {
  user: UserProfile;
  loading: boolean;
  onSave: (updates: { email: string; role: UserRole }) => void;
  onClose: () => void;
}) {
  const [email, setEmail] = useState(user.email || '');
  const [role, setRole] = useState<UserRole>(user.role);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ email: email.trim(), role });
  };

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal__header">
          <div className="admin-modal__header-icon admin-modal__header-icon--edit">
            <EditIcon />
          </div>
          <div>
            <h2 className="admin-modal__title">Edit User</h2>
            <p className="admin-modal__subtitle">
              Ubah data profil pengguna
            </p>
          </div>
          <button onClick={onClose} className="admin-modal__close">
            <CloseIcon />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-modal__body">
            {/* UID (read-only) */}
            <div className="admin-form-group">
              <label className="admin-form-label">User ID</label>
              <input
                type="text"
                value={user.uid}
                readOnly
                className="admin-form-input admin-form-input--readonly"
              />
            </div>

            {/* Email */}
            <div className="admin-form-group">
              <label className="admin-form-label">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="admin-form-input"
                placeholder="user@example.com"
                required
              />
              <p className="admin-form-hint">
                Mengubah email di sini hanya mengubah data profil, bukan akun login Firebase Auth.
              </p>
            </div>

            {/* Role */}
            <div className="admin-form-group">
              <label className="admin-form-label">Role</label>
              <div className="admin-role-selector">
                <button
                  type="button"
                  onClick={() => setRole('user')}
                  className={`admin-role-option ${role === 'user' ? 'admin-role-option--active' : ''}`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  User
                </button>
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className={`admin-role-option ${role === 'admin' ? 'admin-role-option--active admin-role-option--admin' : ''}`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  Admin
                </button>
              </div>
            </div>

            {/* Info */}
            <div className="admin-form-group">
              <label className="admin-form-label">Informasi</label>
              <div className="admin-info-grid">
                <div className="admin-info-item">
                  <span className="admin-info-label">Terdaftar</span>
                  <span className="admin-info-value">
                    {user.createdAt && user.createdAt > 0
                      ? new Date(user.createdAt).toLocaleString('id-ID')
                      : '—'}
                  </span>
                </div>
                <div className="admin-info-item">
                  <span className="admin-info-label">Login Terakhir</span>
                  <span className="admin-info-value">
                    {user.lastLoginAt && user.lastLoginAt > 0
                      ? new Date(user.lastLoginAt).toLocaleString('id-ID')
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="admin-modal__footer">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={loading}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   Delete User Modal
   ═══════════════════════════════════════ */

function DeleteUserModal({
  user,
  loading,
  onConfirm,
  onClose,
}: {
  user: UserProfile;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [confirmText, setConfirmText] = useState('');
  const canDelete = confirmText === 'HAPUS';

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal__header">
          <div className="admin-modal__header-icon admin-modal__header-icon--delete">
            <TrashIcon />
          </div>
          <div>
            <h2 className="admin-modal__title">Hapus User</h2>
            <p className="admin-modal__subtitle">
              Tindakan ini tidak dapat dibatalkan
            </p>
          </div>
          <button onClick={onClose} className="admin-modal__close">
            <CloseIcon />
          </button>
        </div>

        <div className="admin-modal__body">
          <div className="admin-delete-warning">
            <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <div>
              <p className="text-sm text-surface-200">
                Anda akan menghapus profil user berikut dari database:
              </p>
              <div className="admin-delete-user-info">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {(user.email ?? '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-surface-100">
                    {user.email || '(tidak ada email)'}
                  </p>
                  <p className="text-xs text-surface-500 font-mono">
                    {user.uid}
                  </p>
                </div>
              </div>
              <p className="text-xs text-surface-500 mt-2">
                Catatan: tindakan ini hanya menghapus profil dari database. Akun Firebase Auth harus dihapus terpisah melalui Firebase Console.
              </p>
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-form-label">
              Ketik <strong className="text-red-400">HAPUS</strong> untuk konfirmasi
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              className="admin-form-input admin-form-input--danger"
              placeholder="HAPUS"
              autoFocus
            />
          </div>
        </div>

        <div className="admin-modal__footer">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={loading}
            disabled={!canDelete}
            onClick={onConfirm}
          >
            Hapus User
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   Icon Components
   ═══════════════════════════════════════ */

function EditIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function LoadingSpinnerSmall() {
  return (
    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}

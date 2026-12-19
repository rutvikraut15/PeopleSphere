import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, UserCheck, Users, UserCog } from 'lucide-react';
import { userAdminService } from '../../services/hrmsService';
import type { UserAccount, UserRole } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await userAdminService.getAll();
      setUsers(data);
    } catch (err) {
      const msg = extractApiErrorMessage(err);
      setError(msg);
      showToast('Failed to load users', 'error', msg);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const metrics = useMemo(
    () => ({
      total: users.length,
      admins: users.filter((u) => u.role === 'ADMIN').length,
      hrManagers: users.filter((u) => u.role === 'HR').length,
      active: users.filter((u) => u.enabled).length,
    }),
    [users]
  );

  const handleRoleChange = async (userId: number, role: UserRole) => {
    setUpdatingId(userId);
    try {
      const updated = await userAdminService.updateRole(userId, role);
      setUsers((prev) => prev.map((u) => (u.userId === userId ? updated : u)));
      showToast('Role updated', 'success', `Assigned ${role} permissions.`);
    } catch (err) {
      showToast('Role update failed', 'error', extractApiErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusToggle = async (target: UserAccount) => {
    setUpdatingId(target.userId);
    try {
      const updated = await userAdminService.updateStatus(target.userId, !target.enabled);
      setUsers((prev) => prev.map((u) => (u.userId === target.userId ? updated : u)));
      showToast(
        updated.enabled ? 'Account enabled' : 'Account disabled',
        updated.enabled ? 'success' : 'warning'
      );
    } catch (err) {
      showToast('Status update failed', 'error', extractApiErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration & Security"
        title="User & Role Access Control"
        description="Administer system accounts, assign RBAC permission tiers (ADMIN, HR, EMPLOYEE), and manage account activation."
      />

      {!loading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Accounts"
            value={metrics.total}
            subtitle="Registered PeopleSphere identities"
            icon={Users}
            accent="cobalt"
          />
          <StatCard
            title="System Admins"
            value={metrics.admins}
            subtitle="Full administrative & RBAC control"
            icon={ShieldCheck}
            accent="midnight"
          />
          <StatCard
            title="HR Managers"
            value={metrics.hrManagers}
            subtitle="Workforce, leave & payroll operators"
            icon={UserCog}
            accent="teal"
          />
          <StatCard
            title="Active Accounts"
            value={metrics.active}
            subtitle="Enabled for workspace sign-in"
            icon={UserCheck}
            accent="success"
          />
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : error ? (
        <div
          role="alert"
          className="card-surface border-rose-200 bg-rose-50/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            <p className="font-display text-sm font-bold text-status-danger">
              Unable to load user accounts
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">{error}</p>
          </div>
          <button type="button" onClick={loadUsers} className="btn-secondary btn-sm shrink-0">
            Retry
          </button>
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No user accounts found"
          description="Registered system accounts will appear here for role and access administration."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="table-header-row">
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">RBAC Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Account Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {users.map((u) => {
                  const isSelf = u.userId === currentUser?.userId;
                  return (
                    <tr key={u.userId} className="table-body-row">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={u.fullName}
                            size="sm"
                            statusDot={u.enabled ? 'online' : 'offline'}
                          />
                          <div>
                            <p className="text-xs font-semibold text-ink">
                              {u.fullName}{' '}
                              {isSelf && (
                                <span className="ml-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-ink-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary">
                        {u.username}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={u.role}
                          disabled={updatingId === u.userId || isSelf}
                          onChange={(e) => handleRoleChange(u.userId, e.target.value as UserRole)}
                          className="input-compact disabled:opacity-55"
                          aria-label={`Role for ${u.username || u.email || u.fullName}`}
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="HR">HR</option>
                          <option value="EMPLOYEE">EMPLOYEE</option>
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge value={u.enabled ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-muted tabular-nums">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={updatingId === u.userId || isSelf}
                          onClick={() => handleStatusToggle(u)}
                          className="btn-secondary btn-sm"
                        >
                          {u.enabled ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile User Account Cards */}
          <div className="md:hidden divide-y divide-line">
            {users.map((u) => {
              const isSelf = u.userId === currentUser?.userId;
              return (
                <div key={u.userId} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={u.fullName}
                        size="sm"
                        statusDot={u.enabled ? 'online' : 'offline'}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">
                          {u.fullName}{' '}
                          {isSelf && (
                            <span className="ml-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-ink-muted truncate">{u.email}</p>
                      </div>
                    </div>
                    <Badge value={u.enabled ? 'ACTIVE' : 'INACTIVE'} />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <select
                      value={u.role}
                      disabled={updatingId === u.userId || isSelf}
                      onChange={(e) => handleRoleChange(u.userId, e.target.value as UserRole)}
                      className="input-compact disabled:opacity-55"
                      aria-label={`Mobile role for ${u.username || u.email || u.fullName}`}
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="HR">HR</option>
                      <option value="EMPLOYEE">EMPLOYEE</option>
                    </select>
                    <button
                      type="button"
                      disabled={updatingId === u.userId || isSelf}
                      onClick={() => handleStatusToggle(u)}
                      className="btn-secondary btn-sm"
                    >
                      {u.enabled ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

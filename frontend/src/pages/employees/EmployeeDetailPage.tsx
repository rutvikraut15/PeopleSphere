import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
} from 'lucide-react';
import {
  attendanceService,
  departmentService,
  employeeService,
  leaveService,
} from '../../services/hrmsService';
import type {
  AttendanceRecord,
  Department,
  Employee,
  LeaveBalanceResponse,
  LeaveRecord,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  extractApiErrorMessage,
  formatCurrencyExact,
  formatDate,
  formatEnumLabel,
  formatTime,
} from '../../utils/formatters';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmployeeFormModal } from '../../components/employees/EmployeeFormModal';

interface EmployeeDetailPageProps {
  selfMode?: boolean;
}

export const EmployeeDetailPage: React.FC<EmployeeDetailPageProps> = ({ selfMode = false }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdminOrHr } = useAuth();
  const { showToast } = useToast();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [balances, setBalances] = useState<LeaveBalanceResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'attendance' | 'leaves'>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const emp = selfMode
        ? await employeeService.getMyProfile()
        : await employeeService.getById(Number(id));
      setEmployee(emp);

      const [depts, attPage, leavePage, bal] = await Promise.all([
        isAdminOrHr ? departmentService.getAll() : Promise.resolve([]),
        attendanceService.getRecords({ employeeId: emp.employeeId, page: 0, size: 10 }),
        leaveService.getAll({ employeeId: emp.employeeId, page: 0, size: 10 }),
        leaveService.getBalances({ employeeId: emp.employeeId }),
      ]);
      setDepartments(depts);
      setAttendance(attPage.content);
      setLeaves(leavePage.content);
      setBalances(bal);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load employee profile.'));
    } finally {
      setLoading(false);
    }
  }, [id, selfMode, isAdminOrHr]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!employee) return;
    setDeleting(true);
    try {
      await employeeService.delete(employee.employeeId);
      showToast('Employee deleted', 'success');
      navigate('/employees');
    } catch (err) {
      showToast('Delete failed', 'error', extractApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="card-surface overflow-hidden">
          <div className="h-24 bg-midnight/90" />
          <div className="p-6 flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-slate-200" />
            <div className="space-y-2">
              <div className="h-5 w-48 rounded bg-slate-200" />
              <div className="h-3.5 w-32 rounded bg-slate-100" />
            </div>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="card-surface h-48 bg-slate-100/60" />
          <div className="card-surface h-48 bg-slate-100/60" />
        </div>
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="card-surface p-10 text-center space-y-4">
        <p className="font-display text-base font-bold text-ink">
          {error || 'Employee profile not found'}
        </p>
        <button type="button" onClick={() => navigate('/dashboard')} className="btn-secondary">
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!selfMode && (
        <button
          type="button"
          onClick={() => navigate('/employees')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Employee Directory
        </button>
      )}

      {/* Architectural Profile Hero Card */}
      <div className="card-surface overflow-hidden">
        <div className="relative h-20 sm:h-24 bg-midnight overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-indigo/30 blur-2xl" />
          <div className="pointer-events-none absolute left-1/3 -bottom-16 h-36 w-36 rounded-full bg-teal/20 blur-2xl" />
        </div>

        <div className="px-6 pb-5 pt-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="-mt-11 sm:-mt-12 rounded-full ring-4 ring-white bg-white shadow-sm w-fit shrink-0">
                <Avatar name={employee.fullName} size="xl" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold text-ink">{employee.fullName}</h1>
                  <Badge value={employee.employmentStatus} />
                  <span className="rounded-md bg-surface-muted border border-line px-2 py-0.5 font-mono text-xs font-medium text-ink-secondary">
                    {employee.employeeCode}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-ink-secondary">
                  {employee.designation} ·{' '}
                  <button
                    type="button"
                    onClick={() => navigate(`/departments/${employee.departmentId}`)}
                    className="text-indigo hover:underline font-semibold"
                  >
                    {employee.departmentName}
                  </button>
                </p>
              </div>
            </div>

            {isAdminOrHr && (
              <div className="flex items-center gap-2.5 shrink-0">
                <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary">
                  <Pencil className="h-4 w-4" />
                  Edit Profile
                </button>
                {!selfMode && (
                  <button type="button" onClick={() => setDeleteOpen(true)} className="btn-danger">
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Quick Contact Pills */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface-muted border border-line px-3 py-1.5">
              <Mail className="h-3.5 w-3.5 text-indigo" />
              {employee.email}
            </span>
            {employee.phone && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface-muted border border-line px-3 py-1.5">
                <Phone className="h-3.5 w-3.5 text-teal-600" />
                {employee.phone}
              </span>
            )}
            {employee.workLocation && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface-muted border border-line px-3 py-1.5">
                <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                {employee.workLocation}
              </span>
            )}
          </div>

          {/* Underline Tab Bar */}
          <div
            role="tablist"
            aria-label="Employee profile sections"
            className="mt-6 flex items-center gap-1 border-t border-line pt-3 overflow-x-auto"
          >
            {[
              { id: 'overview', label: 'Overview & Employment' },
              { id: 'attendance', label: `Attendance (${attendance.length})` },
              { id: 'leaves', label: `Leave History (${leaves.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-indigo text-white shadow-xs'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card-surface p-6">
            <h2 className="font-display text-base font-bold text-ink mb-4">
              Contact &amp; Personal Details
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {[
                { label: 'First Name', value: employee.firstName },
                { label: 'Last Name', value: employee.lastName },
                { label: 'Work Email', value: employee.email, breakAll: true },
                { label: 'Phone Number', value: employee.phone || '—' },
                { label: 'Work Location', value: employee.workLocation || '—' },
                { label: 'Employee Code', value: employee.employeeCode, mono: true },
              ].map((item) => (
                <div key={item.label} className="surface-well p-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {item.label}
                  </dt>
                  <dd
                    className={`mt-1 text-sm font-medium text-ink ${
                      item.mono ? 'font-mono' : ''
                    } ${item.breakAll ? 'break-all' : ''}`}
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="card-surface p-6">
            <h2 className="font-display text-base font-bold text-ink mb-4">
              Employment &amp; Compensation
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="surface-well p-3.5 flex items-start gap-2.5">
                <Building2 className="h-4 w-4 text-indigo mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Department
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">{employee.departmentName}</dd>
                </div>
              </div>
              <div className="surface-well p-3.5 flex items-start gap-2.5">
                <Briefcase className="h-4 w-4 text-indigo mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Designation
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">{employee.designation}</dd>
                </div>
              </div>
              <div className="surface-well p-3.5 flex items-start gap-2.5">
                <Calendar className="h-4 w-4 text-teal-600 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Joining Date
                  </dt>
                  <dd className="mt-1 font-semibold text-ink tabular-nums">
                    {formatDate(employee.joiningDate)}
                  </dd>
                </div>
              </div>
              <div className="surface-well p-3.5 flex items-start gap-2.5">
                <CreditCard className="h-4 w-4 text-teal-600 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Monthly Base Salary
                  </dt>
                  <dd className="mt-1 font-bold text-ink tabular-nums">
                    {formatCurrencyExact(employee.salary)}
                  </dd>
                </div>
              </div>
              <div className="surface-well p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Employment Type
                </dt>
                <dd className="mt-1.5">
                  <Badge value={employee.employmentType} />
                </dd>
              </div>
              <div className="surface-well p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Lifecycle Status
                </dt>
                <dd className="mt-1.5">
                  <Badge value={employee.employmentStatus} />
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="card-surface overflow-hidden">
          <div className="border-b border-line bg-surface-muted/50 px-5 py-4">
            <h2 className="font-display text-base font-bold text-ink">Recent Attendance Log</h2>
          </div>
          {attendance.length === 0 ? (
            <div className="p-10 text-center text-xs text-ink-muted">
              No attendance entries recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="table-header-row">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-4 py-3">Check In</th>
                    <th className="px-4 py-3">Check Out</th>
                    <th className="px-4 py-3">Work Hours</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {attendance.map((rec) => (
                    <tr key={rec.attendanceId} className="table-body-row">
                      <td className="px-5 py-3 text-xs font-semibold text-ink tabular-nums">
                        {formatDate(rec.workDate)}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums">
                        {formatTime(rec.checkInTime)}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums">
                        {formatTime(rec.checkOutTime)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-ink tabular-nums">
                        {rec.workHours != null ? `${rec.workHours} hrs` : '—'}
                      </td>
                      <td className="px-5 py-3">
                        <Badge value={rec.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'leaves' && (
        <div className="space-y-5">
          {balances && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {balances.balances.map((b) => {
                const pct =
                  b.annualAllowance > 0
                    ? Math.min(100, Math.round((b.remainingDays / b.annualAllowance) * 100))
                    : 0;
                return (
                  <div key={b.leaveType} className="card-surface p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      {formatEnumLabel(b.leaveType)}
                    </p>
                    <p className="mt-1.5 font-display text-xl font-bold text-ink tabular-nums">
                      {b.remainingDays}{' '}
                      <span className="text-xs font-normal text-ink-muted">
                        / {b.annualAllowance}d
                      </span>
                    </p>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="card-surface overflow-hidden">
            <div className="border-b border-line bg-surface-muted/50 px-5 py-4">
              <h2 className="font-display text-base font-bold text-ink">Leave Request History</h2>
            </div>
            {leaves.length === 0 ? (
              <div className="p-10 text-center text-xs text-ink-muted">
                No leave requests submitted.
              </div>
            ) : (
              <div className="divide-y divide-line/80">
                {leaves.map((l) => (
                  <div
                    key={l.leaveId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {formatEnumLabel(l.leaveType)} Leave · {l.totalDays} day(s)
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {formatDate(l.startDate)} – {formatDate(l.endDate)} · {l.reason}
                      </p>
                    </div>
                    <Badge value={l.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {isAdminOrHr && (
        <EmployeeFormModal
          isOpen={editOpen}
          onClose={() => setEditOpen(false)}
          onSuccess={loadData}
          departments={departments}
          employee={employee}
        />
      )}

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Employee Record"
        description={`Are you sure you want to permanently remove ${employee.fullName}?`}
        confirmLabel="Delete Employee"
        isLoading={deleting}
      />
    </div>
  );
};

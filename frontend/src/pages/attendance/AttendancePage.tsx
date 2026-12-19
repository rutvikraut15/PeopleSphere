import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarClock, CalendarRange, CheckCircle2, Clock, LogIn, LogOut } from 'lucide-react';
import { attendanceService, employeeService } from '../../services/hrmsService';
import type { AttendanceRecord, AttendanceSummary, Employee, PageResponse } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage, formatDate, formatTime } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';

export const AttendancePage: React.FC = () => {
  const { user, isAdminOrHr } = useAuth();
  const { showToast } = useToast();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [records, setRecords] = useState<PageResponse<AttendanceRecord> | null>(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const hasAutoSelectedRef = useRef(false);

  const effectiveTargetEmpId = selectedEmpId
    ? Number(selectedEmpId)
    : user?.employeeId ?? undefined;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recPage, empList] = await Promise.all([
        attendanceService.getRecords({
          employeeId: selectedEmpId ? Number(selectedEmpId) : undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          size,
        }),
        isAdminOrHr ? employeeService.getAll() : Promise.resolve([]),
      ]);
      setRecords(recPage);
      setEmployees(empList);

      if (effectiveTargetEmpId || !isAdminOrHr) {
        try {
          const sum = await attendanceService.getSummary({
            employeeId: effectiveTargetEmpId,
          });
          setSummary(sum);
        } catch {
          setSummary(null);
        }
      } else if (empList.length > 0 && !selectedEmpId && !hasAutoSelectedRef.current) {
        hasAutoSelectedRef.current = true;
        setSelectedEmpId(String(empList[0].employeeId));
      } else {
        setSummary(null);
      }
    } catch (err) {
      const msg = extractApiErrorMessage(err);
      setError(msg);
      showToast('Failed to load attendance', 'error', msg);
    } finally {
      setLoading(false);
    }
  }, [selectedEmpId, startDate, endDate, page, size, isAdminOrHr, effectiveTargetEmpId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCheckIn = async () => {
    setSubmitting(true);
    try {
      await attendanceService.checkIn({
        employeeId: effectiveTargetEmpId,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      showToast('Checked in', 'success', 'Attendance check-in recorded for today.');
      loadData();
    } catch (err) {
      showToast('Check-in blocked', 'error', extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    setSubmitting(true);
    try {
      await attendanceService.checkOut({
        employeeId: effectiveTargetEmpId,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      showToast('Checked out', 'success', 'Working hours calculated and saved.');
      loadData();
    } catch (err) {
      showToast('Check-out blocked', 'error', extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const todayRecord = summary?.todayRecord;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time & Attendance"
        title="Attendance Management"
        description="Track daily check-ins, calculate shift durations, and monitor monthly punctuality across the workforce."
        actions={
          isAdminOrHr && employees.length > 0 ? (
            <select
              value={selectedEmpId}
              onChange={(e) => {
                setSelectedEmpId(e.target.value);
                setPage(0);
              }}
              className="input-field sm:w-72"
              aria-label="Select employee for attendance"
            >
              <option value="">All Employees (Directory View)</option>
              {employees.map((e) => (
                <option key={e.employeeId} value={e.employeeId}>
                  {e.fullName} ({e.employeeCode})
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      {/* Architectural Check-In / Check-Out Console */}
      {(effectiveTargetEmpId || !isAdminOrHr) && (
        <div className="relative overflow-hidden rounded-2xl bg-midnight p-6 text-white shadow-elevated ring-1 ring-white/10">
          <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-indigo/25 blur-3xl" />
          <div className="pointer-events-none absolute left-1/4 -bottom-16 h-40 w-40 rounded-full bg-teal/20 blur-3xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-bright">
                <Clock className="h-3.5 w-3.5" />
                Today&apos;s Timecard · {formatDate(new Date().toISOString())}
              </div>
              <h2 className="mt-3 font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                {todayRecord
                  ? todayRecord.checkOutTime
                    ? `Completed Shift · ${todayRecord.workHours ?? 0} hrs`
                    : `Active Shift · Checked in at ${formatTime(todayRecord.checkInTime)}`
                  : 'Ready to start today’s shift'}
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                {todayRecord
                  ? `Current status: ${todayRecord.status}${
                      todayRecord.checkOutTime
                        ? ` · Checked out at ${formatTime(todayRecord.checkOutTime)}`
                        : ''
                    }`
                  : 'Check-ins recorded after 09:30 AM are automatically flagged as Late.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional shift note..."
                className="h-10 rounded-lg border border-white/15 bg-white/[0.08] px-3.5 text-sm text-white placeholder:text-slate-400 focus:border-teal-bright focus:bg-white/[0.12] focus:outline-none sm:w-60 transition-colors"
              />
              <button
                type="button"
                onClick={handleCheckIn}
                disabled={submitting || Boolean(todayRecord)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-45 disabled:pointer-events-none transition-all"
              >
                <LogIn className="h-4 w-4" />
                Check In
              </button>
              <button
                type="button"
                onClick={handleCheckOut}
                disabled={submitting || !todayRecord || Boolean(todayRecord.checkOutTime)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.08] px-4 text-sm font-semibold text-white hover:bg-white/[0.15] disabled:opacity-40 disabled:pointer-events-none transition-all"
              >
                <LogOut className="h-4 w-4" />
                Check Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Summary */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Present Days"
            value={summary.presentDays}
            subtitle={`Month ${summary.month}/${summary.year}`}
            icon={CheckCircle2}
            accent="success"
          />
          <StatCard
            title="Late Arrivals"
            value={summary.lateDays}
            subtitle="Check-in after 09:30 AM"
            icon={Clock}
            accent="warning"
          />
          <StatCard
            title="Half Days"
            value={summary.halfDays}
            subtitle="Shifts under 4 hours"
            icon={CalendarClock}
            accent="cobalt"
          />
          <StatCard
            title="Total Hours Logged"
            value={`${summary.totalWorkHours}h`}
            subtitle={`${summary.totalDays} attendance entries`}
            icon={Clock}
            accent="teal"
          />
        </div>
      )}

      {/* Date Range Filter */}
      <div className="card-surface p-4 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
          <CalendarRange className="h-3.5 w-3.5 text-indigo" />
          Date Range:
        </span>
        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(0);
          }}
          className="input-compact"
          aria-label="Filter start date"
        />
        <span className="text-xs text-ink-muted">to</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(0);
          }}
          className="input-compact"
          aria-label="Filter end date"
        />
        {(startDate || endDate) && (
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
              setPage(0);
            }}
            className="text-xs font-semibold text-indigo hover:underline ml-auto"
          >
            Clear dates
          </button>
        )}
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : error ? (
        <div
          role="alert"
          className="card-surface border-rose-200 bg-rose-50/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            <p className="font-display text-sm font-bold text-status-danger">
              Unable to load attendance records
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">{error}</p>
          </div>
          <button type="button" onClick={loadData} className="btn-secondary btn-sm shrink-0">
            Retry
          </button>
        </div>
      ) : !records || records.content.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No attendance records found"
          description="Check in above to start recording daily attendance and working hours."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="table-header-row">
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Check In</th>
                  <th className="px-4 py-3">Check Out</th>
                  <th className="px-4 py-3">Work Hours</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {records.content.map((rec) => (
                  <tr key={rec.attendanceId} className="table-body-row">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={rec.employeeName} size="sm" />
                        <div>
                          <p className="text-xs font-semibold text-ink">{rec.employeeName}</p>
                          <p className="text-[11px] text-ink-muted">
                            <span className="font-mono">{rec.employeeCode}</span>
                            {rec.departmentName ? ` · ${rec.departmentName}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-ink tabular-nums whitespace-nowrap">
                      {formatDate(rec.workDate)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatTime(rec.checkInTime)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatTime(rec.checkOutTime)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-ink tabular-nums whitespace-nowrap">
                      {rec.workHours != null ? `${rec.workHours} hrs` : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge value={rec.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-ink-muted max-w-[220px] truncate">
                      {rec.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Attendance Cards */}
          <div className="md:hidden divide-y divide-line">
            {records.content.map((rec) => (
              <div key={rec.attendanceId} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={rec.employeeName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{rec.employeeName}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {formatDate(rec.workDate)}
                      </p>
                    </div>
                  </div>
                  <Badge value={rec.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-surface-muted px-3 py-2 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-ink-muted">In</p>
                    <p className="font-medium text-ink tabular-nums">{formatTime(rec.checkInTime)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-ink-muted">Out</p>
                    <p className="font-medium text-ink tabular-nums">{formatTime(rec.checkOutTime)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-ink-muted">Hours</p>
                    <p className="font-semibold text-ink tabular-nums">
                      {rec.workHours != null ? `${rec.workHours}h` : '—'}
                    </p>
                  </div>
                </div>
                {rec.notes && <p className="text-xs text-ink-muted">{rec.notes}</p>}
              </div>
            ))}
          </div>
          <Pagination
            page={records.page}
            size={records.size}
            totalElements={records.totalElements}
            totalPages={records.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarOff, Check, Plus, X } from 'lucide-react';
import { employeeService, leaveService } from '../../services/hrmsService';
import type {
  Employee,
  LeaveBalanceResponse,
  LeaveRecord,
  LeaveStatus,
  LeaveType,
  PageResponse,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage, formatDate, formatEnumLabel } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';

const leaveSchema = z
  .object({
    employeeId: z.coerce.number().optional(),
    leaveType: z.enum(['ANNUAL', 'SICK', 'CASUAL', 'MATERNITY', 'PATERNITY', 'UNPAID']),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    reason: z.string().trim().min(5, 'Reason must be at least 5 characters').max(500),
  })
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: 'End date cannot be earlier than start date',
    path: ['endDate'],
  });

type LeaveFormValues = z.infer<typeof leaveSchema>;

export const LeavesPage: React.FC = () => {
  const { user, isAdminOrHr } = useAuth();
  const { showToast } = useToast();

  const [leaves, setLeaves] = useState<PageResponse<LeaveRecord> | null>(null);
  const [balances, setBalances] = useState<LeaveBalanceResponse | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [applyOpen, setApplyOpen] = useState(false);
  const [reviewingLeave, setReviewingLeave] = useState<{
    leave: LeaveRecord;
    action: 'approve' | 'reject';
  } | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeaveFormValues>({
    resolver: zodResolver(leaveSchema),
    defaultValues: {
      leaveType: 'ANNUAL',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      reason: '',
    },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [leavePage, empList] = await Promise.all([
        leaveService.getAll({
          status: (statusFilter as LeaveStatus) || undefined,
          page,
          size,
        }),
        isAdminOrHr ? employeeService.getAll() : Promise.resolve([]),
      ]);
      setLeaves(leavePage);
      setEmployees(empList);

      const balanceEmpId = user?.employeeId || empList[0]?.employeeId;
      if (balanceEmpId) {
        try {
          const bal = await leaveService.getBalances({ employeeId: balanceEmpId });
          setBalances(bal);
        } catch {
          setBalances(null);
        }
      }
    } catch (err) {
      const msg = extractApiErrorMessage(err);
      setError(msg);
      showToast('Failed to load leave requests', 'error', msg);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page, size, isAdminOrHr, user?.employeeId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onApplySubmit = async (values: LeaveFormValues) => {
    try {
      await leaveService.apply({
        employeeId: isAdminOrHr && values.employeeId ? values.employeeId : undefined,
        leaveType: values.leaveType as LeaveType,
        startDate: values.startDate,
        endDate: values.endDate,
        reason: values.reason,
      });
      showToast('Leave submitted', 'success', 'Your leave request has been sent for review.');
      setApplyOpen(false);
      reset();
      loadData();
    } catch (err) {
      showToast('Leave request failed', 'error', extractApiErrorMessage(err));
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewingLeave) return;
    setReviewSubmitting(true);
    try {
      if (reviewingLeave.action === 'approve') {
        await leaveService.approve(reviewingLeave.leave.leaveId, reviewComment);
        showToast('Leave approved', 'success');
      } else {
        await leaveService.reject(reviewingLeave.leave.leaveId, reviewComment);
        showToast('Leave rejected', 'info');
      }
      setReviewingLeave(null);
      setReviewComment('');
      loadData();
    } catch (err) {
      showToast('Action failed', 'error', extractApiErrorMessage(err));
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleCancel = async (leaveId: number) => {
    try {
      await leaveService.cancel(leaveId);
      showToast('Leave cancelled', 'info');
      loadData();
    } catch (err) {
      showToast('Cancel failed', 'error', extractApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time Off & Policies"
        title="Leave Management"
        description="Submit time-off requests, monitor annual policy balances, and review team leave approvals."
        actions={
          <button type="button" onClick={() => setApplyOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Request Leave
          </button>
        }
      />

      {/* Leave Balances Strip */}
      {balances && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {balances.balances.map((item) => {
            const pct =
              item.annualAllowance > 0
                ? Math.min(100, Math.round((item.remainingDays / item.annualAllowance) * 100))
                : 0;
            return (
              <div key={item.leaveType} className="card-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {formatEnumLabel(item.leaveType)}
                </p>
                <p className="mt-2 font-display text-xl font-bold text-ink tabular-nums">
                  {item.remainingDays}
                  <span className="text-xs font-normal text-ink-muted"> / {item.annualAllowance}d</span>
                </p>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-indigo transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-ink-muted tabular-nums">{item.usedDays}d used</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Segmented Status Filter Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-line bg-white p-1 shadow-xs">
        {[
          { label: 'All Requests', value: '' },
          { label: 'Pending', value: 'PENDING' },
          { label: 'Approved', value: 'APPROVED' },
          { label: 'Rejected', value: 'REJECTED' },
          { label: 'Cancelled', value: 'CANCELLED' },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatusFilter(tab.value);
              setPage(0);
            }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              statusFilter === tab.value
                ? 'bg-midnight text-white shadow-xs'
                : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Leave Requests Table */}
      {loading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : error ? (
        <div
          role="alert"
          className="card-surface border-rose-200 bg-rose-50/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            <p className="font-display text-sm font-bold text-status-danger">
              Unable to load leave requests
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">{error}</p>
          </div>
          <button type="button" onClick={loadData} className="btn-secondary btn-sm shrink-0">
            Retry
          </button>
        </div>
      ) : !leaves || leaves.content.length === 0 ? (
        <EmptyState
          icon={CalendarOff}
          title="No leave requests found"
          description="There are no leave requests matching the selected filter."
          action={
            <button type="button" onClick={() => setApplyOpen(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              Request Leave
            </button>
          }
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="table-header-row">
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Dates &amp; Duration</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {leaves.content.map((l) => (
                  <tr key={l.leaveId} className="table-body-row">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={l.employeeName} size="sm" />
                        <div>
                          <p className="text-xs font-semibold text-ink">{l.employeeName}</p>
                          <p className="text-[11px] text-ink-muted">
                            <span className="font-mono">{l.employeeCode}</span>
                            {l.departmentName ? ` · ${l.departmentName}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md bg-surface-muted border border-line px-2 py-0.5 text-xs font-medium text-ink">
                        {formatEnumLabel(l.leaveType)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-ink tabular-nums whitespace-nowrap">
                        {formatDate(l.startDate)} – {formatDate(l.endDate)}
                      </p>
                      <p className="text-[11px] text-ink-muted tabular-nums">{l.totalDays} day(s)</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary max-w-xs truncate">
                      {l.reason}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge value={l.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {l.status === 'PENDING' ? (
                        <div className="inline-flex items-center gap-1.5">
                          {isAdminOrHr && (
                            <>
                              <button
                                type="button"
                                onClick={() => setReviewingLeave({ leave: l, action: 'approve' })}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 hover:bg-emerald-100 transition-colors"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => setReviewingLeave({ leave: l, action: 'reject' })}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-status-danger ring-1 ring-inset ring-rose-600/20 hover:bg-rose-100 transition-colors"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCancel(l.leaveId)}
                            className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-ink-muted">
                          {l.reviewedBy ? `Reviewed by ${l.reviewedBy}` : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Leave Request Cards */}
          <div className="md:hidden divide-y divide-line">
            {leaves.content.map((l) => (
              <div key={l.leaveId} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={l.employeeName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{l.employeeName}</p>
                      <p className="text-xs text-ink-muted">
                        {formatEnumLabel(l.leaveType)} · {l.totalDays} day(s)
                      </p>
                    </div>
                  </div>
                  <Badge value={l.status} />
                </div>
                <div className="rounded-lg bg-surface-muted px-3 py-2 text-xs space-y-1">
                  <p className="font-semibold text-ink tabular-nums">
                    {formatDate(l.startDate)} – {formatDate(l.endDate)}
                  </p>
                  <p className="text-ink-secondary leading-relaxed">{l.reason}</p>
                </div>
                {l.status === 'PENDING' ? (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {isAdminOrHr && (
                      <>
                        <button
                          type="button"
                          onClick={() => setReviewingLeave({ leave: l, action: 'approve' })}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewingLeave({ leave: l, action: 'reject' })}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-status-danger ring-1 ring-inset ring-rose-600/20"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCancel(l.leaveId)}
                      className="btn-secondary btn-sm"
                    >
                      Cancel
                    </button>
                  </div>
                ) : l.reviewedBy ? (
                  <p className="text-right text-[11px] text-ink-muted">
                    Reviewed by {l.reviewedBy}
                  </p>
                ) : null}
              </div>
            ))}
          </div>

          <Pagination
            page={leaves.page}
            size={leaves.size}
            totalElements={leaves.totalElements}
            totalPages={leaves.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        </div>
      )}

      {/* Apply Leave Modal */}
      <Modal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="Submit Leave Request"
        subtitle="Dates are validated against overlapping requests and annual policy allowances."
      >
        <form onSubmit={handleSubmit(onApplySubmit)} className="space-y-4" noValidate>
          {isAdminOrHr && employees.length > 0 && (
            <div>
              <label htmlFor="leave-employee" className="field-label">Employee</label>
              <select id="leave-employee" className="input-field" {...register('employeeId')}>
                <option value="">My Linked Employee Profile</option>
                {employees.map((e) => (
                  <option key={e.employeeId} value={e.employeeId}>
                    {e.fullName} ({e.employeeCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="leave-type" className="field-label">
              Leave Type <span className="text-status-danger">*</span>
            </label>
            <select id="leave-type" className="input-field" {...register('leaveType')}>
              <option value="ANNUAL">Annual Leave (20 days/yr)</option>
              <option value="SICK">Sick Leave (10 days/yr)</option>
              <option value="CASUAL">Casual Leave (7 days/yr)</option>
              <option value="MATERNITY">Maternity Leave (90 days/yr)</option>
              <option value="PATERNITY">Paternity Leave (15 days/yr)</option>
              <option value="UNPAID">Unpaid Leave (30 days/yr)</option>
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="leave-start" className="field-label">
                Start Date <span className="text-status-danger">*</span>
              </label>
              <input
                id="leave-start"
                type="date"
                className="input-field"
                aria-invalid={Boolean(errors.startDate)}
                {...register('startDate')}
              />
              {errors.startDate && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.startDate.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="leave-end" className="field-label">
                End Date <span className="text-status-danger">*</span>
              </label>
              <input
                id="leave-end"
                type="date"
                className="input-field"
                aria-invalid={Boolean(errors.endDate)}
                {...register('endDate')}
              />
              {errors.endDate && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.endDate.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="leave-reason" className="field-label">
              Reason <span className="text-status-danger">*</span>
            </label>
            <textarea
              id="leave-reason"
              rows={3}
              className="textarea-field resize-none"
              placeholder="Provide context for your time-off request..."
              aria-invalid={Boolean(errors.reason)}
              {...register('reason')}
            />
            {errors.reason && (
              <p className="mt-1 text-xs font-medium text-status-danger">{errors.reason.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
            <button type="button" onClick={() => setApplyOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(reviewingLeave)}
        onClose={() => setReviewingLeave(null)}
        title={reviewingLeave?.action === 'approve' ? 'Approve Leave Request' : 'Reject Leave Request'}
        subtitle={
          reviewingLeave
            ? `${reviewingLeave.leave.employeeName} · ${reviewingLeave.leave.totalDays} day(s)`
            : undefined
        }
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="review-comment" className="field-label">Review Comment (Optional)</label>
            <textarea
              id="review-comment"
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="textarea-field resize-none"
              placeholder="Add an approval note or reason for rejection..."
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
            <button type="button" onClick={() => setReviewingLeave(null)} className="btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleReviewSubmit}
              disabled={reviewSubmitting}
              className={reviewingLeave?.action === 'approve' ? 'btn-primary' : 'btn-danger'}
            >
              {reviewSubmitting
                ? 'Saving...'
                : reviewingLeave?.action === 'approve'
                ? 'Confirm Approval'
                : 'Confirm Rejection'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, CreditCard, FileText, Info, Play, Plus, Printer } from 'lucide-react';
import { employeeService, payrollService } from '../../services/hrmsService';
import type { Employee, PageResponse, PayrollRecord } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage, formatCurrencyExact, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { BrandMark } from '../../components/common/BrandMark';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';

const payrollSchema = z.object({
  employeeId: z.coerce.number().min(1, 'Select an employee'),
  payYear: z.coerce.number().min(2020).max(2100),
  payMonth: z.coerce.number().min(1).max(12),
  basicSalary: z.coerce.number().min(0),
  allowances: z.coerce.number().min(0),
  bonus: z.coerce.number().min(0),
  deductions: z.coerce.number().min(0),
  notes: z.string().max(255).optional(),
});

type PayrollFormValues = z.infer<typeof payrollSchema>;

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const PayrollPage: React.FC = () => {
  const { isAdminOrHr } = useAuth();
  const { showToast } = useToast();

  const now = new Date();
  const [filterYear, setFilterYear] = useState<number>(now.getFullYear());
  const [filterMonth, setFilterMonth] = useState<number>(now.getMonth() + 1);
  const [records, setRecords] = useState<PageResponse<PayrollRecord> | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningBatch, setRunningBatch] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<PayrollRecord | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PayrollFormValues>({
    resolver: zodResolver(payrollSchema),
    defaultValues: {
      employeeId: 0,
      payYear: now.getFullYear(),
      payMonth: now.getMonth() + 1,
      basicSalary: 0,
      allowances: 0,
      bonus: 0,
      deductions: 0,
      notes: '',
    },
  });

  const employeeIdField = register('employeeId');
  const watchedBasic = Number(watch('basicSalary')) || 0;
  const watchedAllowances = Number(watch('allowances')) || 0;
  const watchedBonus = Number(watch('bonus')) || 0;
  const watchedDeductions = Number(watch('deductions')) || 0;
  const previewGross = watchedBasic + watchedAllowances + watchedBonus;
  const previewNet = Math.max(0, previewGross - watchedDeductions);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payrollPage, empList] = await Promise.all([
        payrollService.getAll({
          payYear: isAdminOrHr ? filterYear : undefined,
          payMonth: isAdminOrHr ? filterMonth : undefined,
          page,
          size,
        }),
        isAdminOrHr ? employeeService.getAll() : Promise.resolve([]),
      ]);
      setRecords(payrollPage);
      setEmployees(empList);
    } catch (err) {
      const msg = extractApiErrorMessage(err);
      setError(msg);
      showToast('Failed to load payroll', 'error', msg);
    } finally {
      setLoading(false);
    }
  }, [filterYear, filterMonth, page, size, isAdminOrHr, showToast]);

  useEffect(() => {
    if (selectedPayslip) {
      document.body.classList.add('printing-modal');
      return () => {
        document.body.classList.remove('printing-modal');
      };
    }
    return undefined;
  }, [selectedPayslip]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleBatchRun = async () => {
    setRunningBatch(true);
    try {
      const created = await payrollService.generateBatch(filterYear, filterMonth);
      showToast(
        'Payroll batch complete',
        'success',
        `Generated ${created.length} new payslip(s) for ${MONTH_NAMES[filterMonth - 1]} ${filterYear}.`
      );
      loadData();
    } catch (err) {
      showToast('Batch run failed', 'error', extractApiErrorMessage(err));
    } finally {
      setRunningBatch(false);
    }
  };

  const handleMarkPaid = async (payrollId: number) => {
    try {
      await payrollService.updateStatus(payrollId, 'PAID');
      showToast('Marked as Paid', 'success');
      loadData();
    } catch (err) {
      showToast('Update failed', 'error', extractApiErrorMessage(err));
    }
  };

  const onCreateSubmit = async (values: PayrollFormValues) => {
    try {
      await payrollService.create(values);
      showToast('Payslip generated', 'success');
      setCreateOpen(false);
      reset();
      loadData();
    } catch (err) {
      showToast('Failed to create payslip', 'error', extractApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Compensation Ledger"
        title="Payroll & Payslips"
        description="Compute internal salary earnings, allowances, bonuses, and itemized employee payslip statements."
        actions={
          isAdminOrHr ? (
            <>
              <button
                type="button"
                onClick={handleBatchRun}
                disabled={runningBatch}
                className="btn-secondary"
              >
                <Play className="h-4 w-4 text-teal-600" />
                {runningBatch ? 'Running...' : `Run ${MONTH_NAMES[filterMonth - 1]} Batch`}
              </button>
              <button
                type="button"
                onClick={() => {
                  reset({
                    employeeId: 0,
                    payYear: filterYear,
                    payMonth: filterMonth,
                    basicSalary: 0,
                    allowances: 0,
                    bonus: 0,
                    deductions: 0,
                    notes: '',
                  });
                  setCreateOpen(true);
                }}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" />
                New Payslip
              </button>
            </>
          ) : undefined
        }
      />

      {/* Scope Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-3 text-xs text-ink-secondary">
        <Info className="h-4 w-4 text-indigo shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-ink">Internal Payroll Calculation Engine:</strong>{' '}
          Computes gross and net compensation from base salary, allowances, bonuses, and internal deductions. Statutory tax filings and external bank disbursements are outside this module’s scope.
        </p>
      </div>

      {/* Period Filter for ADMIN/HR */}
      {isAdminOrHr && (
        <div className="card-surface p-4 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
            <Calendar className="h-3.5 w-3.5 text-indigo" />
            Pay Period:
          </span>
          <select
            value={filterMonth}
            onChange={(e) => {
              setFilterMonth(Number(e.target.value));
              setPage(0);
            }}
            className="input-compact w-40"
            aria-label="Pay month"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={filterYear}
            onChange={(e) => {
              setFilterYear(Number(e.target.value));
              setPage(0);
            }}
            min={2020}
            max={2100}
            className="input-compact w-28 tabular-nums"
            aria-label="Pay year"
          />
        </div>
      )}

      {/* Payroll Ledger Table */}
      {loading ? (
        <TableSkeleton rows={5} cols={8} />
      ) : error ? (
        <div
          role="alert"
          className="card-surface border-rose-200 bg-rose-50/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            <p className="font-display text-sm font-bold text-status-danger">
              Unable to load payroll records
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">{error}</p>
          </div>
          <button type="button" onClick={loadData} className="btn-secondary btn-sm shrink-0">
            Retry
          </button>
        </div>
      ) : !records || records.content.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payroll records for this period"
          description={
            isAdminOrHr
              ? 'Run the monthly batch payroll or create an individual payslip to generate records.'
              : 'Your payslips will appear here once HR processes monthly payroll.'
          }
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="table-header-row">
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3 text-right">Basic</th>
                  <th className="px-4 py-3 text-right">Gross</th>
                  <th className="px-4 py-3 text-right">Deductions</th>
                  <th className="px-4 py-3 text-right">Net Pay</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {records.content.map((p) => (
                  <tr key={p.payrollId} className="table-body-row">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.employeeName} size="sm" />
                        <div>
                          <p className="text-xs font-semibold text-ink">{p.employeeName}</p>
                          <p className="text-[11px] text-ink-muted">
                            <span className="font-mono">{p.employeeCode}</span>
                            {p.departmentName ? ` · ${p.departmentName}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-ink whitespace-nowrap">
                      {MONTH_NAMES[p.payMonth - 1]} {p.payYear}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatCurrencyExact(p.basicSalary)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatCurrencyExact(p.grossSalary)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-status-danger tabular-nums whitespace-nowrap">
                      -{formatCurrencyExact(p.deductions)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-bold text-ink tabular-nums whitespace-nowrap">
                      {formatCurrencyExact(p.netSalary)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge value={p.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPayslip(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink shadow-xs hover:bg-surface-muted transition-colors"
                        >
                          <FileText className="h-3.5 w-3.5 text-indigo" />
                          Payslip
                        </button>
                        {isAdminOrHr && p.status !== 'PAID' && (
                          <button
                            type="button"
                            onClick={() => handleMarkPaid(p.payrollId)}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 hover:bg-emerald-100 transition-colors"
                          >
                            Mark Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Payroll Cards */}
          <div className="md:hidden divide-y divide-line">
            {records.content.map((p) => (
              <div key={p.payrollId} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={p.employeeName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{p.employeeName}</p>
                      <p className="text-xs text-ink-muted">
                        {MONTH_NAMES[p.payMonth - 1]} {p.payYear}
                      </p>
                    </div>
                  </div>
                  <Badge value={p.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-surface-muted px-3 py-2 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-ink-muted">Gross</p>
                    <p className="font-medium text-ink tabular-nums">
                      {formatCurrencyExact(p.grossSalary)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-ink-muted">Deduct</p>
                    <p className="font-medium text-status-danger tabular-nums">
                      -{formatCurrencyExact(p.deductions)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-ink-muted">Net Pay</p>
                    <p className="font-bold text-ink tabular-nums">
                      {formatCurrencyExact(p.netSalary)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPayslip(p)}
                    className="btn-secondary btn-sm"
                  >
                    <FileText className="h-3.5 w-3.5 text-indigo" />
                    Payslip
                  </button>
                  {isAdminOrHr && p.status !== 'PAID' && (
                    <button
                      type="button"
                      onClick={() => handleMarkPaid(p.payrollId)}
                      className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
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

      {/* Create Individual Payroll Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Generate Employee Payslip"
        subtitle="Select an employee and customize earnings or deductions for this pay period."
        size="md"
      >
        <form onSubmit={handleSubmit(onCreateSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="payroll-employee" className="field-label">
              Employee <span className="text-status-danger">*</span>
            </label>
            <select
              id="payroll-employee"
              className="input-field"
              aria-invalid={Boolean(errors.employeeId)}
              {...employeeIdField}
              onChange={(e) => {
                employeeIdField.onChange(e);
                const emp = employees.find((item) => item.employeeId === Number(e.target.value));
                if (emp?.salary != null) {
                  setValue('basicSalary', emp.salary);
                  setValue('allowances', Math.round(emp.salary * 0.15));
                  setValue('deductions', Math.round(emp.salary * 0.115));
                }
              }}
            >
              <option value={0}>Select employee...</option>
              {employees.map((e) => (
                <option key={e.employeeId} value={e.employeeId}>
                  {e.fullName} ({e.employeeCode})
                </option>
              ))}
            </select>
            {errors.employeeId && (
              <p className="mt-1 text-xs font-medium text-status-danger">{errors.employeeId.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="payroll-year" className="field-label">Pay Year</label>
              <input
                id="payroll-year"
                type="number"
                className="input-field tabular-nums"
                {...register('payYear')}
              />
            </div>
            <div>
              <label htmlFor="payroll-month" className="field-label">Pay Month</label>
              <select id="payroll-month" className="input-field" {...register('payMonth')}>
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="payroll-basic" className="field-label">Basic Salary</label>
              <input
                id="payroll-basic"
                type="number"
                step="0.01"
                className="input-field tabular-nums"
                {...register('basicSalary')}
              />
            </div>
            <div>
              <label htmlFor="payroll-allowances" className="field-label">Allowances</label>
              <input
                id="payroll-allowances"
                type="number"
                step="0.01"
                className="input-field tabular-nums"
                {...register('allowances')}
              />
            </div>
            <div>
              <label htmlFor="payroll-bonus" className="field-label">Bonus</label>
              <input
                id="payroll-bonus"
                type="number"
                step="0.01"
                className="input-field tabular-nums"
                {...register('bonus')}
              />
            </div>
            <div>
              <label htmlFor="payroll-deductions" className="field-label">Deductions</label>
              <input
                id="payroll-deductions"
                type="number"
                step="0.01"
                className="input-field tabular-nums"
                {...register('deductions')}
              />
            </div>
          </div>

          <div className="surface-well px-4 py-3 flex items-center justify-between text-xs">
            <div>
              <span className="text-ink-muted">Preview Gross: </span>
              <span className="font-semibold text-ink tabular-nums">
                {formatCurrencyExact(previewGross)}
              </span>
            </div>
            <div>
              <span className="text-ink-muted">Est. Net Pay: </span>
              <span className="font-display text-sm font-bold text-indigo tabular-nums">
                {formatCurrencyExact(previewNet)}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="payroll-notes" className="field-label">Notes</label>
            <input
              id="payroll-notes"
              type="text"
              className="input-field"
              placeholder="Optional payroll memo"
              {...register('notes')}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Generating...' : 'Generate Payslip'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Executive Payslip Statement Modal */}
      <Modal
        isOpen={Boolean(selectedPayslip)}
        onClose={() => setSelectedPayslip(null)}
        title="Compensation Statement"
        subtitle={
          selectedPayslip
            ? `${MONTH_NAMES[selectedPayslip.payMonth - 1]} ${selectedPayslip.payYear} · ${selectedPayslip.employeeCode}`
            : undefined
        }
        size="md"
      >
        {selectedPayslip && (
          <div className="space-y-5">
            <div className="flex items-center justify-between rounded-xl bg-surface-muted border border-line p-4">
              <BrandMark variant="light" subtitle="Earnings Statement" />
              <Badge value={selectedPayslip.status} />
            </div>

            <div className="flex items-center justify-between gap-3 px-1">
              <div>
                <p className="font-display text-sm font-bold text-ink">
                  {selectedPayslip.employeeName}
                </p>
                <p className="text-xs text-ink-muted">
                  {selectedPayslip.designation} · {selectedPayslip.departmentName}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wider text-ink-muted">Pay Period</p>
                <p className="text-xs font-semibold text-ink">
                  {MONTH_NAMES[selectedPayslip.payMonth - 1]} {selectedPayslip.payYear}
                </p>
              </div>
            </div>

            <div className="divide-y divide-line border border-line rounded-xl overflow-hidden text-sm">
              <div className="flex justify-between px-4 py-3">
                <span className="text-ink-secondary">Basic Salary</span>
                <span className="font-medium text-ink tabular-nums">
                  {formatCurrencyExact(selectedPayslip.basicSalary)}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3">
                <span className="text-ink-secondary">Allowances</span>
                <span className="font-medium text-ink tabular-nums">
                  {formatCurrencyExact(selectedPayslip.allowances)}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3">
                <span className="text-ink-secondary">Performance Bonus</span>
                <span className="font-medium text-ink tabular-nums">
                  {formatCurrencyExact(selectedPayslip.bonus)}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3 bg-surface-muted font-semibold">
                <span className="text-ink">Gross Earnings</span>
                <span className="text-ink tabular-nums">
                  {formatCurrencyExact(selectedPayslip.grossSalary)}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3 text-status-danger">
                <span>Internal Deductions</span>
                <span className="tabular-nums">
                  -{formatCurrencyExact(selectedPayslip.deductions)}
                </span>
              </div>
              <div className="flex justify-between items-center px-4 py-4 bg-midnight text-white font-bold">
                <span className="text-xs uppercase tracking-wider text-slate-300">Net Payable</span>
                <span className="font-display text-lg text-teal-bright tabular-nums">
                  {formatCurrencyExact(selectedPayslip.netSalary)}
                </span>
              </div>
            </div>

            {selectedPayslip.paidDate && (
              <p className="text-xs text-ink-muted">
                Marked paid on {formatDate(selectedPayslip.paidDate)}
              </p>
            )}

            <div className="flex justify-end gap-2.5 no-print">
              <button type="button" onClick={() => window.print()} className="btn-secondary">
                <Printer className="h-4 w-4" />
                Print Statement
              </button>
              <button type="button" onClick={() => setSelectedPayslip(null)} className="btn-primary">
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

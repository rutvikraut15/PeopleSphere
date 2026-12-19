import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, CreditCard, MapPin, Pencil, Trash2, Users } from 'lucide-react';
import { departmentService } from '../../services/hrmsService';
import type { Department } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DepartmentFormModal } from '../../components/departments/DepartmentFormModal';

export const DepartmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdminOrHr } = useAuth();
  const { showToast } = useToast();

  const [department, setDepartment] = useState<Department | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDepartment = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await departmentService.getById(Number(id));
      setDepartment(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load department details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDepartment();
  }, [loadDepartment]);

  const handleDelete = async () => {
    if (!department) return;
    setDeleting(true);
    try {
      await departmentService.delete(department.departmentId);
      showToast('Department deleted', 'success');
      navigate('/departments');
    } catch (err) {
      showToast('Delete blocked', 'error', extractApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="card-surface p-8 animate-pulse space-y-4">
        <div className="h-6 w-56 rounded bg-slate-200" />
        <div className="h-4 w-80 rounded bg-slate-100" />
        <div className="h-48 rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (error || !department) {
    return (
      <div className="card-surface p-10 text-center space-y-4">
        <p className="font-display text-base font-bold text-ink">
          {error || 'Department not found'}
        </p>
        <button type="button" onClick={() => navigate('/departments')} className="btn-secondary">
          Back to Departments
        </button>
      </div>
    );
  }

  const employees = department.employees || [];

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/departments')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Departments
      </button>

      {/* Architectural Department Header */}
      <div className="card-surface p-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-midnight text-white shadow-sm">
              <Building2 className="h-6 w-6 text-teal-bright" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold text-ink">
                  {department.departmentName}
                </h1>
                {department.departmentCode && (
                  <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo ring-1 ring-inset ring-indigo/20">
                    {department.departmentCode}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-ink-secondary max-w-2xl leading-relaxed">
                {department.description || 'No description provided for this department.'}
              </p>
              {department.location && (
                <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-surface-muted border border-line px-2.5 py-1 text-xs font-medium text-ink-secondary">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" />
                  {department.location}
                </p>
              )}
            </div>
          </div>

          {isAdminOrHr && (
            <div className="flex items-center gap-2.5 shrink-0">
              <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary">
                <Pencil className="h-4 w-4" />
                Edit
              </button>
              <button type="button" onClick={() => setDeleteOpen(true)} className="btn-danger">
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-line pt-5">
          <div className="surface-well p-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Assigned Employees
              </p>
              <p className="mt-0.5 font-display text-xl font-bold text-ink tabular-nums">
                {department.employeeCount}
              </p>
            </div>
          </div>
          {isAdminOrHr && (
            <div className="surface-well p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-soft text-teal-700">
                <CreditCard className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Average Base Salary
                </p>
                <p className="mt-0.5 font-display text-xl font-bold text-ink tabular-nums">
                  {department.averageSalary != null ? formatCurrency(department.averageSalary) : '—'}
                </p>
              </div>
            </div>
          )}
          <div className="surface-well p-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-midnight">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Established
              </p>
              <p className="mt-0.5 font-display text-base font-bold text-ink tabular-nums">
                {formatDate(department.createdAt)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Member Listing */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-line bg-surface-muted/50 px-5 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo" />
            <h2 className="font-display text-base font-bold text-ink">
              Department Members ({employees.length})
            </h2>
          </div>
        </div>

        {employees.length === 0 ? (
          <div className="p-12 text-center text-xs text-ink-muted">
            No employees are currently assigned to this department.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="table-header-row">
                    <th className="px-5 py-3">Employee</th>
                    <th className="px-4 py-3">Designation</th>
                    <th className="px-4 py-3">Joined</th>
                    {isAdminOrHr && <th className="px-4 py-3 text-right">Salary</th>}
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {employees.map((emp) => (
                    <tr
                      key={emp.employeeId}
                      onClick={() => isAdminOrHr && navigate(`/employees/${emp.employeeId}`)}
                      className={`table-body-row ${isAdminOrHr ? 'cursor-pointer' : ''}`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={emp.fullName} size="sm" />
                          <div>
                            <p className="font-semibold text-ink">{emp.fullName}</p>
                            <p className="text-xs text-ink-muted">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-ink">{emp.designation}</td>
                      <td className="px-4 py-3.5 text-xs text-ink-muted tabular-nums">
                        {formatDate(emp.joiningDate)}
                      </td>
                      {isAdminOrHr && (
                        <td className="px-4 py-3.5 text-right text-xs font-semibold text-ink tabular-nums">
                          {formatCurrency(emp.salary)}
                        </td>
                      )}
                      <td className="px-5 py-3.5">
                        <Badge value={emp.employmentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Member Cards */}
            <div className="md:hidden divide-y divide-line">
              {employees.map((emp) => (
                <div
                  key={emp.employeeId}
                  onClick={() => isAdminOrHr && navigate(`/employees/${emp.employeeId}`)}
                  className={`p-4 space-y-2.5 ${isAdminOrHr ? 'cursor-pointer hover:bg-indigo-50/30 transition-colors' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={emp.fullName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{emp.fullName}</p>
                        <p className="text-xs text-ink-muted truncate">{emp.designation}</p>
                      </div>
                    </div>
                    <Badge value={emp.employmentStatus} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-ink-muted bg-surface-muted rounded-lg px-3 py-2">
                    <span className="truncate">{emp.email}</span>
                    {isAdminOrHr && (
                      <span className="font-semibold text-ink tabular-nums shrink-0 ml-2">
                        {formatCurrency(emp.salary)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {isAdminOrHr && (
        <DepartmentFormModal
          isOpen={editOpen}
          onClose={() => setEditOpen(false)}
          onSuccess={loadDepartment}
          department={department}
        />
      )}

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Department"
        description={
          employees.length > 0
            ? `This department still has ${employees.length} assigned employee(s). Reassign them before deleting.`
            : `Are you sure you want to delete ${department.departmentName}?`
        }
        confirmLabel="Delete Department"
        isLoading={deleting}
      />
    </div>
  );
};

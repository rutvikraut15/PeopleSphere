import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Building2,
  CalendarRange,
  Download,
  Eye,
  Mail,
  Pencil,
  Phone,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { departmentService, employeeService } from '../../services/hrmsService';
import type { Department, Employee, EmploymentStatus, PageResponse } from '../../types';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmployeeFormModal } from '../../components/employees/EmployeeFormModal';

export const EmployeesPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [designation, setDesignation] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [joiningDateFrom, setJoiningDateFrom] = useState<string>('');
  const [joiningDateTo, setJoiningDateTo] = useState<string>('');
  const [showDateFilters, setShowDateFilters] = useState(false);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sortBy, setSortBy] = useState('employeeId');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const [data, setData] = useState<PageResponse<Employee> | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEditingEmployee(null);
      setFormOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
    const urlQuery = searchParams.get('query');
    if (urlQuery !== null && urlQuery !== query) {
      setQuery(urlQuery);
      setPage(0);
    }
  }, [searchParams]);

  const loadMetadata = useCallback(async () => {
    try {
      const [depts, desigs] = await Promise.all([
        departmentService.getAll(),
        employeeService.getDesignations(),
      ]);
      setDepartments(depts);
      setDesignations(desigs);
    } catch {
      // Handled gracefully
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await employeeService.search({
        query: query.trim() || undefined,
        departmentId: departmentId ? Number(departmentId) : undefined,
        designation: designation || undefined,
        status: (status as EmploymentStatus) || undefined,
        joiningDateFrom: joiningDateFrom || undefined,
        joiningDateTo: joiningDateTo || undefined,
        page,
        size,
        sortBy,
        sortDir,
      });
      setData(res);
    } catch (err) {
      const msg = extractApiErrorMessage(err);
      setError(msg);
      showToast('Failed to load employees', 'error', msg);
    } finally {
      setLoading(false);
    }
  }, [query, departmentId, designation, status, joiningDateFrom, joiningDateTo, page, size, sortBy, sortDir, showToast]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEmployees();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadEmployees]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
    setPage(0);
  };

  const resetFilters = () => {
    setQuery('');
    setDepartmentId('');
    setDesignation('');
    setStatus('');
    setJoiningDateFrom('');
    setJoiningDateTo('');
    setPage(0);
  };

  const activeFilterCount = [
    query.trim(),
    departmentId,
    designation,
    status,
    joiningDateFrom,
    joiningDateTo,
  ].filter(Boolean).length;

  const handleDelete = async () => {
    if (!deletingEmployee) return;
    setDeleting(true);
    try {
      await employeeService.delete(deletingEmployee.employeeId);
      showToast(
        'Employee removed',
        'success',
        `${deletingEmployee.fullName} was deleted from the directory.`
      );
      setDeletingEmployee(null);
      loadEmployees();
      loadMetadata();
    } catch (err) {
      showToast('Delete failed', 'error', extractApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await employeeService.exportCsv();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `peoplesphere-employees-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('Export ready', 'success', 'Employee CSV report downloaded.');
    } catch (err) {
      showToast('Export failed', 'error', extractApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workforce Directory"
        title="Employee Directory"
        description="Search, filter, and manage employee identities, department assignments, compensation, and lifecycle status."
        badge={
          data ? (
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo ring-1 ring-inset ring-indigo/20 tabular-nums">
              {data.totalElements} member{data.totalElements === 1 ? '' : 's'}
            </span>
          ) : undefined
        }
        actions={
          <>
            <button type="button" onClick={handleExportCsv} className="btn-secondary">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingEmployee(null);
                setFormOpen(true);
              }}
              className="btn-primary"
            >
              <UserPlus className="h-4 w-4" />
              Add Employee
            </button>
          </>
        }
      />

      {/* Enterprise Filter Toolbar */}
      <div className="card-surface p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search name, email, code, role..."
              className="input-field pl-9"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(0);
              }}
              className="input-field"
              aria-label="Filter by department"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.departmentId} value={dept.departmentId}>
                  {dept.departmentName}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={designation}
              onChange={(e) => {
                setDesignation(e.target.value);
                setPage(0);
              }}
              className="input-field"
              aria-label="Filter by designation"
            >
              <option value="">All Designations</option>
              {designations.map((desig) => (
                <option key={desig} value={desig}>
                  {desig}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
              className="input-field"
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PROBATION">Probation</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDateFilters((v) => !v)}
              className={`btn-secondary flex-1 px-3 text-xs ${
                showDateFilters || joiningDateFrom || joiningDateTo
                  ? 'border-indigo/40 bg-indigo-50/60 text-indigo'
                  : ''
              }`}
              title="Toggle joining date range filter"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Dates
            </button>
            <button
              type="button"
              onClick={resetFilters}
              disabled={activeFilterCount === 0}
              className="btn-secondary px-3 text-xs"
              title="Reset Filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-indigo px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {(showDateFilters || joiningDateFrom || joiningDateTo) && (
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3 text-xs text-ink-muted animate-slide-down">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink-secondary">
              <CalendarRange className="h-3.5 w-3.5 text-indigo" />
              Joining Date Range:
            </span>
            <input
              type="date"
              value={joiningDateFrom}
              onChange={(e) => {
                setJoiningDateFrom(e.target.value);
                setPage(0);
              }}
              className="input-compact"
              aria-label="Joining date from"
            />
            <span>to</span>
            <input
              type="date"
              value={joiningDateTo}
              onChange={(e) => {
                setJoiningDateTo(e.target.value);
                setPage(0);
              }}
              className="input-compact"
              aria-label="Joining date to"
            />
          </div>
        )}
      </div>

      {/* Directory Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : error ? (
        <div
          role="alert"
          className="card-surface border-rose-200 bg-rose-50/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            <p className="font-display text-sm font-bold text-status-danger">
              Unable to load employees
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">{error}</p>
          </div>
          <button type="button" onClick={loadEmployees} className="btn-secondary btn-sm shrink-0">
            Retry
          </button>
        </div>
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching employees found"
          description="Try adjusting your search query or filters, or register a new employee to grow your directory."
          action={
            <div className="flex items-center gap-2.5">
              {activeFilterCount > 0 && (
                <button type="button" onClick={resetFilters} className="btn-secondary">
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingEmployee(null);
                  setFormOpen(true);
                }}
                className="btn-primary"
              >
                <UserPlus className="h-4 w-4" />
                Add Employee
              </button>
            </div>
          }
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="table-header-row">
                  <th className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('firstName')}
                      className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
                    >
                      Employee
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('designation')}
                      className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
                    >
                      Role &amp; Unit
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('joiningDate')}
                      className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
                    >
                      Joined
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('salary')}
                      className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
                    >
                      Base Salary
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70 text-sm">
                {data.content.map((emp) => (
                  <tr key={emp.employeeId} className="table-body-row group">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={emp.fullName} />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate(`/employees/${emp.employeeId}`)}
                            className="font-semibold text-ink hover:text-indigo transition-colors text-left truncate block"
                          >
                            {emp.fullName}
                          </button>
                          <span className="inline-block mt-0.5 font-mono text-[11px] text-ink-muted">
                            {emp.employeeCode}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="space-y-0.5 text-xs">
                        <p className="inline-flex items-center gap-1.5 font-medium text-ink">
                          <Mail className="h-3 w-3 text-ink-subtle shrink-0" />
                          <span className="truncate max-w-[200px]">{emp.email}</span>
                        </p>
                        {emp.phone && (
                          <p className="flex items-center gap-1.5 text-ink-muted">
                            <Phone className="h-3 w-3 text-ink-subtle shrink-0" />
                            <span>{emp.phone}</span>
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-ink">{emp.designation}</p>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-secondary ring-1 ring-line">
                        <Building2 className="h-3 w-3 text-indigo" />
                        {emp.departmentName}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatDate(emp.joiningDate)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold text-ink tabular-nums whitespace-nowrap">
                      {formatCurrency(emp.salary)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge value={emp.employmentStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/employees/${emp.employeeId}`)}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-indigo-50 hover:text-indigo transition-colors"
                          title="View profile"
                          aria-label={`View ${emp.fullName}`}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEmployee(emp);
                            setFormOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
                          title="Edit employee"
                          aria-label={`Edit ${emp.fullName}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEmployee(emp)}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-status-danger transition-colors"
                          title="Delete employee"
                          aria-label={`Delete ${emp.fullName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="md:hidden divide-y divide-line">
            {data.content.map((emp) => (
              <div key={emp.employeeId} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={emp.fullName} />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/employees/${emp.employeeId}`)}
                        className="text-sm font-semibold text-ink hover:text-indigo truncate block text-left"
                      >
                        {emp.fullName}
                      </button>
                      <p className="text-xs text-ink-muted truncate">
                        {emp.designation} · {emp.departmentName}
                      </p>
                    </div>
                  </div>
                  <Badge value={emp.employmentStatus} />
                </div>
                <div className="flex items-center justify-between text-xs text-ink-muted bg-surface-muted rounded-lg px-3 py-2">
                  <span className="truncate">{emp.email}</span>
                  <span className="font-semibold text-ink tabular-nums shrink-0 ml-2">
                    {formatCurrency(emp.salary)}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/employees/${emp.employeeId}`)}
                    className="btn-secondary btn-sm"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEmployee(emp);
                      setFormOpen(true);
                    }}
                    className="btn-secondary btn-sm"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingEmployee(emp)}
                    className="btn-danger btn-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={data.page}
            size={data.size}
            totalElements={data.totalElements}
            totalPages={data.totalPages}
            onPageChange={setPage}
            onSizeChange={(nextSize) => {
              setSize(nextSize);
              setPage(0);
            }}
          />
        </div>
      )}

      <EmployeeFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={() => {
          loadEmployees();
          loadMetadata();
        }}
        departments={departments}
        employee={editingEmployee}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingEmployee)}
        onClose={() => setDeletingEmployee(null)}
        onConfirm={handleDelete}
        title="Delete Employee Record"
        description={`Are you sure you want to permanently remove ${deletingEmployee?.fullName}? Associated attendance, leave, and payroll entries for this employee will also be deleted.`}
        confirmLabel="Delete Employee"
        isLoading={deleting}
      />
    </div>
  );
};

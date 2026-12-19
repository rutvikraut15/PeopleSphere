import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { departmentService } from '../../services/hrmsService';
import type { Department } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage, formatCurrency } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { StatCardSkeleton } from '../../components/common/Skeleton';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DepartmentFormModal } from '../../components/departments/DepartmentFormModal';

export const DepartmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdminOrHr } = useAuth();
  const { showToast } = useToast();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deletingDept, setDeletingDept] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (searchParams.get('action') === 'new' && isAdminOrHr) {
      setEditingDept(null);
      setFormOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, isAdminOrHr, setSearchParams]);

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await departmentService.getAll();
      setDepartments(data);
    } catch (err) {
      const msg = extractApiErrorMessage(err);
      setError(msg);
      showToast('Failed to load departments', 'error', msg);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const locations = useMemo(
    () =>
      Array.from(new Set(departments.map((d) => d.location).filter(Boolean) as string[])).sort(),
    [departments]
  );

  const filteredDepartments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return departments.filter((dept) => {
      const matchesQuery =
        !q ||
        dept.departmentName.toLowerCase().includes(q) ||
        (dept.departmentCode && dept.departmentCode.toLowerCase().includes(q)) ||
        (dept.description && dept.description.toLowerCase().includes(q));
      const matchesLoc = !locationFilter || dept.location === locationFilter;
      return matchesQuery && matchesLoc;
    });
  }, [departments, search, locationFilter]);

  const handleDelete = async () => {
    if (!deletingDept) return;
    setDeleting(true);
    try {
      await departmentService.delete(deletingDept.departmentId);
      showToast('Department deleted', 'success', `${deletingDept.departmentName} removed.`);
      setDeletingDept(null);
      loadDepartments();
    } catch (err) {
      showToast('Cannot delete department', 'error', extractApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization Structure"
        title="Departments"
        description="Manage organizational units, office hubs, headcount distribution, and departmental compensation metrics."
        badge={
          <span className="inline-flex items-center rounded-full bg-teal-soft px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal/20 tabular-nums">
            {departments.length} unit{departments.length === 1 ? '' : 's'}
          </span>
        }
        actions={
          isAdminOrHr ? (
            <button
              type="button"
              onClick={() => {
                setEditingDept(null);
                setFormOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Create Department
            </button>
          ) : undefined
        }
      />

      {/* Search & Location Filter */}
      <div className="card-surface p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search departments by name, code, or description..."
            className="input-field pl-9"
          />
        </div>
        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="input-field sm:w-56"
          aria-label="Filter by location"
        >
          <option value="">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Department Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="card-surface border-rose-200 bg-rose-50/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            <p className="font-display text-sm font-bold text-status-danger">
              Unable to load departments
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">{error}</p>
          </div>
          <button type="button" onClick={loadDepartments} className="btn-secondary btn-sm shrink-0">
            Retry
          </button>
        </div>
      ) : filteredDepartments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments found"
          description="Create your first department or clear search filters to see organizational units."
          action={
            isAdminOrHr ? (
              <button
                type="button"
                onClick={() => {
                  setEditingDept(null);
                  setFormOpen(true);
                }}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" />
                Create Department
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredDepartments.map((dept) => (
            <div
              key={dept.departmentId}
              className="card-interactive p-5 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-midnight text-white font-display text-xs font-bold tracking-wider shadow-xs">
                      {dept.departmentCode || dept.departmentName.slice(0, 3).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/departments/${dept.departmentId}`)}
                        className="font-display text-base font-bold text-ink hover:text-indigo transition-colors text-left truncate block"
                      >
                        {dept.departmentName}
                      </button>
                      <span className="font-mono text-[11px] text-ink-muted">
                        UNIT #{dept.departmentId}
                      </span>
                    </div>
                  </div>
                  {isAdminOrHr && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDept(dept);
                          setFormOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
                        title="Edit department"
                        aria-label={`Edit ${dept.departmentName}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingDept(dept)}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-status-danger transition-colors"
                        title="Delete department"
                        aria-label={`Delete ${dept.departmentName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="mt-3.5 text-xs text-ink-secondary leading-relaxed line-clamp-2 min-h-[36px]">
                  {dept.description || 'No department description provided.'}
                </p>

                {dept.location && (
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-ink-secondary ring-1 ring-line">
                    <MapPin className="h-3 w-3 text-teal-600" />
                    <span>{dept.location}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-3.5">
                <div className="flex items-center gap-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink tabular-nums">
                    <Users className="h-3.5 w-3.5 text-indigo" />
                    <span>
                      {dept.employeeCount} employee{dept.employeeCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  {isAdminOrHr && dept.averageSalary != null && (
                    <span className="text-xs text-ink-muted tabular-nums">
                      Avg {formatCurrency(dept.averageSalary)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/departments/${dept.departmentId}`)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo hover:underline"
                >
                  Details
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <DepartmentFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={loadDepartments}
        department={editingDept}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingDept)}
        onClose={() => setDeletingDept(null)}
        onConfirm={handleDelete}
        title="Delete Department"
        description={
          deletingDept && deletingDept.employeeCount > 0
            ? `${deletingDept.departmentName} currently has ${deletingDept.employeeCount} assigned employee(s). Reassign them first — attempting to delete a non-empty department will be blocked.`
            : `Are you sure you want to delete ${deletingDept?.departmentName}?`
        }
        confirmLabel="Delete Department"
        isLoading={deleting}
      />
    </div>
  );
};

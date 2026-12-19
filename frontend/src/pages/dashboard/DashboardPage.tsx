import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarClock,
  Check,
  ClipboardList,
  CreditCard,
  Plus,
  UserCheck,
  UserCircle,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { dashboardService, leaveService } from '../../services/hrmsService';
import type { DashboardSummary } from '../../types';
import {
  extractApiErrorMessage,
  formatCurrency,
  formatDate,
  formatEnumLabel,
  formatRelativeTime,
} from '../../utils/formatters';
import { StatCard } from '../../components/common/StatCard';
import { ChartCardSkeleton, StatCardSkeleton } from '../../components/common/Skeleton';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: '#059669',
  ON_LEAVE: '#D97706',
  PROBATION: '#3B5BDB',
  INACTIVE: '#E11D48',
};

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
}

const DarkChartTooltip: React.FC<{
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  formatName?: (name: string) => string;
}> = ({ active, payload, label, formatName }) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl bg-midnight/95 px-3.5 py-2.5 text-white shadow-popover ring-1 ring-white/10 backdrop-blur-sm">
      {label && <p className="mb-1.5 text-[11px] font-semibold text-slate-300">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-200">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || '#3B5BDB' }}
              />
              {formatName ? formatName(String(entry.name || '')) : entry.name}
            </span>
            <span className="font-mono font-semibold text-white tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const DashboardPage: React.FC = () => {
  const { user, isAdminOrHr } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<number | null>(null);

  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dashboardService.getSummary();
      setSummary(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickApproveLeave = async (leaveId: number) => {
    setApprovingId(leaveId);
    try {
      await leaveService.approve(leaveId, 'Approved from Executive Dashboard');
      showToast('Leave approved', 'success');
      loadDashboard();
    } catch (err) {
      showToast('Approval failed', 'error', extractApiErrorMessage(err));
    } finally {
      setApprovingId(null);
    }
  };

  const activeSharePct =
    summary && summary.totalEmployees > 0
      ? Math.round((summary.activeEmployees / summary.totalEmployees) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Executive Welcome Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-medium text-ink-secondary shadow-xs">
            <Calendar className="h-3 w-3 text-indigo" />
            <span>{todayFormatted}</span>
            <span className="text-ink-subtle">•</span>
            <span className="inline-flex items-center gap-1 text-teal-700 font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
              Live Oracle Data
            </span>
          </div>
          <h1 className="mt-2.5 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
            {getGreeting()}, {user?.fullName?.split(' ')[0] || user?.username}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isAdminOrHr
              ? 'Real-time workforce composition, hiring velocity, attendance signals, and approval queues.'
              : 'Your organizational snapshot, daily attendance trends, and quick self-service actions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isAdminOrHr ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/employees?action=new')}
                className="btn-primary"
              >
                <UserPlus className="h-4 w-4" />
                Add Employee
              </button>
              <button
                type="button"
                onClick={() => navigate('/departments?action=new')}
                className="btn-secondary"
              >
                <Plus className="h-4 w-4" />
                Add Department
              </button>
              <button
                type="button"
                onClick={() => navigate('/leaves')}
                className="btn-secondary"
              >
                <ClipboardList className="h-4 w-4" />
                Review Leaves
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('/attendance')}
                className="btn-primary"
              >
                <CalendarClock className="h-4 w-4" />
                Attendance Clock
              </button>
              <button
                type="button"
                onClick={() => navigate('/leaves')}
                className="btn-secondary"
              >
                <CalendarCheck className="h-4 w-4" />
                Request Leave
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="card-surface border-rose-200 bg-rose-50/70 p-4 flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-status-danger">{error}</p>
          <button type="button" onClick={loadDashboard} className="btn-secondary btn-sm">
            Retry
          </button>
        </div>
      )}

      {/* Bento KPI Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <StatCard
            featured
            title="Total Workforce"
            value={summary.totalEmployees}
            trend={`${summary.checkedInToday} checked in`}
            subtitle={
              isAdminOrHr && summary.totalMonthlyPayroll != null
                ? `Monthly base payroll: ${formatCurrency(summary.totalMonthlyPayroll)}`
                : 'Active organizational directory headcount'
            }
            icon={Users}
            onClick={isAdminOrHr ? () => navigate('/employees') : undefined}
          />
          <StatCard
            title="Active Workforce"
            value={summary.activeEmployees}
            trend={summary.totalEmployees > 0 ? `${activeSharePct}%` : undefined}
            subtitle={
              summary.totalEmployees > 0
                ? `${activeSharePct}% of total directory currently active`
                : 'No employee records yet'
            }
            icon={UserCheck}
            accent="success"
          />
          <StatCard
            title="Departments"
            value={summary.totalDepartments}
            subtitle="Active organizational units"
            icon={Building2}
            accent="teal"
            onClick={() => navigate('/departments')}
          />
          <StatCard
            title="New Joiners This Month"
            value={summary.newJoinersThisMonth}
            subtitle="Onboarded in current calendar month"
            icon={UserPlus}
            accent="cobalt"
          />
          <StatCard
            title="Employees on Leave"
            value={summary.employeesOnLeave}
            subtitle="Approved leave or on-leave status today"
            icon={CalendarCheck}
            accent="warning"
          />
          <StatCard
            title="Pending Leave Requests"
            value={summary.pendingLeaveRequests}
            subtitle="Awaiting HR / Admin review"
            icon={ClipboardList}
            accent="midnight"
            onClick={() => navigate('/leaves')}
          />
        </div>
      ) : null}

      {/* Primary Analytics Row */}
      {loading ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7">
            <ChartCardSkeleton />
          </div>
          <div className="xl:col-span-5">
            <ChartCardSkeleton />
          </div>
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Employee Growth Over Time */}
          <div className="xl:col-span-7 card-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  Workforce Growth &amp; Hiring Trends
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  6-month headcount trajectory compared against monthly hires
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo" />
                  Headcount
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-teal-600" />
                  Monthly Hires
                </span>
              </div>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={summary.monthlyHiringTrends}
                  margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="psHeadcountGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B5BDB" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#3B5BDB" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="psHiresGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.16} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<DarkChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="totalHeadcount"
                    name="Total Headcount"
                    stroke="#3B5BDB"
                    strokeWidth={2.25}
                    fill="url(#psHeadcountGrad)"
                    activeDot={{ r: 5, fill: '#3B5BDB', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="hires"
                    name="Monthly Hires"
                    stroke="#0D9488"
                    strokeWidth={2}
                    fill="url(#psHiresGrad)"
                    activeDot={{ r: 4, fill: '#0D9488', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Department-wise Distribution */}
          <div className="xl:col-span-5 card-surface p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  Department Distribution
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Employee allocation across organizational units
                </p>
              </div>
              <Link
                to="/departments"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo hover:bg-indigo-50 transition-colors"
              >
                Explore
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="h-72">
              {summary.departmentDistribution.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-ink-muted">
                  No department data available yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.departmentDistribution}
                    margin={{ top: 10, right: 8, left: -20, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" vertical={false} />
                    <XAxis
                      dataKey="departmentName"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      dy={6}
                      tickFormatter={(val: string) => (val.length > 11 ? `${val.slice(0, 11)}…` : val)}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#EEF2FF', opacity: 0.55 }}
                      content={<DarkChartTooltip />}
                    />
                    <Bar
                      dataKey="count"
                      name="Employees"
                      fill="#3B5BDB"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Secondary Analytics Row */}
      {summary && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Employment Status Mix */}
          <div className="xl:col-span-5 card-surface p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="font-display text-base font-bold text-ink">Employment Status Mix</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Current workforce breakdown by lifecycle status
              </p>
            </div>
            {summary.employmentStatusDistribution.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-xs text-ink-muted">
                No employee status data available.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 items-center gap-4">
                <div className="relative h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={summary.employmentStatusDistribution}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {summary.employmentStatusDistribution.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[entry.status] || '#3B5BDB'}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={
                          <DarkChartTooltip formatName={(name) => formatEnumLabel(name)} />
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-xl font-bold text-ink tabular-nums">
                      {summary.totalEmployees}
                    </span>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                      Total
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {summary.employmentStatusDistribution.map((entry) => {
                    const pct =
                      summary.totalEmployees > 0
                        ? Math.round((entry.count / summary.totalEmployees) * 100)
                        : 0;
                    return (
                      <div
                        key={entry.status}
                        className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2 border border-line/70"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: STATUS_COLORS[entry.status] || '#3B5BDB' }}
                          />
                          <span className="text-xs font-medium text-ink truncate">
                            {formatEnumLabel(entry.status)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs tabular-nums">
                          <span className="font-semibold text-ink">{entry.count}</span>
                          <span className="text-[11px] text-ink-muted">({pct}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 7-Day Attendance Overview */}
          <div className="xl:col-span-7 card-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  7-Day Attendance Overview
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Daily check-in punctuality across the workspace
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-teal-600" />
                    Present
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-status-warning" />
                    Late
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-indigo" />
                    Half Day
                  </span>
                </div>
                <Link
                  to="/attendance"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo hover:bg-indigo-50 transition-colors"
                >
                  Timecard
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.attendanceOverview}
                  margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#EEF2FF', opacity: 0.45 }}
                    content={<DarkChartTooltip />}
                  />
                  <Bar dataKey="present" name="Present" stackId="a" fill="#0D9488" maxBarSize={34} />
                  <Bar dataKey="late" name="Late" stackId="a" fill="#D97706" maxBarSize={34} />
                  <Bar
                    dataKey="halfDay"
                    name="Half Day"
                    stackId="a"
                    fill="#3B5BDB"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={34}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Operational Section: Admin/HR Queues OR Employee Self-Service Shortcuts */}
      {summary && isAdminOrHr && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Recently Added Employees */}
          <div className="xl:col-span-7 card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-surface-muted/50 px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  Recently Added Employees
                </h2>
                <p className="text-xs text-ink-muted">Latest additions to the organization</p>
              </div>
              <Link
                to="/employees"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo hover:bg-indigo-50 transition-colors"
              >
                Directory
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {summary.recentEmployees.length === 0 ? (
              <div className="p-10 text-center text-xs text-ink-muted">
                No employees recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-line/80">
                {summary.recentEmployees.map((emp) => (
                  <button
                    key={emp.employeeId}
                    type="button"
                    onClick={() => navigate(`/employees/${emp.employeeId}`)}
                    className="group flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-indigo-50/35 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={emp.fullName} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink group-hover:text-indigo transition-colors truncate">
                          {emp.fullName}
                        </p>
                        <p className="text-xs text-ink-muted truncate">
                          {emp.designation} · {emp.departmentName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="hidden sm:inline text-xs text-ink-muted tabular-nums">
                        Joined {formatDate(emp.joiningDate)}
                      </span>
                      <Badge value={emp.employmentStatus} />
                      <ArrowRight className="h-3.5 w-3.5 text-ink-subtle opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pending Leaves + Activity Feed */}
          <div className="xl:col-span-5 space-y-5">
            <div className="card-surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-surface-muted/50 px-5 py-4">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-ink">
                    Pending Leave Approvals
                  </h2>
                  {summary.recentPendingLeaves.length > 0 && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                      {summary.pendingLeaveRequests}
                    </span>
                  )}
                </div>
                <Link
                  to="/leaves"
                  className="text-xs font-semibold text-indigo hover:underline"
                >
                  Manage all
                </Link>
              </div>
              {summary.recentPendingLeaves.length === 0 ? (
                <div className="p-7 text-center text-xs text-ink-muted">
                  All caught up — no pending leave requests right now.
                </div>
              ) : (
                <div className="divide-y divide-line/80">
                  {summary.recentPendingLeaves.map((leave) => (
                    <div
                      key={leave.leaveId}
                      className="flex items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={leave.employeeName} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink truncate">
                            {leave.employeeName}
                          </p>
                          <p className="text-[11px] text-ink-muted truncate">
                            {formatEnumLabel(leave.leaveType)} · {leave.totalDays}d from{' '}
                            {formatDate(leave.startDate)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={approvingId === leave.leaveId}
                        onClick={() => handleQuickApproveLeave(leave.leaveId)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 hover:bg-emerald-100 transition-colors shrink-0 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-sm font-bold text-ink">Recent HR Activity</h2>
                <span className="text-[11px] font-medium text-ink-muted">Audit stream</span>
              </div>
              {summary.recentActivity.length === 0 ? (
                <p className="text-xs text-ink-muted">No recent activity logged.</p>
              ) : (
                <ul className="relative space-y-4 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-line">
                  {summary.recentActivity.slice(0, 5).map((act, idx) => (
                    <li key={idx} className="relative flex items-start gap-3 pl-1">
                      <span className="relative z-10 mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white ring-2 ring-indigo/25">
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-ink truncate">{act.title}</p>
                          <span className="text-[11px] text-ink-muted shrink-0">
                            {formatRelativeTime(act.timestamp)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-ink-muted leading-relaxed">
                          {act.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {summary && !isAdminOrHr && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Daily Timecard',
              desc: 'Check in, log shift notes, and review monthly hours',
              to: '/attendance',
              icon: CalendarClock,
              tone: 'bg-teal-soft text-teal-700',
            },
            {
              title: 'Leave Balances',
              desc: 'View annual allowances and submit time-off requests',
              to: '/leaves',
              icon: CalendarCheck,
              tone: 'bg-indigo-50 text-indigo',
            },
            {
              title: 'Payslip Statements',
              desc: 'Inspect itemized earnings, deductions, and net pay',
              to: '/payroll',
              icon: CreditCard,
              tone: 'bg-emerald-50 text-status-success',
            },
            {
              title: 'My Employee Profile',
              desc: 'Review department placement and personal records',
              to: '/profile',
              icon: UserCircle,
              tone: 'bg-slate-100 text-midnight',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.to}
                type="button"
                onClick={() => navigate(card.to)}
                className="card-interactive p-5 text-left group"
              >
                <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-3.5 font-display text-sm font-bold text-ink group-hover:text-indigo transition-colors flex items-center justify-between">
                  {card.title}
                  <ArrowRight className="h-3.5 w-3.5 text-ink-subtle group-hover:text-indigo group-hover:translate-x-0.5 transition-all" />
                </h3>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">{card.desc}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

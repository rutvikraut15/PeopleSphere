export type UserRole = 'ADMIN' | 'HR' | 'EMPLOYEE';

export type EmploymentStatus = 'ACTIVE' | 'ON_LEAVE' | 'PROBATION' | 'INACTIVE';
export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'HALF_DAY' | 'ABSENT' | 'ON_LEAVE';
export type LeaveType = 'ANNUAL' | 'SICK' | 'CASUAL' | 'MATERNITY' | 'PATERNITY' | 'UNPAID';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type PayrollStatus = 'DRAFT' | 'PROCESSED' | 'PAID';
export type NotificationType =
  | 'EMPLOYEE_CREATED'
  | 'LEAVE_REQUESTED'
  | 'LEAVE_APPROVED'
  | 'LEAVE_REJECTED'
  | 'PAYROLL_GENERATED'
  | 'SYSTEM';

export interface AuthUser {
  userId: number;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  employeeId?: number | null;
}

export interface LoginResponse extends AuthUser {
  message: string;
  token: string;
  expiresIn: number;
}

export interface UserAccount extends AuthUser {
  enabled: boolean;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface Employee {
  employeeId: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string;
  designation: string;
  joiningDate: string;
  salary?: number;
  employmentStatus: EmploymentStatus;
  employmentType: EmploymentType;
  workLocation?: string;
  departmentId: number;
  departmentName: string;
  departmentCode?: string;
  userId?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmployeePayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  designation: string;
  joiningDate: string;
  salary: number;
  departmentId: number;
  employmentStatus?: EmploymentStatus;
  employmentType?: EmploymentType;
  workLocation?: string;
}

export interface Department {
  departmentId: number;
  departmentName: string;
  departmentCode?: string;
  location?: string;
  description?: string;
  employeeCount: number;
  averageSalary?: number | null;
  createdAt?: string;
  employees?: Employee[];
}

export interface DepartmentPayload {
  departmentName: string;
  departmentCode?: string;
  location?: string;
  description?: string;
}

export interface AttendanceRecord {
  attendanceId: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName?: string;
  workDate: string;
  checkInTime: string;
  checkOutTime?: string | null;
  workHours?: number | null;
  status: AttendanceStatus;
  notes?: string | null;
}

export interface AttendanceSummary {
  year: number;
  month: number;
  totalDays: number;
  presentDays: number;
  lateDays: number;
  halfDays: number;
  absentDays: number;
  totalWorkHours: number;
  todayRecord?: AttendanceRecord | null;
}

export interface LeaveRecord {
  leaveId: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName?: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  reviewComment?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface LeaveBalanceItem {
  leaveType: LeaveType;
  annualAllowance: number;
  usedDays: number;
  remainingDays: number;
}

export interface LeaveBalanceResponse {
  employeeId: number;
  year: number;
  balances: LeaveBalanceItem[];
}

export interface PayrollRecord {
  payrollId: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  designation?: string;
  departmentName?: string;
  payYear: number;
  payMonth: number;
  basicSalary: number;
  allowances: number;
  bonus: number;
  deductions: number;
  grossSalary: number;
  netSalary: number;
  status: PayrollStatus;
  paidDate?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface NotificationItem {
  notificationId: number;
  type: NotificationType;
  title: string;
  message: string;
  link?: string | null;
  read: boolean;
  createdAt: string;
}

export interface DashboardSummary {
  totalEmployees: number;
  activeEmployees: number;
  totalDepartments: number;
  newJoinersThisMonth: number;
  employeesOnLeave: number;
  pendingLeaveRequests: number;
  checkedInToday: number;
  totalMonthlyPayroll?: number | null;
  departmentDistribution: { departmentId: number; departmentName: string; count: number }[];
  employmentStatusDistribution: { status: string; count: number }[];
  monthlyHiringTrends: { month: string; hires: number; totalHeadcount: number }[];
  attendanceOverview: { date: string; present: number; late: number; halfDay: number; absent: number }[];
  recentEmployees: Employee[];
  recentPendingLeaves: LeaveRecord[];
  recentActivity: { type: string; title: string; description: string; timestamp: string }[];
}

export interface ApiErrorPayload {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

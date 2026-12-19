import { apiClient } from './api';
import type {
  AttendanceRecord,
  AttendanceSummary,
  AuthUser,
  DashboardSummary,
  Department,
  DepartmentPayload,
  Employee,
  EmployeePayload,
  EmploymentStatus,
  LeaveBalanceResponse,
  LeaveRecord,
  LeaveStatus,
  LeaveType,
  LoginResponse,
  NotificationItem,
  PageResponse,
  PayrollRecord,
  PayrollStatus,
  UserAccount,
  UserRole,
} from '../types';

export const authService = {
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', { username, password });
    return data;
  },
  register: async (payload: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }): Promise<AuthUser> => {
    const { data } = await apiClient.post<AuthUser>('/auth/register', payload);
    return data;
  },
  me: async (): Promise<AuthUser> => {
    const { data } = await apiClient.get<AuthUser>('/auth/me');
    return data;
  },
};

export const dashboardService = {
  getSummary: async (): Promise<DashboardSummary> => {
    const { data } = await apiClient.get<DashboardSummary>('/dashboard/summary');
    return data;
  },
};

export interface EmployeeSearchParams {
  query?: string;
  departmentId?: number;
  designation?: string;
  status?: EmploymentStatus;
  joiningDateFrom?: string;
  joiningDateTo?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const employeeService = {
  search: async (params: EmployeeSearchParams): Promise<PageResponse<Employee>> => {
    const { data } = await apiClient.get<PageResponse<Employee>>('/employees/search', { params });
    return data;
  },
  getAll: async (): Promise<Employee[]> => {
    const { data } = await apiClient.get<Employee[]>('/employees');
    return data;
  },
  getById: async (id: number): Promise<Employee> => {
    const { data } = await apiClient.get<Employee>(`/employees/${id}`);
    return data;
  },
  getMyProfile: async (): Promise<Employee> => {
    const { data } = await apiClient.get<Employee>('/employees/me');
    return data;
  },
  create: async (payload: EmployeePayload): Promise<Employee> => {
    const { data } = await apiClient.post<Employee>('/employees', payload);
    return data;
  },
  update: async (id: number, payload: EmployeePayload): Promise<Employee> => {
    const { data } = await apiClient.put<Employee>(`/employees/${id}`, payload);
    return data;
  },
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/employees/${id}`);
  },
  getDesignations: async (): Promise<string[]> => {
    const { data } = await apiClient.get<string[]>('/employees/designations');
    return data;
  },
  exportCsv: async (): Promise<Blob> => {
    const { data } = await apiClient.get<Blob>('/employees/export', { responseType: 'blob' });
    return data;
  },
};

export const departmentService = {
  getAll: async (): Promise<Department[]> => {
    const { data } = await apiClient.get<Department[]>('/departments');
    return data;
  },
  getById: async (id: number): Promise<Department> => {
    const { data } = await apiClient.get<Department>(`/departments/${id}`);
    return data;
  },
  create: async (payload: DepartmentPayload): Promise<Department> => {
    const { data } = await apiClient.post<Department>('/departments', payload);
    return data;
  },
  update: async (id: number, payload: DepartmentPayload): Promise<Department> => {
    const { data } = await apiClient.put<Department>(`/departments/${id}`, payload);
    return data;
  },
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/departments/${id}`);
  },
};

export const attendanceService = {
  checkIn: async (payload?: { employeeId?: number; notes?: string }): Promise<AttendanceRecord> => {
    const { data } = await apiClient.post<AttendanceRecord>('/attendance/check-in', payload ?? {});
    return data;
  },
  checkOut: async (payload?: { employeeId?: number; notes?: string }): Promise<AttendanceRecord> => {
    const { data } = await apiClient.post<AttendanceRecord>('/attendance/check-out', payload ?? {});
    return data;
  },
  getRecords: async (params: {
    employeeId?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<AttendanceRecord>> => {
    const { data } = await apiClient.get<PageResponse<AttendanceRecord>>('/attendance', { params });
    return data;
  },
  getSummary: async (params?: { employeeId?: number; year?: number; month?: number }): Promise<AttendanceSummary> => {
    const { data } = await apiClient.get<AttendanceSummary>('/attendance/summary', { params });
    return data;
  },
};

export const leaveService = {
  getAll: async (params: {
    status?: LeaveStatus;
    employeeId?: number;
    page?: number;
    size?: number;
  }): Promise<PageResponse<LeaveRecord>> => {
    const { data } = await apiClient.get<PageResponse<LeaveRecord>>('/leaves', { params });
    return data;
  },
  getBalances: async (params?: { employeeId?: number; year?: number }): Promise<LeaveBalanceResponse> => {
    const { data } = await apiClient.get<LeaveBalanceResponse>('/leaves/balances', { params });
    return data;
  },
  apply: async (payload: {
    employeeId?: number;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }): Promise<LeaveRecord> => {
    const { data } = await apiClient.post<LeaveRecord>('/leaves', payload);
    return data;
  },
  approve: async (id: number, reviewComment?: string): Promise<LeaveRecord> => {
    const { data } = await apiClient.put<LeaveRecord>(`/leaves/${id}/approve`, { reviewComment });
    return data;
  },
  reject: async (id: number, reviewComment?: string): Promise<LeaveRecord> => {
    const { data } = await apiClient.put<LeaveRecord>(`/leaves/${id}/reject`, { reviewComment });
    return data;
  },
  cancel: async (id: number): Promise<LeaveRecord> => {
    const { data } = await apiClient.put<LeaveRecord>(`/leaves/${id}/cancel`);
    return data;
  },
};

export const payrollService = {
  getAll: async (params: {
    employeeId?: number;
    payYear?: number;
    payMonth?: number;
    page?: number;
    size?: number;
  }): Promise<PageResponse<PayrollRecord>> => {
    const { data } = await apiClient.get<PageResponse<PayrollRecord>>('/payroll', { params });
    return data;
  },
  create: async (payload: {
    employeeId: number;
    payYear: number;
    payMonth: number;
    basicSalary?: number;
    allowances?: number;
    bonus?: number;
    deductions?: number;
    notes?: string;
  }): Promise<PayrollRecord> => {
    const { data } = await apiClient.post<PayrollRecord>('/payroll', payload);
    return data;
  },
  generateBatch: async (payYear: number, payMonth: number): Promise<PayrollRecord[]> => {
    const { data } = await apiClient.post<PayrollRecord[]>('/payroll/generate-batch', { payYear, payMonth });
    return data;
  },
  updateStatus: async (id: number, status: PayrollStatus): Promise<PayrollRecord> => {
    const { data } = await apiClient.put<PayrollRecord>(`/payroll/${id}/status`, { status });
    return data;
  },
};

export const notificationService = {
  getAll: async (limit = 20): Promise<NotificationItem[]> => {
    const { data } = await apiClient.get<NotificationItem[]>('/notifications', { params: { limit } });
    return data;
  },
  getUnreadCount: async (): Promise<number> => {
    const { data } = await apiClient.get<{ unreadCount: number }>('/notifications/unread-count');
    return data.unreadCount;
  },
  markAsRead: async (id: number): Promise<NotificationItem> => {
    const { data } = await apiClient.put<NotificationItem>(`/notifications/${id}/read`);
    return data;
  },
  markAllAsRead: async (): Promise<void> => {
    await apiClient.put('/notifications/read-all');
  },
};

export const userAdminService = {
  getAll: async (): Promise<UserAccount[]> => {
    const { data } = await apiClient.get<UserAccount[]>('/users');
    return data;
  },
  updateRole: async (id: number, role: UserRole): Promise<UserAccount> => {
    const { data } = await apiClient.put<UserAccount>(`/users/${id}/role`, { role });
    return data;
  },
  updateStatus: async (id: number, enabled: boolean): Promise<UserAccount> => {
    const { data } = await apiClient.put<UserAccount>(`/users/${id}/status`, { enabled });
    return data;
  },
};

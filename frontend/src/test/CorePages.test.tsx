import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EmployeesPage } from '../pages/employees/EmployeesPage';
import { DepartmentsPage } from '../pages/departments/DepartmentsPage';
import { ToastProvider } from '../context/ToastContext';
import { departmentService, employeeService } from '../services/hrmsService';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      userId: 1,
      fullName: 'Elena Vance',
      username: 'admin',
      email: 'admin@nexus-hrms.io',
      role: 'ADMIN',
    },
    isAuthenticated: true,
    isLoading: false,
    isAdminOrHr: true,
    isAdmin: true,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('../services/hrmsService', () => ({
  employeeService: {
    search: vi.fn(),
    getDesignations: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    exportCsv: vi.fn(),
  },
  departmentService: {
    getAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('Employees & Departments Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(departmentService.getAll).mockResolvedValue([
      {
        departmentId: 1,
        departmentName: 'Platform Engineering',
        departmentCode: 'ENG',
        location: 'Bengaluru HQ',
        description: 'Cloud infrastructure and core services',
        employeeCount: 2,
        averageSalary: 140000,
      },
    ]);

    vi.mocked(employeeService.getDesignations).mockResolvedValue(['Staff Software Engineer']);

    vi.mocked(employeeService.search).mockResolvedValue({
      content: [
        {
          employeeId: 10,
          employeeCode: 'EMP-0010',
          firstName: 'Aarav',
          lastName: 'Sharma',
          fullName: 'Aarav Sharma',
          email: 'aarav.sharma@nexus-hrms.io',
          phone: '+91 98201 44102',
          designation: 'Staff Software Engineer',
          joiningDate: '2025-10-01',
          salary: 145000,
          employmentStatus: 'ACTIVE',
          employmentType: 'FULL_TIME',
          departmentId: 1,
          departmentName: 'Platform Engineering',
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
  });

  it('renders employee directory and triggers search & add modal validation', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ToastProvider>
          <EmployeesPage />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findAllByText('Aarav Sharma')).not.toHaveLength(0);
    expect(screen.getByText('EMP-0010')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search name, email, code, role/i);
    await user.type(searchInput, 'Aarav');

    await waitFor(() => {
      expect(employeeService.search).toHaveBeenLastCalledWith(
        expect.objectContaining({ query: 'Aarav', page: 0 })
      );
    });

    await user.click(screen.getByRole('button', { name: /add employee/i }));
    expect(await screen.findByText(/register new employee/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /register employee/i }));
    expect(await screen.findByText(/first name is required/i)).toBeInTheDocument();
  });

  it('renders department directory and supports creating a department', async () => {
    const user = userEvent.setup();
    vi.mocked(departmentService.create).mockResolvedValueOnce({
      departmentId: 2,
      departmentName: 'People Operations',
      departmentCode: 'POPS',
      location: 'Mumbai',
      description: 'HR & Talent',
      employeeCount: 0,
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <DepartmentsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Platform Engineering')).toBeInTheDocument();
    expect(screen.getByText('2 employees')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create department/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByPlaceholderText('Platform Engineering'), 'People Operations');
    await user.click(within(dialog).getByRole('button', { name: /^create department$/i }));

    await waitFor(() => {
      expect(departmentService.create).toHaveBeenCalledWith(
        expect.objectContaining({ departmentName: 'People Operations' })
      );
    });
  });
});

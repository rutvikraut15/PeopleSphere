import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../common/Modal';
import type { Department, Employee, EmployeePayload } from '../../types';
import { employeeService } from '../../services/hrmsService';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage } from '../../utils/formatters';

const employeeSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(50, 'Max 50 characters'),
  lastName: z.string().trim().min(1, 'Last name is required').max(50, 'Max 50 characters'),
  email: z.string().trim().email('Enter a valid email address').max(100, 'Max 100 characters'),
  phone: z
    .string()
    .trim()
    .regex(/^$|^[+0-9\-()\s]{7,20}$/, 'Enter a valid phone number')
    .optional()
    .or(z.literal('')),
  designation: z.string().trim().min(1, 'Designation is required').max(100, 'Max 100 characters'),
  departmentId: z.coerce.number().min(1, 'Please select a department'),
  joiningDate: z.string().min(1, 'Joining date is required'),
  salary: z.coerce
    .number({ invalid_type_error: 'Enter a valid salary amount' })
    .positive('Salary must be greater than zero'),
  employmentStatus: z.enum(['ACTIVE', 'ON_LEAVE', 'PROBATION', 'INACTIVE']),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']),
  workLocation: z.string().trim().max(100, 'Max 100 characters').optional().or(z.literal('')),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

interface EmployeeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  departments: Department[];
  employee?: Employee | null;
}

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  departments,
  employee,
}) => {
  const { showToast } = useToast();
  const isEditing = Boolean(employee);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      designation: '',
      departmentId: departments[0]?.departmentId ?? 0,
      joiningDate: new Date().toISOString().split('T')[0],
      salary: 75000,
      employmentStatus: 'ACTIVE',
      employmentType: 'FULL_TIME',
      workLocation: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (employee) {
      reset({
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone || '',
        designation: employee.designation || '',
        departmentId: employee.departmentId,
        joiningDate: employee.joiningDate || new Date().toISOString().split('T')[0],
        salary: employee.salary ?? 0,
        employmentStatus: employee.employmentStatus || 'ACTIVE',
        employmentType: employee.employmentType || 'FULL_TIME',
        workLocation: employee.workLocation || '',
      });
    } else {
      reset({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        designation: '',
        departmentId: departments[0]?.departmentId ?? 0,
        joiningDate: new Date().toISOString().split('T')[0],
        salary: 75000,
        employmentStatus: 'ACTIVE',
        employmentType: 'FULL_TIME',
        workLocation: '',
      });
    }
  }, [isOpen, employee, departments, reset]);

  const onSubmit = async (values: EmployeeFormValues) => {
    const payload: EmployeePayload = {
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      phone: values.phone || undefined,
      designation: values.designation,
      departmentId: values.departmentId,
      joiningDate: values.joiningDate,
      salary: values.salary,
      employmentStatus: values.employmentStatus,
      employmentType: values.employmentType,
      workLocation: values.workLocation || undefined,
    };

    try {
      if (employee) {
        await employeeService.update(employee.employeeId, payload);
        showToast(
          'Employee updated',
          'success',
          `${values.firstName} ${values.lastName} has been updated.`
        );
      } else {
        await employeeService.create(payload);
        showToast(
          'Employee added',
          'success',
          `${values.firstName} ${values.lastName} added to directory.`
        );
      }
      onSuccess();
      onClose();
    } catch (err) {
      showToast('Save failed', 'error', extractApiErrorMessage(err));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Employee Record' : 'Register New Employee'}
      subtitle={
        isEditing
          ? `Updating directory profile for ${employee?.employeeCode || employee?.fullName}`
          : 'Complete identity, organizational assignment, and compensation details.'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Personal Information */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="section-eyebrow text-indigo">1. Personal &amp; Contact Information</h4>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="emp-firstName" className="field-label">
                First Name <span className="text-status-danger">*</span>
              </label>
              <input
                id="emp-firstName"
                type="text"
                className="input-field"
                placeholder="Aarav"
                aria-invalid={Boolean(errors.firstName)}
                {...register('firstName')}
              />
              {errors.firstName && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.firstName.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="emp-lastName" className="field-label">
                Last Name <span className="text-status-danger">*</span>
              </label>
              <input
                id="emp-lastName"
                type="text"
                className="input-field"
                placeholder="Sharma"
                aria-invalid={Boolean(errors.lastName)}
                {...register('lastName')}
              />
              {errors.lastName && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.lastName.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="emp-email" className="field-label">
                Work Email <span className="text-status-danger">*</span>
              </label>
              <input
                id="emp-email"
                type="email"
                className="input-field"
                placeholder="aarav.sharma@company.com"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.email.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="emp-phone" className="field-label">Phone Number</label>
              <input
                id="emp-phone"
                type="tel"
                className="input-field"
                placeholder="+1 (555) 234-5678"
                aria-invalid={Boolean(errors.phone)}
                {...register('phone')}
              />
              {errors.phone && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.phone.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Professional Information */}
        <div className="border-t border-line pt-5">
          <h4 className="section-eyebrow text-indigo mb-3">
            2. Role, Department &amp; Compensation
          </h4>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="emp-designation" className="field-label">
                Designation <span className="text-status-danger">*</span>
              </label>
              <input
                id="emp-designation"
                type="text"
                className="input-field"
                placeholder="Senior Software Engineer"
                aria-invalid={Boolean(errors.designation)}
                {...register('designation')}
              />
              {errors.designation && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.designation.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="emp-departmentId" className="field-label">
                Department <span className="text-status-danger">*</span>
              </label>
              <select
                id="emp-departmentId"
                className="input-field"
                aria-invalid={Boolean(errors.departmentId)}
                {...register('departmentId')}
              >
                <option value={0}>Select department...</option>
                {departments.map((d) => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.departmentName}
                  </option>
                ))}
              </select>
              {errors.departmentId && (
                <p className="mt-1 text-xs font-medium text-status-danger">
                  {errors.departmentId.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="emp-joiningDate" className="field-label">
                Joining Date <span className="text-status-danger">*</span>
              </label>
              <input
                id="emp-joiningDate"
                type="date"
                className="input-field"
                aria-invalid={Boolean(errors.joiningDate)}
                {...register('joiningDate')}
              />
              {errors.joiningDate && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.joiningDate.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="emp-salary" className="field-label">
                Monthly Base Salary (USD) <span className="text-status-danger">*</span>
              </label>
              <input
                id="emp-salary"
                type="number"
                step="0.01"
                className="input-field tabular-nums"
                aria-invalid={Boolean(errors.salary)}
                {...register('salary')}
              />
              {errors.salary && (
                <p className="mt-1 text-xs font-medium text-status-danger">{errors.salary.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="emp-status" className="field-label">Employment Status</label>
              <select id="emp-status" className="input-field" {...register('employmentStatus')}>
                <option value="ACTIVE">Active</option>
                <option value="PROBATION">Probation</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div>
              <label htmlFor="emp-type" className="field-label">Employment Type</label>
              <select id="emp-type" className="input-field" {...register('employmentType')}>
                <option value="FULL_TIME">Full Time</option>
                <option value="PART_TIME">Part Time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERN">Intern</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="emp-workLocation" className="field-label">Work Location</label>
              <input
                id="emp-workLocation"
                type="text"
                className="input-field"
                placeholder="Bengaluru HQ / Remote"
                {...register('workLocation')}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
          <button type="button" onClick={onClose} disabled={isSubmitting} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Register Employee'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

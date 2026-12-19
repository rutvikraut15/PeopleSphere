import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../common/Modal';
import type { Department, DepartmentPayload } from '../../types';
import { departmentService } from '../../services/hrmsService';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage } from '../../utils/formatters';

const departmentSchema = z.object({
  departmentName: z
    .string()
    .trim()
    .min(2, 'Department name is required')
    .max(100, 'Max 100 characters'),
  departmentCode: z
    .string()
    .trim()
    .max(20, 'Max 20 characters')
    .optional()
    .or(z.literal('')),
  location: z
    .string()
    .trim()
    .max(100, 'Max 100 characters')
    .optional()
    .or(z.literal('')),
  description: z
    .string()
    .trim()
    .max(255, 'Max 255 characters')
    .optional()
    .or(z.literal('')),
});

type DepartmentFormValues = z.infer<typeof departmentSchema>;

interface DepartmentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  department?: Department | null;
}

export const DepartmentFormModal: React.FC<DepartmentFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  department,
}) => {
  const { showToast } = useToast();
  const isEditing = Boolean(department);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
  });

  useEffect(() => {
    if (!isOpen) return;
    if (department) {
      reset({
        departmentName: department.departmentName,
        departmentCode: department.departmentCode || '',
        location: department.location || '',
        description: department.description || '',
      });
    } else {
      reset({
        departmentName: '',
        departmentCode: '',
        location: '',
        description: '',
      });
    }
  }, [isOpen, department, reset]);

  const onSubmit = async (values: DepartmentFormValues) => {
    const payload: DepartmentPayload = {
      departmentName: values.departmentName,
      departmentCode: values.departmentCode || undefined,
      location: values.location || undefined,
      description: values.description || undefined,
    };

    try {
      if (department) {
        await departmentService.update(department.departmentId, payload);
        showToast('Department updated', 'success', `${values.departmentName} saved.`);
      } else {
        await departmentService.create(payload);
        showToast('Department created', 'success', `${values.departmentName} added.`);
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
      title={isEditing ? 'Edit Department' : 'Create New Department'}
      subtitle="Define organizational unit identity, hub location, and team charter."
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="dept-name" className="field-label">
              Department Name <span className="text-status-danger">*</span>
            </label>
            <input
              id="dept-name"
              type="text"
              className="input-field"
              placeholder="Platform Engineering"
              aria-invalid={Boolean(errors.departmentName)}
              {...register('departmentName')}
            />
            {errors.departmentName && (
              <p className="mt-1 text-xs font-medium text-status-danger">
                {errors.departmentName.message}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="dept-code" className="field-label">Unit Code</label>
            <input
              id="dept-code"
              type="text"
              className="input-field uppercase font-mono"
              placeholder="ENG"
              aria-invalid={Boolean(errors.departmentCode)}
              {...register('departmentCode')}
            />
            {errors.departmentCode && (
              <p className="mt-1 text-xs font-medium text-status-danger">
                {errors.departmentCode.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="dept-location" className="field-label">Primary Location</label>
          <input
            id="dept-location"
            type="text"
            className="input-field"
            placeholder="Bengaluru HQ"
            aria-invalid={Boolean(errors.location)}
            {...register('location')}
          />
          {errors.location && (
            <p className="mt-1 text-xs font-medium text-status-danger">{errors.location.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="dept-description" className="field-label">Description</label>
          <textarea
            id="dept-description"
            rows={3}
            className="textarea-field resize-none"
            placeholder="Describe core responsibilities and team charter..."
            aria-invalid={Boolean(errors.description)}
            {...register('description')}
          />
          {errors.description && (
            <p className="mt-1 text-xs font-medium text-status-danger">{errors.description.message}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
          <button type="button" onClick={onClose} disabled={isSubmitting} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Department'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage } from '../../utils/formatters';
import { BrandMark } from '../../components/common/BrandMark';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required').max(100, 'Max 100 characters'),
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(50, 'Max 50 characters'),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must contain at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerUser({
        fullName: values.fullName,
        username: values.username,
        email: values.email,
        password: values.password,
      });
      showToast('Account created', 'success', 'You can now sign in with your new credentials.');
      navigate('/login');
    } catch (err) {
      setServerError(extractApiErrorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-canvas">
      {/* Left Enterprise Onboarding Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-midnight p-10 xl:p-12 text-white relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-indigo/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-teal/15 blur-3xl" />

        <div className="relative z-10">
          <BrandMark variant="dark" subtitle="Employee Onboarding" />
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold tracking-wide text-teal-bright">
            <ShieldCheck className="h-3.5 w-3.5" />
            Self-Service Account Provisioning
          </div>

          <h1 className="font-display text-3xl xl:text-[34px] font-bold leading-[1.15] tracking-tight text-white">
            Activate your PeopleSphere employee workspace.
          </h1>

          <p className="text-sm text-slate-300/90 leading-relaxed">
            New accounts are provisioned with standard employee access and automatically linked to your HR directory profile when your work email matches.
          </p>

          <ul className="space-y-3 pt-2">
            {[
              'Clock in & out with real-time attendance summaries',
              'View annual leave balances and submit time-off requests',
              'Access itemized monthly payslips and profile details',
            ].map((point) => (
              <li key={point} className="flex items-center gap-2.5 text-xs text-slate-200">
                <CheckCircle2 className="h-4 w-4 text-teal-bright shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 border-t border-white/10 pt-5 text-[11px] text-slate-400">
          Protected by BCrypt &amp; stateless JWT authentication
        </div>
      </div>

      {/* Right Registration Card */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[460px]">
          <div className="lg:hidden flex justify-center mb-8">
            <BrandMark variant="light" subtitle="Employee Onboarding" />
          </div>

          <div className="card-surface p-7 sm:p-9 shadow-elevated">
            <div className="mb-6">
              <p className="section-eyebrow text-teal-600">Employee Self-Service</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">Create your account</h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Use your organizational work email to link your employee profile automatically.
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-status-danger"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <label htmlFor="fullName" className="field-label">
                  Full Name <span className="text-status-danger">*</span>
                </label>
                <input
                  id="fullName"
                  type="text"
                  placeholder="Jane Doe"
                  className="input-field"
                  {...register('fullName')}
                />
                {errors.fullName && (
                  <p className="mt-1.5 text-xs font-medium text-status-danger">
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-username" className="field-label">
                    Username <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    placeholder="jane.doe"
                    className="input-field"
                    {...register('username')}
                  />
                  {errors.username && (
                    <p className="mt-1.5 text-xs font-medium text-status-danger">
                      {errors.username.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-email" className="field-label">
                    Work Email <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    placeholder="jane@company.com"
                    className="input-field"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs font-medium text-status-danger">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="field-label">
                  Password <span className="text-status-danger">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 8 characters"
                    className="input-field pr-10"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-muted hover:text-ink transition-colors"
                    aria-label={showPassword ? 'Hide field value' : 'Reveal field value'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs font-medium text-status-danger">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="field-label">
                  Confirm Password <span className="text-status-danger">*</span>
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  placeholder="Re-enter password"
                  className="input-field"
                  {...register('confirmPassword')}
                />
                {errors.confirmPassword && (
                  <p className="mt-1.5 text-xs font-medium text-status-danger">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <button type="submit" disabled={isSubmitting} className="btn-primary w-full mt-2">
                {isSubmitting ? 'Creating account...' : 'Create account'}
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 border-t border-line pt-5 text-center text-xs text-ink-muted">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-indigo hover:underline">
                Sign in instead
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

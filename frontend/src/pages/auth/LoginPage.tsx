import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiErrorMessage } from '../../utils/formatters';
import { BrandMark } from '../../components/common/BrandMark';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values.username, values.password);
      showToast('Welcome back', 'success', 'Signed in to PeopleSphere workspace.');
      navigate('/dashboard');
    } catch (err) {
      setServerError(extractApiErrorMessage(err, 'Invalid username or password.'));
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-canvas">
      {/* Left Enterprise Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-midnight p-10 xl:p-12 text-white relative overflow-hidden">
        {/* Subtle architectural grid */}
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
          <BrandMark variant="dark" subtitle="Enterprise People OS" />
        </div>

        <div className="relative z-10 space-y-7 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold tracking-wide text-teal-bright">
            <ShieldCheck className="h-3.5 w-3.5" />
            JWT Secured · Role-Based Access Control
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl xl:text-[34px] font-bold leading-[1.15] tracking-tight text-white">
              Precision people operations for modern organizations.
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed">
              Manage employee lifecycles, organizational structures, attendance logs, leave workflows, and internal payroll inside one cohesive workspace.
            </p>
          </div>

          {/* Architectural capability cards */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 space-y-3 backdrop-blur-sm">
            {[
              {
                icon: Users,
                title: 'Unified People Directory',
                desc: 'Multi-criteria search, lifecycle status & role profiles',
              },
              {
                icon: CalendarCheck2,
                title: 'Attendance & Leave Workflows',
                desc: 'Real-time check-ins, policy balances & instant approvals',
              },
              {
                icon: Building2,
                title: 'Departments & Payroll Ledger',
                desc: 'Unit analytics, batch payslips & strict RBAC boundaries',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl bg-white/[0.03] border border-white/[0.06] p-3"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo/25 text-teal-bright ring-1 ring-white/10">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-slate-400">
          <span>PeopleSphere Enterprise HRMS</span>
          <span className="font-mono text-slate-400/90">Oracle Core · Spring Security</span>
        </div>
      </div>

      {/* Right Authentication Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden flex justify-center mb-8">
            <BrandMark variant="light" subtitle="Enterprise People OS" />
          </div>

          <div className="card-surface p-7 sm:p-9 shadow-elevated">
            <div className="mb-7">
              <p className="section-eyebrow text-indigo">Workspace Access</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
                Sign in to PeopleSphere
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Enter your organizational credentials to continue.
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
                <label htmlFor="username" className="field-label">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your username"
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
                <label htmlFor="password" className="field-label">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="input-field pl-10 pr-10"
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

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary w-full mt-2"
              >
                {isSubmitting ? 'Signing in...' : 'Sign in'}
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 border-t border-line pt-5 text-center text-xs text-ink-muted">
              New to the organization?{' '}
              <Link to="/register" className="font-semibold text-indigo hover:underline">
                Create an employee account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

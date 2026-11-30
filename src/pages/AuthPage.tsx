import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { loginSchema, registerSchema } from '../lib/validation';
import { PageTransition } from '../components/ui/MotionPrimitives';

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

export const AuthPage: React.FC<{ onNavigate: (path: string) => void; redirectTo?: string }> = ({
  onNavigate,
  redirectTo = '/dashboard',
}) => {
  const { profile, signInWithGoogle, signInWithEmail, registerWithEmail, sendResetEmail } =
    useAuth();

  const initialPortal =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('portal') === 'employee'
      ? 'employee'
      : 'customer';

  const [portal, setPortal] = useState<'customer' | 'employee'>(initialPortal);
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [busy, setBusy] = useState(false);

  // Redirect automatically once profile is loaded after authentication
  useEffect(() => {
    if (!profile) return;
    if (profile.role === 'employee') {
      onNavigate('/employee');
    } else {
      onNavigate(redirectTo === '/employee' ? '/dashboard' : redirectTo);
    }
  }, [profile, onNavigate, redirectTo]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', phone: '', password: '' },
  });

  const formatAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Please use Continue with Google below.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return 'Invalid email or password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return 'Sign-in popup was closed before completion.';
    }
    return raw;
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (values: LoginFormValues) => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signInWithEmail(values.email, values.password, values.rememberMe ?? true);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (values: RegisterFormValues) => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await registerWithEmail(values);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!resetEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      await sendResetEmail(resetEmail.trim());
      setSuccessMsg(`Password reset instructions sent to ${resetEmail.trim()}.`);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePortalSwitch = (nextPortal: 'customer' | 'employee') => {
    setPortal(nextPortal);
    setMode('login');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  return (
    <PageTransition className="min-h-[82vh] flex items-center justify-center px-4 py-14 ambient-grid">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-7 sm:p-8 shadow-2xl">
        {/* Two-Role Portal Selector: Customer vs Employee */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#071426] mb-6">
          <button
            type="button"
            onClick={() => handlePortalSwitch('customer')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              portal === 'customer'
                ? 'bg-[#2878FF] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Customer Portal
          </button>
          <button
            type="button"
            onClick={() => handlePortalSwitch('employee')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              portal === 'employee'
                ? 'bg-[#2878FF] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Employee Portal
          </button>
        </div>

        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {portal === 'employee'
              ? mode === 'reset'
                ? 'Employee Password Reset'
                : 'DreamonX Employee Sign In'
              : mode === 'login'
              ? 'Sign In to DreamonX'
              : mode === 'register'
              ? 'Create Customer Account'
              : 'Reset Customer Password'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {portal === 'employee'
              ? 'Authorized Oman workshop technicians sign in here to manage assigned bays and job progress.'
              : 'Book Oman service bays, manage your vehicles, and view OMR invoices.'}
          </p>
        </div>

        {/* Customer Mode Switch Tabs (Sign In vs Create Account — Employees cannot self-register) */}
        {portal === 'customer' && mode !== 'reset' && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071426] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#0D1B2D] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#0D1B2D] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {portal === 'employee' && mode !== 'reset' && (
          <div className="mb-5 p-3 rounded-lg border border-[#39C6E8]/30 bg-[#39C6E8]/10 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#39C6E8] shrink-0 mt-0.5" />
            <span>
              Employee access is provisioned internally by DreamonX workshop management. Self-registration is disabled for staff accounts.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-5 p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Primary Google Auth */}
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogleSignIn()}
          className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#071426] hover:border-[#2878FF] text-sm font-semibold text-slate-900 dark:text-white flex items-center justify-center gap-2.5 transition-colors mb-5"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Continue with Google
        </button>

        <div className="relative flex items-center justify-center mb-5">
          <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
          <span className="px-3 text-[11px] font-mono text-slate-400 bg-white dark:bg-[#0D1B2D] whitespace-nowrap">
            or with email
          </span>
          <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
        </div>

        {mode === 'login' && (
          <form onSubmit={loginForm.handleSubmit(handleLoginSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {portal === 'employee' ? 'Employee Email Address' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  {...loginForm.register('email')}
                  placeholder={portal === 'employee' ? 'technician@dreamonx.om' : 'driver@example.om'}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>
              {loginForm.formState.errors.email && (
                <p className="text-xs text-rose-500 mt-1">{loginForm.formState.errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...loginForm.register('password')}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {loginForm.formState.errors.password && (
                <p className="text-xs text-rose-500 mt-1">{loginForm.formState.errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  {...loginForm.register('rememberMe')}
                  className="rounded border-slate-300 accent-[#2878FF]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="text-[#2878FF] dark:text-[#39C6E8] hover:underline font-medium"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              {busy
                ? 'Signing in...'
                : portal === 'employee'
                ? 'Sign In to Employee Workbench'
                : 'Sign In'}
            </button>
          </form>
        )}

        {portal === 'customer' && mode === 'register' && (
          <form onSubmit={registerForm.handleSubmit(handleRegisterSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  {...registerForm.register('displayName')}
                  placeholder="Salim Al Harthi"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>
              {registerForm.formState.errors.displayName && (
                <p className="text-xs text-rose-500 mt-1">
                  {registerForm.formState.errors.displayName.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  {...registerForm.register('email')}
                  placeholder="customer@example.om"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>
              {registerForm.formState.errors.email && (
                <p className="text-xs text-rose-500 mt-1">{registerForm.formState.errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Oman Mobile Number (Optional)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  {...registerForm.register('phone')}
                  placeholder="+968 9123 4567"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>
              {registerForm.formState.errors.phone && (
                <p className="text-xs text-rose-500 mt-1">{registerForm.formState.errors.phone.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...registerForm.register('password')}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {registerForm.formState.errors.password && (
                <p className="text-xs text-rose-500 mt-1">
                  {registerForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              {busy ? 'Creating Account...' : 'Create Customer Account'}
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Registered Email Address
              </label>
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="driver@example.om"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold transition-colors"
            >
              {busy ? 'Sending...' : 'Send Password Reset Link'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="w-full text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              Back to Sign In
            </button>
          </form>
        )}
      </div>
    </PageTransition>
  );
};

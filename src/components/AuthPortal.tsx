import { ArrowRight, Eye, EyeOff, KeyRound, Moon, ShieldCheck, Sun, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { OfficeBuildingSvg, OfficeHeaderLamp } from '../assets/svg/OfficeBackdrop';
import type { ThemeMode } from '../hooks/useTheme';
import type { PublicUserProfile } from '../utils/apiClient';
import { authApi } from '../utils/apiClient';

interface AuthPortalProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (token: string, user: PublicUserProfile) => void;
  blockedNotice?: string | null;
}

export function AuthPortal({
  theme,
  onToggleTheme,
  onAuthenticated,
  blockedNotice,
}: AuthPortalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'claim_admin'>('login');
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [loadingStatus, setLoadingStatus] = useState(true);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Minimal Create Account fields (First Name, Last Name, Optional Nickname, Email, Password)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  // Admin first-time claim fields
  const [adminName, setAdminName] = useState('Head Archivist');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authApi
      .getBootstrapStatus()
      .then((res) => {
        setAdminClaimed(res.adminClaimed || res.envAdminConfigured);
        setLoadingStatus(false);
      })
      .catch(() => setLoadingStatus(false));
  }, []);

  const switchMode = (nextMode: 'login' | 'register' | 'claim_admin') => {
    setError(null);
    setMode(nextMode);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authApi.login({ email: loginEmail, password: loginPassword });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authApi.register({
        firstName,
        lastName,
        nickname,
        email,
        password,
      });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authApi.claimAdmin({
        fullName: adminName,
        email: adminEmail,
        password: adminPassword,
      });
      setAdminClaimed(true);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize admin account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5EFE2] dark:bg-[#141210] text-[#211B15] dark:text-[#F4ECD8] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b border-[#D7CAB0] dark:border-[#2E261E] bg-[#FFFDF7]/90 dark:bg-[#141210]/95">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <span className="font-story text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            The Lost Property Office of Me
          </span>

          <nav aria-label="Account navigation" className="hidden sm:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                mode === 'login'
                  ? 'text-[#246A4D] dark:text-[#52B788] border-b-2 border-[#246A4D] dark:border-[#52B788] font-semibold'
                  : 'text-[#5C5144] dark:text-[#B5A892] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                mode === 'register'
                  ? 'text-[#246A4D] dark:text-[#52B788] border-b-2 border-[#246A4D] dark:border-[#52B788] font-semibold'
                  : 'text-[#5C5144] dark:text-[#B5A892] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
              }`}
            >
              Create Account
            </button>
          </nav>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to normal daylight mode' : 'Switch to night dark mode'}
            title={theme === 'dark' ? 'Normal Mode' : 'Dark Mode'}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#1E1915] hover:opacity-90 transition-opacity shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#D99B43]" />
            ) : (
              <Moon className="w-4 h-4 text-[#246A4D]" />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-8 sm:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Showcase Hero: Minimalist Copy + Picture-Book Night Scene */}
          <section className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[#D7CAB0] dark:border-[#342B22] bg-[#FFFDF7] dark:bg-[#1A1511] p-6 sm:p-8">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <span className="font-file-code text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
                  28-NIGHT ARCHIVE
                </span>
                <OfficeHeaderLamp className="w-16 h-10 shrink-0 -mt-1" />
              </div>

              <h1 className="font-story text-3xl sm:text-4xl font-bold tracking-tight leading-[1.15] text-balance max-w-md">
                One quiet parcel each night.
              </h1>

              <p className="text-sm sm:text-base text-[#5C5144] dark:text-[#C7BBA4] max-w-md leading-relaxed">
                Keep, revisit, carry home, or release what stayed behind.
              </p>
            </div>

            <div className="mt-6 pt-6 border-t border-[#E6DAC2] dark:border-[#2C241D] grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-8">
                <OfficeBuildingSvg entries={[]} compassWords={null} />
              </div>
              <div className="sm:col-span-4 flex flex-col items-center sm:items-end text-center sm:text-right gap-1">
                <MrCrumbSvg mood="sleepy" className="w-20 h-20" />
                <span className="font-file-code text-xs text-[#6E6254] dark:text-[#9E927E]">
                  Mr. Crumb · Night Shift
                </span>
              </div>
            </div>
          </section>

          {/* Right Authentication Column: Distinct Sign In vs Create Account */}
          <section className="lg:col-span-6 flex flex-col gap-4">
            {blockedNotice && (
              <div
                role="alert"
                className="rounded-xl border border-[#B54135] bg-[#FDF1EF] dark:bg-[#2D1815] px-5 py-4 text-sm text-[#8F2B21] dark:text-[#F2ACA5]"
              >
                <p className="font-file-code text-xs font-bold uppercase tracking-wider">
                  Access Blocked · Sign In Required
                </p>
                <p className="mt-1 text-xs">{blockedNotice}</p>
              </div>
            )}

            {!loadingStatus && !adminClaimed && mode !== 'claim_admin' && (
              <div className="rounded-xl border border-[#246A4D] dark:border-[#52B788] bg-[#ECF5F0] dark:bg-[#182620] px-5 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Main Administrator setup available</span>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('claim_admin')}
                  className="min-h-[38px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF7] whitespace-nowrap shrink-0"
                >
                  Setup Admin
                </button>
              </div>
            )}

            {/* Mobile switcher */}
            <div className="flex sm:hidden rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-1 gap-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-[#246A4D] dark:bg-[#2E7D5B] text-[#FFFDF7]'
                    : 'text-[#5C5144] dark:text-[#C7BBA4]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'register'
                    ? 'bg-[#246A4D] dark:bg-[#2E7D5B] text-[#FFFDF7]'
                    : 'text-[#5C5144] dark:text-[#C7BBA4]'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* VIEW 1: DISTINCT SIGN IN PAGE */}
            {mode === 'login' && (
              <div className="flex-1 flex flex-col justify-between rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1A1511] p-6 sm:p-8 gap-6">
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-4 border-b border-[#E6DAC2] dark:border-[#2C241D] pb-4">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>DESK CHECK-IN</span>
                      </span>
                      <h2 className="font-story text-2xl font-bold">Sign In</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:underline whitespace-nowrap"
                    >
                      Create Account →
                    </button>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-lg border border-[#B54135] bg-[#FDF1EF] dark:bg-[#2D1815] px-4 py-3 text-sm text-[#8F2B21] dark:text-[#F2ACA5]"
                    >
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleLogin} className="space-y-4">
                    <label className="block text-xs font-semibold">
                      Email Address
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="mt-1.5 w-full min-h-[46px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3.5 py-2 text-sm"
                      />
                    </label>

                    <div className="block text-xs font-semibold">
                      <label htmlFor="login-password-input" className="block">
                        Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="login-password-input"
                          type={showLoginPass ? 'text' : 'password'}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full min-h-[46px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] pl-3.5 pr-11 py-2 text-sm font-normal"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPass((v) => !v)}
                          aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-[#6E6254] dark:text-[#B5A892] hover:text-[#211B15] dark:hover:text-[#F4ECD8]"
                        >
                          {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 disabled:opacity-50 transition-opacity"
                    >
                      <span>{submitting ? 'Signing In...' : 'Enter the Office'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                <div className="pt-4 border-t border-[#E6DAC2] dark:border-[#2C241D] text-center text-xs text-[#5C5144] dark:text-[#B5A892]">
                  New night clerk?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-semibold text-[#246A4D] dark:text-[#52B788] hover:underline"
                  >
                    Create a new account
                  </button>
                </div>
              </div>
            )}

            {/* VIEW 2: DISTINCT CREATE ACCOUNT PAGE */}
            {mode === 'register' && (
              <div className="flex-1 flex flex-col rounded-2xl border border-[#246A4D]/40 dark:border-[#52B788]/40 bg-[#FFFDF7] dark:bg-[#181512] overflow-hidden">
                <div className="px-6 sm:px-8 py-5 bg-[#ECF5F0] dark:bg-[#1A2620] border-b border-[#D7CAB0] dark:border-[#2C3A32] flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>NEW CLERK LEDGER</span>
                    </span>
                    <h2 className="font-story text-2xl font-bold">Create Account</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:underline whitespace-nowrap"
                  >
                    Sign In Instead →
                  </button>
                </div>

                <div className="flex-1 flex flex-col justify-between p-6 sm:p-8 space-y-5">
                  {error && (
                    <div
                      role="alert"
                      className="rounded-lg border border-[#B54135] bg-[#FDF1EF] dark:bg-[#2D1815] px-4 py-3 text-sm text-[#8F2B21] dark:text-[#F2ACA5]"
                    >
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block text-xs font-semibold">
                        First Name *
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="First name"
                          className="mt-1.5 w-full min-h-[46px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3.5 py-2 text-sm"
                        />
                      </label>

                      <label className="block text-xs font-semibold">
                        Last Name *
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Last name"
                          className="mt-1.5 w-full min-h-[46px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3.5 py-2 text-sm"
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-semibold">
                      Nickname (Optional)
                      <input
                        type="text"
                        maxLength={32}
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="Desk name (optional)"
                        className="mt-1.5 w-full min-h-[46px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3.5 py-2 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold">
                      Email Address *
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full min-h-[46px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3.5 py-2 text-sm"
                      />
                    </label>

                    <div className="block text-xs font-semibold">
                      <label htmlFor="register-password-input" className="block">
                        Password * (8+ chars)
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="register-password-input"
                          type={showRegPass ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                          className="w-full min-h-[46px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] pl-3.5 pr-11 py-2 text-sm font-normal"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPass((v) => !v)}
                          aria-label={showRegPass ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-[#6E6254] dark:text-[#B5A892] hover:text-[#211B15] dark:hover:text-[#F4ECD8]"
                        >
                          {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 disabled:opacity-50 transition-opacity"
                    >
                      <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* VIEW 3: FIRST-RUN MAIN ADMIN SETUP */}
            {mode === 'claim_admin' && !adminClaimed && (
              <div className="flex-1 flex flex-col justify-between rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1A1511] p-6 sm:p-8 gap-5">
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4 border-b border-[#E6DAC2] dark:border-[#2C241D] pb-4">
                    <div>
                      <span className="text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
                        FIRST-RUN SETUP
                      </span>
                      <h2 className="font-story text-xl font-bold">Main Administrator</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="text-xs font-semibold text-[#5C5144] dark:text-[#B5A892] hover:underline"
                    >
                      Back to Sign In
                    </button>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-lg border border-[#B54135] bg-[#FDF1EF] dark:bg-[#2D1815] px-4 py-3 text-sm text-[#8F2B21] dark:text-[#F2ACA5]"
                    >
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleClaimAdmin} className="space-y-4">
                    <label className="block text-xs font-semibold">
                      Administrator Name
                      <input
                        type="text"
                        required
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3.5 py-2 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold">
                      Admin Email *
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="admin@office.local"
                        className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3.5 py-2 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold">
                      Admin Password * (8+ chars)
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Choose a strong admin password"
                        className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3.5 py-2 text-sm"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[46px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 disabled:opacity-50 transition-opacity"
                    >
                      {submitting ? 'Claiming Admin Account...' : 'Create Main Admin Account'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ColdStartBanner } from '../components/ColdStartBanner';
import { Icon, Spinner } from '../components/Icon';
import { Logo } from '../components/Logo';

export function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [conflictError, setConflictError] = useState(false);
  const [coldStart, setColdStart] = useState(false);
  const [loading, setLoading] = useState(false);

  // Show the banner only when a request is actually slow
  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setColdStart(true), 4000);
    return () => {
      clearTimeout(timer);
      setColdStart(false);
    };
  }, [loading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setConflictError(false);
    const next = {};
    if (!name.trim()) next.name = 'Full name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (email.trim().toLowerCase() === 'maya@acme.dev') {
        setConflictError(true);
        return;
      }
      navigate('/dashboard');
    }, 650);
  };

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen relative overflow-x-hidden flex flex-col justify-center py-8 px-5 sm:px-6">
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute top-1/4 -right-24 w-96 h-96 rounded-full bg-accent-violet/10 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-accent-cyan/10 blur-3xl" />
      </div>

      <main className="relative z-10 w-full max-w-[960px] mx-auto flex flex-col gap-5 lp-enter lp-motion lp-auth">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 w-fit font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors"
          >
            <Icon name="arrow_back" className="text-body-md" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Swapped Split Card: Colored Panel LEFT, Form RIGHT */}
        <div className="w-full bg-surface border border-outline rounded-3xl lp-auth-card-shadow overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[600px]">
          <aside className="hidden lg:flex relative overflow-hidden lp-panel-gradient lg:rounded-r-[104px] p-12 flex-col items-center justify-center text-center">
            <div aria-hidden="true" className="absolute inset-0 lp-panel-grid pointer-events-none" />
            <div
              aria-hidden="true"
              className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-white/10 blur-3xl pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-accent-cyan/20 blur-3xl pointer-events-none"
            />

            <div className="relative z-10 max-w-[300px] flex flex-col items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-on-primary shadow-sm">
                <Icon name="person" className="text-[26px]" />
              </div>

              <div className="flex flex-col gap-2">
                <h2 className="font-headline text-headline-md font-bold tracking-tight text-on-primary">
                  Already have an account?
                </h2>
                <p className="font-body text-body-sm text-on-primary leading-relaxed">
                  Log in to manage your short links and see your analytics.
                </p>
              </div>

              <Link
                to="/login"
                className="mt-1 inline-flex items-center justify-center rounded-full border border-white/55 bg-slate-950/20 hover:bg-slate-950/30 text-on-primary px-8 py-2.5 font-label text-label-md transition-colors"
              >
                Log in
              </Link>
            </div>
          </aside>

          {/* RIGHT HALF: Form */}
          <section className="p-7 sm:p-12 flex flex-col justify-center">
            <div className="w-full max-w-[360px] mx-auto flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                <Logo size="sm" to="/" />
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
                    Create account
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Join LinkPulse to shorten and track your links.
                  </p>
                </div>
              </div>

              {coldStart && (
                <ColdStartBanner
                  rounded="rounded-2xl"
                  message="The server is waking up, this can take up to 30 seconds..."
                />
              )}

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-name" className="sr-only">
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    className={`w-full rounded-full border bg-surface-muted/70 px-5 py-3 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 transition-colors ${
                      errors.name ? 'border-error' : 'border-outline'
                    }`}
                  />
                  {errors.name && (
                    <span role="alert" className="font-label text-label-sm text-error px-2">
                      {errors.name}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-email" className="sr-only">
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    className={`w-full rounded-full border bg-surface-muted/70 px-5 py-3 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 transition-colors ${
                      errors.email ? 'border-error' : 'border-outline'
                    }`}
                  />
                  {errors.email && (
                    <span role="alert" className="font-label text-label-sm text-error px-2">
                      {errors.email}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-password" className="sr-only">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      autoComplete="new-password"
                      aria-invalid={Boolean(errors.password)}
                      className={`w-full rounded-full border bg-surface-muted/70 pl-5 pr-12 py-3 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 transition-colors ${
                        errors.password ? 'border-error' : 'border-outline'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 w-8 h-8 rounded-full flex items-center justify-center text-on-surface-muted hover:text-on-surface transition-colors"
                    >
                      <Icon
                        name={showPassword ? 'visibility_off' : 'visibility'}
                        className="text-body-lg"
                      />
                    </button>
                  </div>
                  {errors.password && (
                    <span role="alert" className="font-label text-label-sm text-error px-2">
                      {errors.password}
                    </span>
                  )}
                </div>

                {conflictError && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-error/30 bg-error-subtle px-4 py-2.5 flex items-center gap-2.5"
                  >
                    <Icon name="error" className="text-body-md text-error shrink-0" />
                    <span className="font-body text-body-sm text-on-error-subtle">
                      An account with this email already exists
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 w-full inline-flex items-center justify-center gap-2 lp-gradient-btn text-on-primary px-6 py-3 rounded-full font-label text-label-lg border"
                >
                  {loading && <Spinner className="w-4 h-4 text-on-primary" />}
                  <span>{loading ? 'Signing up...' : 'Sign up'}</span>
                </button>
              </form>

              <p className="lg:hidden text-center font-body text-body-sm text-on-surface-muted">
                Already have an account?{' '}
                <Link to="/login" className="text-accent font-medium hover:underline">
                  Log in
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  EyeIcon,
  GraduationCapIcon,
  LoaderCircleIcon,
  LockKeyholeIcon,
  MailIcon,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DocumentTitle } from '../components/DocumentTitle';
import { Footer } from '../components/Footer';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { googleDriveSignIn } from '../lib/googleDrive';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL?.trim().replace(/\/$/, '');

function getStudentRedirectUrl(redirectPath?: string | null) {
  const origin = publicSiteUrl || window.location.origin;
  const target = redirectPath && redirectPath.startsWith('/') ? redirectPath : '/account';
  return `${origin}${target}`;
}

export function StudentLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'pending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [googlePending, setGooglePending] = useState(false);
  const [googleError, setGoogleError] = useState('');

  const sendSignInLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || state === 'pending') return;

    setState('pending');
    setMessage('');

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: getStudentRedirectUrl(redirectTarget),
      },
    });

    if (error) {
      setState('error');
      setMessage(
        /signups|user not found|invalid/i.test(error.message)
          ? 'This email is not enrolled for magic-link login yet. Sign in with Google below or send an Academy enrolment request.'
          : 'The sign-in link could not be sent. Please try again or contact Academy support.',
      );
      return;
    }

    setState('sent');
    setMessage('Check your email for a secure one-time sign-in link. It may take a few minutes to arrive.');
  };

  const handleGoogleSignIn = async () => {
    if (googlePending) return;
    setGooglePending(true);
    setGoogleError('');
    try {
      await googleDriveSignIn();
      const target =
        redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : '/account';
      navigate(target);
    } catch (err) {
      setGoogleError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.',
      );
    } finally {
      setGooglePending(false);
    }
  };

  return (
    <>
      <DocumentTitle
        title="My Account Sign In"
        description="Sign in to your shared Lukulu Recordings customer account for Record Label submissions, Academy progress, Store orders and billing."
        noIndex
      />
      <section className="auth-page signal-section" aria-labelledby="student-login-title">
        <div className="page-shell auth-layout">
          <aside className="auth-brand">
            <picture>
              <source srcSet="/lar-brand-mark.webp" type="image/webp" />
              <img src="/lar-brand-mark.png" alt="Lukulu Recordings" width="768" height="768" />
            </picture>
            <div>
              <p className="console-label">LUKULU RECORDINGS · MY ACCOUNT</p>
              <strong>Music. Education. Technology.</strong>
            </div>
          </aside>

          <div className="auth-console">
            <p className="signal-label">
              <span>01</span>
              <span>Shared customer channel</span>
            </p>
            <GraduationCapIcon className="auth-console__icon" aria-hidden="true" />
            <h1 id="student-login-title">Sign in to My Account</h1>
            <p>
              Sign in with Google to open your Drive Studio Vault, Gmail threads, and submissions,
              or use your enrolled Supabase email link for Store orders and Academy billing.
            </p>

            <div className="mt-5">
              <GoogleSignInButton
                onClick={() => void handleGoogleSignIn()}
                disabled={googlePending}
                label={googlePending ? 'Signing in with Google…' : 'Sign in with Google'}
              />
              {googleError && (
                <div className="status-panel status-panel--error mt-3" role="status">
                  <AlertCircleIcon aria-hidden="true" />
                  <div>
                    <strong>Google sign-in failed</strong>
                    <p>{googleError}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="auth-divider">
              <span>or use enrolled email link</span>
            </div>

            {!isSupabaseConfigured ? (
              <div className="status-panel status-panel--warning auth-setup">
                <AlertCircleIcon aria-hidden="true" />
                <div>
                  <strong>Email magic-link login not configured</strong>
                  <p>
                    Supabase browser keys are not set in this environment. You can still sign in
                    with Google above or preview the demo portal.
                  </p>
                  <Link to="/enquire?category=academy&service=billing-help">
                    <MailIcon aria-hidden="true" /> Contact account support
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={sendSignInLink}>
                <label>
                  <span>Email address</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setState('idle');
                    }}
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                  />
                </label>
                <button
                  type="submit"
                  className="button button-primary button-full"
                  disabled={state === 'pending'}
                >
                  {state === 'pending' ? (
                    <LoaderCircleIcon className="spin" aria-hidden="true" />
                  ) : (
                    <LockKeyholeIcon aria-hidden="true" />
                  )}
                  {state === 'pending' ? 'Sending secure link…' : 'Email me a sign-in link'}
                </button>
                <div aria-live="polite">
                  {state === 'sent' && (
                    <div className="status-panel status-panel--success">
                      <CheckCircle2Icon aria-hidden="true" />
                      <div>
                        <strong>Link sent</strong>
                        <p>{message}</p>
                      </div>
                    </div>
                  )}
                  {state === 'error' && (
                    <div className="status-panel status-panel--error">
                      <AlertCircleIcon aria-hidden="true" />
                      <div>
                        <strong>Sign-in unavailable</strong>
                        <p>{message}</p>
                        <Link to="/apply">
                          Apply to Lukulu Academy <ArrowRightIcon aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </form>
            )}

            <div className="demo-login-entry">
              <div>
                <EyeIcon aria-hidden="true" />
                <span>
                  <strong>Preview before enrolling</strong>
                  <small>Explore the Academy student portal preview with sample data.</small>
                </span>
              </div>
              <Link className="button button-quiet button-full" to="/student/demo">
                Enter demo portal <ArrowRightIcon aria-hidden="true" />
              </Link>
            </div>

            <div className="auth-console__foot">
              <p>
                <LockKeyholeIcon aria-hidden="true" /> Access &amp; ownership verified server-side.
              </p>
              <Link to="/account">
                Already signed in? Open My Account <ArrowRightIcon aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}

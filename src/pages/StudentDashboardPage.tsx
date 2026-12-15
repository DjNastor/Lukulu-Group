import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  CircleDollarSignIcon,
  Clock3Icon,
  ExternalLinkIcon,
  FileTextIcon,
  GraduationCapIcon,
  LoaderCircleIcon,
  LogOutIcon,
  MailIcon,
  ReceiptIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DemoStudentPortal } from '../components/DemoStudentPortal';
import { DocumentTitle } from '../components/DocumentTitle';
import { Footer } from '../components/Footer';
import { GmailInboxDesk } from '../components/GmailInboxDesk';
import { GoogleDriveVault } from '../components/GoogleDriveVault';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import {
  googleDriveSignIn,
  googleDriveSignOut,
  initGoogleDriveAuth,
} from '../lib/googleDrive';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type StudentDashboardPageProps = { billingFocus?: boolean; demoMode?: boolean };

type MembershipRecord = {
  id: string;
  item_id: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
};

type EntitlementRecord = {
  id: string;
  entitlement_key: string;
  status: string;
  access_ends_at: string | null;
};

type InvoiceRecord = {
  id: string;
  stripe_invoice_id: string;
  status: string;
  amount_paid: number;
  amount_due: number;
  currency: string;
  hosted_invoice_url: string | null;
  invoice_pdf: string | null;
  created_at: string;
};

type OrderRecord = {
  id: string;
  item_id: string;
  item_name: string;
  status: string;
  amount_total: number | null;
  currency: string | null;
  created_at: string;
};

const planLabels: Record<string, string> = {
  plan_basic: 'Basic Membership',
  plan_pro: 'Pro Membership',
  plan_vip: 'VIP Membership',
};

function formatCurrency(amountInMinorUnits: number | null, currency = 'zar') {
  if (amountInMinorUnits === null || !Number.isFinite(amountInMinorUnits)) return '—';
  const amount = amountInMinorUnits / 100;
  try {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function StudentDashboardPage({
  billingFocus = false,
  demoMode = false,
}: StudentDashboardPageProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [billingState, setBillingState] = useState<'idle' | 'pending' | 'error'>('idle');
  const [googleSignInPending, setGoogleSignInPending] = useState(false);
  const [googleSignInError, setGoogleSignInError] = useState<string | null>(null);

  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState<string | null>(null);
  const [memberships, setMemberships] = useState<MembershipRecord[]>([]);
  const [entitlements, setEntitlements] = useState<EntitlementRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  useEffect(() => {
    if (demoMode) {
      setAuthState('ready');
      return;
    }

    const unsubscribeGoogle = initGoogleDriveAuth(
      (signedInUser) => {
        setGoogleUser(signedInUser);
      },
      () => {
        setGoogleUser(null);
      },
    );

    if (!supabase) {
      setAuthState('ready');
      return () => {
        unsubscribeGoogle();
      };
    }

    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setAuthState('ready');
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthState('ready');
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
      unsubscribeGoogle();
    };
  }, [demoMode]);

  useEffect(() => {
    if (!supabase || !session?.user?.id || demoMode) {
      setMemberships([]);
      setEntitlements([]);
      setInvoices([]);
      setOrders([]);
      return;
    }

    const client = supabase;
    const userId = session.user.id;
    let active = true;

    async function loadStudentRecords() {
      setRecordsLoading(true);
      setRecordsError(null);
      try {
        const [membershipRes, entitlementRes, invoiceRes, orderRes] = await Promise.all([
          client
            .from('memberships')
            .select('id, item_id, status, cancel_at_period_end, current_period_end')
            .eq('user_id', userId)
            .order('updated_at', { ascending: false })
            .limit(5),
          client
            .from('entitlements')
            .select('id, entitlement_key, status, access_ends_at')
            .eq('user_id', userId)
            .order('updated_at', { ascending: false })
            .limit(12),
          client
            .from('invoices')
            .select(
              'id, stripe_invoice_id, status, amount_paid, amount_due, currency, hosted_invoice_url, invoice_pdf, created_at',
            )
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(8),
          client
            .from('orders')
            .select('id, item_id, item_name, status, amount_total, currency, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(8),
        ]);

        if (!active) return;

        const firstError =
          membershipRes.error || entitlementRes.error || invoiceRes.error || orderRes.error;
        if (firstError) {
          throw firstError;
        }

        setMemberships((membershipRes.data as MembershipRecord[]) ?? []);
        setEntitlements((entitlementRes.data as EntitlementRecord[]) ?? []);
        setInvoices((invoiceRes.data as InvoiceRecord[]) ?? []);
        setOrders((orderRes.data as OrderRecord[]) ?? []);
      } catch (err) {
        if (!active) return;
        setRecordsError(
          err instanceof Error ? err.message : 'Could not load student account records.',
        );
      } finally {
        if (active) setRecordsLoading(false);
      }
    }

    void loadStudentRecords();
    return () => {
      active = false;
    };
  }, [session?.user?.id, demoMode]);

  const openBillingPortal = async () => {
    if (!session || billingState === 'pending') return;
    setBillingState('pending');
    try {
      const response = await fetch('/api/billing-portal', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = (await response.json().catch(() => ({}))) as { url?: unknown };
      if (!response.ok || typeof data.url !== 'string') {
        throw new Error('Billing portal unavailable');
      }
      const portalUrl = new URL(data.url);
      if (portalUrl.protocol !== 'https:') throw new Error('Invalid billing portal URL');
      window.location.assign(portalUrl.toString());
    } catch {
      setBillingState('error');
    }
  };

  const handleGoogleSignIn = async () => {
    if (googleSignInPending) return;
    setGoogleSignInPending(true);
    setGoogleSignInError(null);
    try {
      const result = await googleDriveSignIn();
      setGoogleUser(result.user);
    } catch (err) {
      setGoogleSignInError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.',
      );
    } finally {
      setGoogleSignInPending(false);
    }
  };

  const signOut = async () => {
    await Promise.all([supabase?.auth.signOut(), googleDriveSignOut()]);
    setSession(null);
    setGoogleUser(null);
  };

  const activeMembership =
    memberships.find((m) => m.status === 'active' || m.status === 'trialing') ?? memberships[0];
  const isSignedIn = Boolean(session || googleUser);
  const signedInEmail = session?.user.email ?? googleUser?.email ?? 'Student account';

  return (
    <>
      <DocumentTitle
        title={
          demoMode
            ? 'Student Portal Demo'
            : billingFocus
              ? 'Student Billing'
              : 'Student Dashboard'
        }
        description="Private Lukulu Academy student learning, workspace and billing area."
        noIndex
      />
      <section className="student-page signal-section" aria-labelledby="student-dashboard-title">
        <div className="page-shell">
          <header className="student-page__head">
            <div>
              <p className="signal-label">
                <span>ST</span>
                <span>{demoMode ? 'Read-only preview' : 'Private student channel'}</span>
              </p>
              <h1 id="student-dashboard-title">
                {demoMode
                  ? 'Student portal demo'
                  : billingFocus
                    ? 'Student billing'
                    : 'Student dashboard'}
              </h1>
              <p>
                {demoMode
                  ? 'Explore sample courses, progress, resources and membership tools without an account.'
                  : 'Your live membership status, entitlements, invoices, Google Drive Studio Vault, and Gmail threads.'}
              </p>
            </div>
            {isSignedIn && !demoMode && (
              <button type="button" className="button button-quiet" onClick={() => void signOut()}>
                <LogOutIcon aria-hidden="true" /> Sign out
              </button>
            )}
          </header>

          {demoMode ? (
            <DemoStudentPortal />
          ) : authState === 'loading' ? (
            <div className="student-loading" role="status">
              <LoaderCircleIcon className="spin" aria-hidden="true" /> Checking your secure session…
            </div>
          ) : !isSignedIn ? (
            <div className="student-gate">
              <ShieldCheckIcon aria-hidden="true" />
              <div>
                <p className="console-label">SIGN-IN REQUIRED</p>
                <h2>Open your student channel</h2>
                <p>
                  Sign in with Google for your Drive Studio Vault and Gmail threads, or use your
                  enrolled Supabase email link for membership billing.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <div className="w-64">
                    <GoogleSignInButton
                      onClick={() => void handleGoogleSignIn()}
                      disabled={googleSignInPending}
                      label={googleSignInPending ? 'Signing in…' : 'Sign in with Google'}
                    />
                  </div>
                  <Link className="button button-quiet" to="/student/login">
                    Enrolled email login <ArrowRightIcon aria-hidden="true" />
                  </Link>
                </div>
                {googleSignInError && (
                  <div className="status-panel status-panel--error mt-4" role="status">
                    <AlertCircleIcon aria-hidden="true" />
                    <div>
                      <strong>Google sign-in failed</strong>
                      <p>{googleSignInError}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="student-console">
                <aside className="student-account">
                  <div className="student-account__avatar">
                    <GraduationCapIcon aria-hidden="true" />
                  </div>
                  <p className="console-label">SIGNED-IN ACCOUNT</p>
                  <h2>{signedInEmail}</h2>
                  <span>
                    <CheckCircle2Icon aria-hidden="true" />{' '}
                    {session ? 'Supabase + Workspace active' : 'Google Workspace active'}
                  </span>
                  <Link to="/enquire?category=academy&service=course-advice">
                    <MailIcon aria-hidden="true" /> Contact student support
                  </Link>
                </aside>

                <div className="student-modules">
                  <article>
                    <div>
                      <CircleDollarSignIcon aria-hidden="true" />
                      <p className="console-label">MEMBERSHIP STATUS</p>
                    </div>
                    {!isSupabaseConfigured || !session ? (
                      <>
                        <h2>
                          {!isSupabaseConfigured
                            ? 'Commerce auth not connected'
                            : 'Supabase sign-in optional'}
                        </h2>
                        <p>
                          {!isSupabaseConfigured
                            ? 'Supabase public environment keys are not configured here. Google Drive and Gmail tools below remain ready.'
                            : 'Sign in via enrolled email magic-link on Student Login to inspect Stripe memberships, invoices, and billing portal access.'}
                        </p>
                        {!session && (
                          <Link className="button button-quiet" to="/student/login">
                            Open enrolled email login <ArrowRightIcon aria-hidden="true" />
                          </Link>
                        )}
                      </>
                    ) : recordsLoading ? (
                      <div className="student-loading" role="status">
                        <LoaderCircleIcon className="spin" aria-hidden="true" /> Loading live
                        membership records…
                      </div>
                    ) : recordsError ? (
                      <div className="status-panel status-panel--error">
                        <AlertCircleIcon aria-hidden="true" />
                        <div>
                          <strong>Could not load billing records</strong>
                          <p>{recordsError}</p>
                        </div>
                      </div>
                    ) : activeMembership ? (
                      <>
                        <h2>
                          {planLabels[activeMembership.item_id] ?? activeMembership.item_id} ·{' '}
                          {activeMembership.status.toUpperCase()}
                        </h2>
                        <p>
                          {activeMembership.cancel_at_period_end
                            ? `Cancels at period end (${formatDate(
                                activeMembership.current_period_end,
                              )}).`
                            : `Current billing period ends ${formatDate(
                                activeMembership.current_period_end,
                              )}.`}
                        </p>
                        <button
                          type="button"
                          className="button button-primary"
                          onClick={() => void openBillingPortal()}
                          disabled={billingState === 'pending'}
                        >
                          {billingState === 'pending' ? (
                            <LoaderCircleIcon className="spin" aria-hidden="true" />
                          ) : (
                            <ExternalLinkIcon aria-hidden="true" />
                          )}
                          {billingState === 'pending' ? 'Opening billing…' : 'Manage billing'}
                        </button>
                      </>
                    ) : (
                      <>
                        <h2>No active membership found</h2>
                        <p>
                          No paid subscription record is linked to this student account yet. Choose
                          a plan or manage an existing Stripe customer link below.
                        </p>
                        <div className="flex flex-wrap gap-3">
                          <Link className="button button-primary" to="/#pricing">
                            View membership plans <ArrowRightIcon aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            className="button button-quiet"
                            onClick={() => void openBillingPortal()}
                            disabled={billingState === 'pending'}
                          >
                            {billingState === 'pending' ? 'Opening…' : 'Manage billing'}
                          </button>
                        </div>
                      </>
                    )}
                    {billingState === 'error' && (
                      <div className="status-panel status-panel--error">
                        <AlertCircleIcon aria-hidden="true" />
                        <div>
                          <strong>Billing portal unavailable</strong>
                          <p>
                            Your customer link may still be pending.{' '}
                            <Link to="/enquire?category=accounts&service=subscription-help">
                              Ask Accounts for help
                            </Link>
                            .
                          </p>
                        </div>
                      </div>
                    )}
                  </article>

                  <article>
                    <div>
                      <BookOpenIcon aria-hidden="true" />
                      <p className="console-label">ACTIVE ENTITLEMENTS</p>
                    </div>
                    {session && entitlements.length > 0 ? (
                      <>
                        <h2>{entitlements.length} unlocked entitlement(s)</h2>
                        <ul className="student-record-list">
                          {entitlements.map((item) => (
                            <li key={item.id} className="student-record-row">
                              <div className="student-record-row__main">
                                <strong>{item.entitlement_key}</strong>
                                <span>Status: {item.status}</span>
                              </div>
                              <div className="student-record-row__meta">
                                <span>Ends {formatDate(item.access_ends_at)}</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <>
                        <h2>No course entitlements yet</h2>
                        <p>
                          Completed membership checkouts unlock curriculum and studio entitlements
                          here automatically via Stripe webhook sync.
                        </p>
                        <Link className="section-link" to="/#courses">
                          Browse the public curriculum <ArrowRightIcon aria-hidden="true" />
                        </Link>
                      </>
                    )}
                  </article>

                  {session && (invoices.length > 0 || orders.length > 0) && (
                    <article>
                      <div>
                        <ReceiptIcon aria-hidden="true" />
                        <p className="console-label">INVOICES &amp; ORDERS</p>
                      </div>
                      <h2>Recent billing history</h2>
                      {invoices.length > 0 && (
                        <ul className="student-record-list">
                          {invoices.map((inv) => (
                            <li key={inv.id} className="student-record-row">
                              <div className="student-record-row__main">
                                <strong>Invoice {inv.stripe_invoice_id}</strong>
                                <span>
                                  {inv.status} · {formatDate(inv.created_at)}
                                </span>
                              </div>
                              <div className="student-record-row__meta">
                                <span>
                                  {formatCurrency(inv.amount_paid || inv.amount_due, inv.currency)}
                                </span>
                                {inv.hosted_invoice_url && (
                                  <a href={inv.hosted_invoice_url} target="_blank" rel="noreferrer">
                                    View
                                  </a>
                                )}
                                {inv.invoice_pdf && (
                                  <a href={inv.invoice_pdf} target="_blank" rel="noreferrer">
                                    <FileTextIcon className="inline h-3.5 w-3.5" aria-hidden="true" />{' '}
                                    PDF
                                  </a>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                      {orders.length > 0 && (
                        <ul className="student-record-list">
                          {orders.map((ord) => (
                            <li key={ord.id} className="student-record-row">
                              <div className="student-record-row__main">
                                <strong>{ord.item_name}</strong>
                                <span>
                                  Order {ord.id.slice(0, 8).toUpperCase()} · {ord.status}
                                </span>
                              </div>
                              <div className="student-record-row__meta">
                                <span>
                                  {formatCurrency(ord.amount_total, ord.currency ?? 'zar')}
                                </span>
                                <span>{formatDate(ord.created_at)}</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  )}

                  <article className="student-modules__note">
                    <Clock3Icon aria-hidden="true" />
                    <div>
                      <strong>Access looks wrong?</strong>
                      <p>
                        Send your enrolled email and payment reference through the secure enquiry
                        route. Never send card details.
                      </p>
                    </div>
                    <Link to="/enquire?category=academy&service=billing-help">
                      Get help <ArrowRightIcon aria-hidden="true" />
                    </Link>
                  </article>
                </div>
              </div>

              <GoogleDriveVault />
              <GmailInboxDesk />
            </>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}

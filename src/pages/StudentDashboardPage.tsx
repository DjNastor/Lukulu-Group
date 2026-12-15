import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  CircleDollarSignIcon,
  Clock3Icon,
  Disc3Icon,
  ExternalLinkIcon,
  FileTextIcon,
  FolderKanbanIcon,
  GraduationCapIcon,
  LoaderCircleIcon,
  LogOutIcon,
  MailIcon,
  ReceiptIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  SlidersHorizontalIcon,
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
import { deriveAccountRoles, PLATFORM_AUDIT_MATRIX } from '../utils/platformData';

type StudentDashboardPageProps = { billingFocus?: boolean; demoMode?: boolean };
type AccountTab = 'overview' | 'academy' | 'workspace' | 'audit';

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

type SubmissionRecord = {
  id: string;
  category: string;
  service: string | null;
  name: string;
  status: string;
  created_at: string;
};

type AccountServerSummary = {
  account: {
    provider: 'supabase' | 'firebase';
    email: string;
    isStaff: boolean;
  };
  submissions: SubmissionRecord[];
};

type LocalAcademySnapshot = {
  submittedApplication: {
    referenceId: string;
    enrolmentStatus: string;
    paymentPlan: string;
  } | null;
  completedExerciseIds: string[];
  attendanceCount: number;
  practiceMinutes: number;
};

const planLabels: Record<string, string> = {
  plan_basic: 'Basic Membership',
  plan_pro: 'Pro Membership',
  plan_vip: 'VIP Membership',
  'proposed-10k-3month': 'Three-Month Flagship Package (Proposed)',
};

function readLocalAcademySnapshot(): LocalAcademySnapshot {
  if (typeof window === 'undefined') {
    return { submittedApplication: null, completedExerciseIds: [], attendanceCount: 0, practiceMinutes: 0 };
  }
  try {
    const raw = window.localStorage.getItem('lukulu_academy_workspace_v1');
    if (!raw) {
      return { submittedApplication: null, completedExerciseIds: [], attendanceCount: 0, practiceMinutes: 0 };
    }
    const parsed = JSON.parse(raw) as {
      submittedApplication?: LocalAcademySnapshot['submittedApplication'];
      completedExerciseIds?: string[];
      attendanceLog?: Array<{ minutes?: number }>;
    };
    const log = Array.isArray(parsed.attendanceLog) ? parsed.attendanceLog : [];
    const minutes = log.reduce((sum, item) => sum + (Number(item?.minutes) || 0), 0);
    return {
      submittedApplication: parsed.submittedApplication ?? null,
      completedExerciseIds: Array.isArray(parsed.completedExerciseIds) ? parsed.completedExerciseIds : [],
      attendanceCount: log.length,
      practiceMinutes: minutes,
    };
  } catch {
    return { submittedApplication: null, completedExerciseIds: [], attendanceCount: 0, practiceMinutes: 0 };
  }
}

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
  const [activeTab, setActiveTab] = useState<AccountTab>('overview');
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
  const [serverAccount, setServerAccount] = useState<AccountServerSummary | null>(null);

  const academySnapshot = useMemo(() => readLocalAcademySnapshot(), []);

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
    if (demoMode || (!session && !googleUser)) {
      setServerAccount(null);
      return;
    }

    let active = true;
    async function loadServerAccount() {
      try {
        const firebaseToken = googleUser ? await googleUser.getIdToken().catch(() => null) : null;
        const token = session?.access_token || firebaseToken;
        if (!token) return;
        const response = await fetch('/api/account', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok || !active) return;
        const payload = (await response.json()) as AccountServerSummary;
        if (active && payload?.account) {
          setServerAccount(payload);
        }
      } catch {
        // Keep client account view resilient if offline
      }
    }

    void loadServerAccount();
    return () => {
      active = false;
    };
  }, [demoMode, session, googleUser]);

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
          err instanceof Error ? err.message : 'Could not load account records.',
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
    setServerAccount(null);
  };

  const activeMembership =
    memberships.find((m) => m.status === 'active' || m.status === 'trialing') ?? memberships[0];
  const isSignedIn = Boolean(session || googleUser);
  const signedInEmail = session?.user.email ?? googleUser?.email ?? 'Lukulu customer account';
  const submissions = serverAccount?.submissions ?? [];
  const roleProfile = deriveAccountRoles({
    hasSupabaseSession: Boolean(session),
    hasGoogleSession: Boolean(googleUser),
    email: session?.user.email ?? googleUser?.email ?? null,
    hasMemberships: Boolean(
      activeMembership && ['active', 'trialing'].includes(activeMembership.status),
    ),
    hasEntitlements: entitlements.length > 0,
    hasOrders: orders.some((o) => o.status === 'paid' || o.status === 'completed'),
    hasApplication: Boolean(academySnapshot.submittedApplication),
    isStaffVerified: Boolean(serverAccount?.account.isStaff),
  });

  return (
    <>
      <DocumentTitle
        title={
          demoMode
            ? 'Academy Portal Demo'
            : billingFocus
              ? 'My Account & Billing'
              : 'My Account'
        }
        description="Unified Lukulu Recordings customer account for Record Label submissions, Academy progress, Store orders, billing and Google Workspace."
        noIndex
      />
      <section className="student-page signal-section" aria-labelledby="student-dashboard-title">
        <div className="page-shell">
          <header className="student-page__head">
            <div>
              <p className="signal-label">
                <span>AC</span>
                <span>{demoMode ? 'Read-only preview' : 'Lukulu Recordings · Shared Account'}</span>
              </p>
              <h1 id="student-dashboard-title">
                {demoMode
                  ? 'Academy portal demo'
                  : billingFocus
                    ? 'My Account & billing'
                    : 'My Account'}
              </h1>
              <p>
                {demoMode
                  ? 'Explore sample Academy courses, progress, downloads, and billing tools without an account.'
                  : 'Manage your Record Label enquiries, Academy coursework and DAW labs, Store orders and entitlements, and Google Workspace tools in one place.'}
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
                <h2>Open your Lukulu Recordings account</h2>
                <p>
                  Sign in with Google for your Drive Studio Vault, Gmail threads, and submissions, or
                  use your enrolled Supabase email link for Store orders, Academy memberships, and
                  billing.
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
                  <Link className="button button-quiet" to="/student/demo">
                    Preview Academy demo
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
              <div className="account-tabs" role="tablist" aria-label="My Account sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'overview'}
                  className={`academy-workspace-tab ${activeTab === 'overview' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('overview')}
                >
                  <ShoppingBagIcon aria-hidden="true" />
                  <span>Orders, Billing &amp; Submissions</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'academy'}
                  className={`academy-workspace-tab ${activeTab === 'academy' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('academy')}
                >
                  <GraduationCapIcon aria-hidden="true" />
                  <span>Academy &amp; DAW Lab</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'workspace'}
                  className={`academy-workspace-tab ${activeTab === 'workspace' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('workspace')}
                >
                  <FolderKanbanIcon aria-hidden="true" />
                  <span>Drive Vault &amp; Gmail</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'audit'}
                  className={`academy-workspace-tab ${activeTab === 'audit' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('audit')}
                >
                  <ShieldAlertIcon aria-hidden="true" />
                  <span>Platform Status Audit</span>
                </button>
              </div>

              {activeTab === 'overview' && (
                <div className="student-console mt-6">
                  <aside className="student-account">
                    <div className="student-account__avatar">
                      <GraduationCapIcon aria-hidden="true" />
                    </div>
                    <p className="console-label">SHARED CUSTOMER ACCOUNT</p>
                    <h2>{signedInEmail}</h2>
                    <span>
                      <CheckCircle2Icon aria-hidden="true" />{' '}
                      {session && googleUser
                        ? 'Supabase + Google Workspace'
                        : session
                          ? 'Supabase Auth active'
                          : 'Google Auth active'}
                    </span>
                    <div className="account-role-list">
                      {roleProfile.roles.map((role) => (
                        <small key={role}>{role}</small>
                      ))}
                    </div>
                    <Link to="/enquire">
                      <MailIcon aria-hidden="true" /> Open structured enquiry
                    </Link>
                  </aside>

                  <div className="student-modules">
                    <article>
                      <div>
                        <CircleDollarSignIcon aria-hidden="true" />
                        <p className="console-label">ACADEMY MEMBERSHIP &amp; BILLING</p>
                      </div>
                      {!isSupabaseConfigured || !session ? (
                        <>
                          <h2>
                            {!isSupabaseConfigured
                              ? 'Commerce auth not connected'
                              : 'Enrolled email login optional'}
                          </h2>
                          <p>
                            {!isSupabaseConfigured
                              ? 'Supabase public environment keys are not configured here. Google Drive, Gmail, and submissions remain active.'
                              : 'Sign in via enrolled email magic-link on Student Login to inspect Stripe memberships, Store orders, invoices, and billing portal access.'}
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
                          billing &amp; order records…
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
                            No paid subscription record is linked to this account yet. Explore
                            Academy packages or manage an existing Stripe customer link.
                          </p>
                          <div className="flex flex-wrap gap-3">
                            <Link className="button button-primary" to="/academy">
                              Explore Academy plans <ArrowRightIcon aria-hidden="true" />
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
                        <p className="console-label">UNLOCKED ENTITLEMENTS (ACADEMY &amp; STORE)</p>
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
                          <h2>No unlocked entitlements yet</h2>
                          <p>
                            Paid Store packs, beat licences, and Academy plans unlock entitlements
                            automatically after Stripe webhook confirmation.
                          </p>
                          <div className="flex flex-wrap gap-4">
                            <Link className="section-link" to="/academy">
                              Browse Academy <ArrowRightIcon aria-hidden="true" />
                            </Link>
                            <Link className="section-link" to="/store">
                              Browse Store <ArrowRightIcon aria-hidden="true" />
                            </Link>
                          </div>
                        </>
                      )}
                    </article>

                    <article>
                      <div>
                        <Disc3Icon aria-hidden="true" />
                        <p className="console-label">
                          {serverAccount?.account.isStaff
                            ? 'ALL INBOX SUBMISSIONS (STAFF VIEW)'
                            : 'YOUR LABEL & ACADEMY SUBMISSIONS'}
                        </p>
                      </div>
                      {submissions.length > 0 ? (
                        <>
                          <h2>{submissions.length} recorded submission(s)</h2>
                          <ul className="student-record-list">
                            {submissions.map((sub) => (
                              <li key={sub.id} className="student-record-row">
                                <div className="student-record-row__main">
                                  <strong>
                                    {sub.category.toUpperCase()} · {sub.service ?? 'Enquiry'}
                                  </strong>
                                  <span>
                                    {sub.name} · Status: {sub.status}
                                  </span>
                                </div>
                                <div className="student-record-row__meta">
                                  <span>{formatDate(sub.created_at)}</span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </>
                      ) : (
                        <>
                          <h2>No linked submissions found</h2>
                          <p>
                            Demo submissions, booking requests, and Academy intake records submitted
                            with your verified email appear here.
                          </p>
                          <div className="flex flex-wrap gap-4">
                            <Link className="section-link" to="/label#label-enquiry">
                              Submit a label demo <ArrowRightIcon aria-hidden="true" />
                            </Link>
                            <Link className="section-link" to="/apply">
                              Apply to Academy <ArrowRightIcon aria-hidden="true" />
                            </Link>
                          </div>
                        </>
                      )}
                    </article>

                    {session && (invoices.length > 0 || orders.length > 0) && (
                      <article>
                        <div>
                          <ReceiptIcon aria-hidden="true" />
                          <p className="console-label">INVOICES &amp; STORE ORDERS</p>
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
                        <strong>Need invoice or order assistance?</strong>
                        <p>
                          Send your enrolled email and payment reference through the structured
                          enquiry route. Never send card numbers.
                        </p>
                      </div>
                      <Link to="/enquire?category=accounts&service=receipt-invoice">
                        Ask Accounts <ArrowRightIcon aria-hidden="true" />
                      </Link>
                    </article>
                  </div>
                </div>
              )}

              {activeTab === 'academy' && (
                <div className="division-card-grid mt-6">
                  <article className="division-card">
                    <div className="division-card__meta">
                      <GraduationCapIcon aria-hidden="true" />
                      <span>Academy Intake &amp; Progress</span>
                    </div>
                    <h3>Your learning workspace</h3>
                    <dl className="academy-summary-facts">
                      <div>
                        <dt>Intake application</dt>
                        <dd>
                          {academySnapshot.submittedApplication
                            ? `${academySnapshot.submittedApplication.referenceId} (${academySnapshot.submittedApplication.enrolmentStatus})`
                            : 'Not submitted in this browser'}
                        </dd>
                      </div>
                      <div>
                        <dt>DAW Simulator labs</dt>
                        <dd className="tabular-nums">
                          {academySnapshot.completedExerciseIds.length} / 3 completed
                        </dd>
                      </div>
                      <div>
                        <dt>Practice log</dt>
                        <dd className="tabular-nums">
                          {academySnapshot.attendanceCount} session(s) ·{' '}
                          {academySnapshot.practiceMinutes} min
                        </dd>
                      </div>
                    </dl>
                    <div className="division-card__actions">
                      <Link to="/academy/dashboard" className="button button-primary">
                        Open Student Course Dashboard <ArrowRightIcon aria-hidden="true" />
                      </Link>
                      <Link to="/apply" className="button button-quiet">
                        Student Application
                      </Link>
                      <Link to="/apply?tab=simulator" className="button button-quiet">
                        <SlidersHorizontalIcon aria-hidden="true" />
                        <span>Launch DAW Simulator</span>
                      </Link>
                    </div>
                  </article>

                  <article className="division-card">
                    <div className="division-card__meta">
                      <ShieldCheckIcon aria-hidden="true" />
                      <span>Verification Governance</span>
                    </div>
                    <h3>Certificates &amp; Student Offer honesty</h3>
                    <p>
                      Official student confirmation letters and completion certificates are never
                      auto-generated on this dashboard. They are issued only after authentic cohort
                      enrolment verification and completed assessments.
                    </p>
                    <div className="division-card__actions">
                      <Link to="/apply?tab=governance" className="button button-quiet">
                        Open Offer &amp; Governance Tracker
                      </Link>
                      <Link to="/academy" className="button button-quiet">
                        Review Academy Curriculum
                      </Link>
                    </div>
                  </article>
                </div>
              )}

              {activeTab === 'workspace' && (
                <div className="mt-6">
                  <GoogleDriveVault />
                  <GmailInboxDesk />
                </div>
              )}

              {activeTab === 'audit' && (
                <div className="division-subpanel mt-6">
                  <div className="division-subpanel__head">
                    <div>
                      <p className="console-label">TECHNICAL &amp; SECURITY TRANSPARENCY</p>
                      <h3>Lukulu Recordings platform status matrix</h3>
                    </div>
                    <span className="text-xs text-text-muted">
                      {serverAccount?.account.isStaff
                        ? 'Verified staff account'
                        : 'Public classification view (staff records remain restricted)'}
                    </span>
                  </div>

                  <div className="audit-matrix-wrap">
                    <table className="audit-matrix-table">
                      <thead>
                        <tr>
                          <th>Capability</th>
                          <th>Status</th>
                          <th>Verification Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        {PLATFORM_AUDIT_MATRIX.map((row) => (
                          <tr key={row.area}>
                            <td>
                              <strong>{row.area}</strong>
                            </td>
                            <td>
                              <span
                                className={`audit-badge audit-badge--${row.status
                                  .toLowerCase()
                                  .replace(/\s+/g, '-')}`}
                              >
                                {row.status}
                              </span>
                            </td>
                            <td>{row.summary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="academy-governance-alert mt-6">
                    <ShieldAlertIcon aria-hidden="true" />
                    <div>
                      <strong>Separate internal systems remain outside public navigation</strong>
                      <p>
                        Lukulu HQ / Label Office internal administration and Nasto AI Studio remain
                        separate internal workspaces and are intentionally excluded from public
                        customer navigation.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}

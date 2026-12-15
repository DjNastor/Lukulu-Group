import { useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowRightIcon,
  BookOpenCheckIcon,
  CalendarCheck2Icon,
  CheckCircle2Icon,
  CloudIcon,
  DownloadIcon,
  EyeIcon,
  FolderKanbanIcon,
  GraduationCapIcon,
  LayersIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
  SlidersHorizontalIcon,
  UserCheckIcon,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DocumentTitle } from '../components/DocumentTitle';
import { Footer } from '../components/Footer';
import { DashboardAssignmentsSessionsPanel } from '../components/academy/DashboardAssignmentsSessionsPanel';
import { DashboardCurriculumPanel } from '../components/academy/DashboardCurriculumPanel';
import { DashboardEnrollmentPanel } from '../components/academy/DashboardEnrollmentPanel';
import { initGoogleDriveAuth } from '../lib/googleDrive';
import { supabase } from '../lib/supabase';
import {
  PROGRAMME_TRACKS,
  type PaymentPlanId,
  type ProgrammeTrackId,
} from '../utils/academyLogic';
import {
  ACADEMY_WORKSPACE_STORAGE_KEY,
  computeOverallDashboardMetrics,
  computeTrackProgress,
  createDefaultDashboardState,
  createSampleStudentPreviewState,
  deriveEnrollmentStatusBanner,
  normalizeDashboardState,
  type AcademyDashboardState,
  type LiveSessionEntry,
  type LiveSessionStatus,
  type ModuleProgressStatus,
} from '../utils/academyDashboardLogic';

type DashboardTab = 'overview' | 'courses' | 'enrollment' | 'assignments' | 'resources';

const TABS: Array<{ id: DashboardTab; label: string; icon: typeof LayersIcon }> = [
  { id: 'overview', label: '01. Overview', icon: LayersIcon },
  { id: 'courses', label: '02. Courses & Modules', icon: BookOpenCheckIcon },
  { id: 'enrollment', label: '03. Enrollment & Tuition', icon: UserCheckIcon },
  { id: 'assignments', label: '04. Assignments & Sessions', icon: CalendarCheck2Icon },
  { id: 'resources', label: '05. Resources & Sync', icon: FolderKanbanIcon },
];

function readWorkspaceState(): AcademyDashboardState {
  if (typeof window === 'undefined') return createDefaultDashboardState();
  try {
    const raw = window.localStorage.getItem(ACADEMY_WORKSPACE_STORAGE_KEY);
    if (!raw) return createDefaultDashboardState();
    return normalizeDashboardState(JSON.parse(raw));
  } catch {
    return createDefaultDashboardState();
  }
}

export function AcademyDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('section') as DashboardTab | null;
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    initialParam && TABS.some((t) => t.id === initialParam) ? initialParam : 'overview',
  );

  const [state, setState] = useState<AcademyDashboardState>(() => readWorkspaceState());
  const [session, setSession] = useState<Session | null>(null);
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [verifiedMembership, setVerifiedMembership] = useState<{
    item_id: string;
    status: string;
  } | null>(null);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const hydratedFromServer = useRef(false);

  const selectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    if (tab === 'overview') setSearchParams({}, { replace: true });
    else setSearchParams({ section: tab }, { replace: true });
  };

  useEffect(() => {
    const unsubscribeGoogle = initGoogleDriveAuth(
      (user) => setGoogleUser(user),
      () => setGoogleUser(null),
    );
    if (!supabase) {
      return () => unsubscribeGoogle();
    }
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
      unsubscribeGoogle();
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ACADEMY_WORKSPACE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  useEffect(() => {
    if (!session?.user?.id || !supabase) {
      setVerifiedMembership(null);
      return;
    }
    let active = true;
    void supabase
      .from('memberships')
      .select('item_id, status')
      .eq('user_id', session.user.id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        const row = data[0] as { item_id: string; status: string };
        setVerifiedMembership(row);
      });
    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session && !googleUser) {
      setSyncStatus('local');
      hydratedFromServer.current = false;
      return;
    }

    let active = true;
    async function loadServerDashboard() {
      try {
        const fbToken = googleUser ? await googleUser.getIdToken().catch(() => null) : null;
        const token = session?.access_token || fbToken;
        if (!token) return;
        setSyncStatus('syncing');
        const response = await fetch('/api/academy-dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok || !active) {
          setSyncStatus('error');
          return;
        }
        const payload = (await response.json()) as {
          dashboard?: Partial<AcademyDashboardState> | null;
          latestApplication?: AcademyDashboardState['submittedApplication'];
        };
        if (!active) return;

        if (payload.dashboard || payload.latestApplication) {
          setState((prev) =>
            normalizeDashboardState({
              ...prev,
              ...(payload.dashboard ?? {}),
              submittedApplication: payload.latestApplication ?? prev.submittedApplication,
              isSamplePreview: false,
            }),
          );
        }
        hydratedFromServer.current = true;
        setSyncStatus('synced');
      } catch {
        if (active) setSyncStatus('error');
      }
    }

    void loadServerDashboard();
    return () => {
      active = false;
    };
  }, [session, googleUser]);

  useEffect(() => {
    if ((!session && !googleUser) || state.isSamplePreview || !hydratedFromServer.current) return;

    const timer = window.setTimeout(async () => {
      try {
        const fbToken = googleUser ? await googleUser.getIdToken().catch(() => null) : null;
        const token = session?.access_token || fbToken;
        if (!token) return;
        setSyncStatus('syncing');
        const response = await fetch('/api/academy-dashboard', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            enrolledTracks: state.enrolledTracks,
            selectedPaymentPlan: state.selectedPaymentPlan,
            includeIndividualSessions: state.includeIndividualSessions,
            includeHourlyLessons: state.includeHourlyLessons,
            hourlyLessonsPerMonth: state.hourlyLessonsPerMonth,
            moduleProgress: state.moduleProgress,
            assignmentSubmissions: state.assignmentSubmissions,
            liveSessions: state.liveSessions,
            completedExerciseIds: state.completedExerciseIds,
          }),
        });
        setSyncStatus(response.ok ? 'synced' : 'error');
      } catch {
        setSyncStatus('error');
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [
    session,
    googleUser,
    state.isSamplePreview,
    state.enrolledTracks,
    state.selectedPaymentPlan,
    state.includeIndividualSessions,
    state.includeHourlyLessons,
    state.hourlyLessonsPerMonth,
    state.moduleProgress,
    state.assignmentSubmissions,
    state.liveSessions,
    state.completedExerciseIds,
  ]);

  const metrics = useMemo(() => computeOverallDashboardMetrics(state), [state]);
  const statusBanner = useMemo(
    () =>
      deriveEnrollmentStatusBanner({
        submittedApplication: state.submittedApplication,
        verifiedMembershipItemId: verifiedMembership?.item_id ?? null,
        verifiedMembershipStatus: verifiedMembership?.status ?? null,
        isSamplePreview: state.isSamplePreview,
      }),
    [state.submittedApplication, state.isSamplePreview, verifiedMembership],
  );

  const trackBreakdowns = useMemo(
    () =>
      PROGRAMME_TRACKS.filter((t) => state.enrolledTracks.includes(t.id)).map((track) => ({
        track,
        progress: computeTrackProgress(track.id, state.moduleProgress, state.completedExerciseIds),
      })),
    [state.enrolledTracks, state.moduleProgress, state.completedExerciseIds],
  );

  const handleUpdateModuleProgress = (
    moduleId: string,
    status: ModuleProgressStatus,
    note?: string,
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      isSamplePreview: false,
      updatedAt: now,
      moduleProgress: {
        ...prev.moduleProgress,
        [moduleId]: {
          status,
          note: note !== undefined ? note : prev.moduleProgress[moduleId]?.note ?? '',
          updatedAt: now,
        },
      },
    }));
  };

  const handleSaveEnrollmentPlan = (next: {
    enrolledTracks: ProgrammeTrackId[];
    selectedPaymentPlan: PaymentPlanId;
    includeIndividualSessions: boolean;
    includeHourlyLessons: boolean;
    hourlyLessonsPerMonth: number;
  }) => {
    setState((prev) => ({
      ...prev,
      ...next,
      isSamplePreview: false,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSubmitAssignment = (
    assignmentId: string,
    submissionNote: string,
    projectLink: string,
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      isSamplePreview: false,
      updatedAt: now,
      assignmentSubmissions: {
        ...prev.assignmentSubmissions,
        [assignmentId]: {
          status: 'submitted',
          submissionNote,
          projectLink,
          updatedAt: now,
        },
      },
    }));
  };

  const handleAddLiveSession = (sessionInput: Omit<LiveSessionEntry, 'id'>) => {
    const newEntry: LiveSessionEntry = {
      ...sessionInput,
      id: `ses-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => ({
      ...prev,
      isSamplePreview: false,
      updatedAt: new Date().toISOString(),
      liveSessions: [newEntry, ...prev.liveSessions],
    }));
  };

  const handleCycleSessionStatus = (sessionId: string) => {
    const nextMap: Record<LiveSessionStatus, LiveSessionStatus> = {
      scheduled: 'attended',
      attended: 'completed',
      completed: 'scheduled',
    };
    setState((prev) => ({
      ...prev,
      isSamplePreview: false,
      updatedAt: new Date().toISOString(),
      liveSessions: prev.liveSessions.map((item) =>
        item.id === sessionId ? { ...item, status: nextMap[item.status] } : item,
      ),
    }));
  };

  const handleDeleteSession = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      liveSessions: prev.liveSessions.filter((item) => item.id !== sessionId),
    }));
  };

  const toggleSamplePreview = () => {
    if (state.isSamplePreview) {
      setState(createDefaultDashboardState());
    } else {
      setState(createSampleStudentPreviewState());
    }
  };

  const exportProgressJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lukulu-academy-progress-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const signedInEmail = session?.user.email ?? googleUser?.email ?? null;

  return (
    <>
      <DocumentTitle
        title="Academy Student Dashboard"
        description="Dedicated Lukulu Academy student enrollment, course module tracking, practical assignments, DAW Simulator sync, and live lesson scheduling workspace."
      />

      <section
        className="acad-dash-page signal-section"
        aria-labelledby="academy-dashboard-heading"
      >
        <div className="page-shell">
          <header className="acad-dash-topbar">
            <div>
              <p className="acad-dash-breadcrumb">
                <span>Lukulu Recordings</span>
                <span aria-hidden="true">/</span>
                <Link to="/academy">Academy</Link>
                <span aria-hidden="true">/</span>
                <span>Student Dashboard</span>
              </p>
              <h1 id="academy-dashboard-heading">Student enrollment &amp; course tracker</h1>
            </div>

            <div className="acad-dash-topbar__actions">
              <span className="acad-sync-readout">
                <CloudIcon aria-hidden="true" />
                <span>
                  {syncStatus === 'synced'
                    ? 'Synced to Lukulu account'
                    : syncStatus === 'syncing'
                      ? 'Syncing progress…'
                      : syncStatus === 'error'
                        ? 'Saved locally (retry pending)'
                        : 'Saved in browser workspace'}
                </span>
              </span>

              <button
                type="button"
                className="button button-quiet"
                onClick={toggleSamplePreview}
              >
                <EyeIcon aria-hidden="true" />
                <span>{state.isSamplePreview ? 'Clear sample preview' : 'Load sample preview'}</span>
              </button>

              <Link to="/apply?tab=simulator" className="button button-primary">
                <SlidersHorizontalIcon aria-hidden="true" />
                <span>Open DAW Simulator</span>
              </Link>
            </div>
          </header>

          <section className="acad-kpi-strip" aria-label="Student learning summary metrics">
            <article className="acad-kpi-cell">
              <span>Enrolled pathways</span>
              <strong className="tabular-nums">{metrics.activeTrackCount}</strong>
              <small>Selected Academy tracks</small>
            </article>
            <article className="acad-kpi-cell">
              <span>Module completion</span>
              <strong className="tabular-nums">{metrics.overallPercent}%</strong>
              <small className="tabular-nums">
                {metrics.completedModules} / {metrics.totalEnrolledModules} modules completed
              </small>
            </article>
            <article className="acad-kpi-cell">
              <span>Practical assignments</span>
              <strong className="tabular-nums">
                {metrics.submittedAssignmentsCount} / {metrics.totalTrackAssignments}
              </strong>
              <small className="tabular-nums">
                DAW Simulator: {metrics.dawCompletedCount}/{metrics.dawTotalCount} labs
              </small>
            </article>
            <article className="acad-kpi-cell">
              <span>Study &amp; lesson time</span>
              <strong className="tabular-nums">{metrics.totalHoursFormatted}</strong>
              <small className="tabular-nums">
                {metrics.scheduledSessionsCount} scheduled coaching slot(s)
              </small>
            </article>
          </section>

          <div className="acad-dash-shell">
            <aside className="acad-dash-sidebar" aria-label="Dashboard sections">
              <div className="acad-student-card">
                <div className="acad-student-card__meta">
                  <GraduationCapIcon aria-hidden="true" />
                  <span>{signedInEmail ? 'Signed-in student' : 'Local student workspace'}</span>
                </div>
                <h2>
                  {state.submittedApplication?.fullName ??
                    signedInEmail ??
                    (state.isSamplePreview ? 'Sample Student Preview' : 'Lukulu Learner')}
                </h2>
                <p>{statusBanner.label}</p>
                {!signedInEmail && (
                  <Link to="/student/login?redirect=/academy/dashboard" className="acad-text-action">
                    Sign in to sync across devices <ArrowRightIcon aria-hidden="true" />
                  </Link>
                )}
              </div>

              <nav className="acad-dash-nav" aria-label="Academy workspace views">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      className={`acad-dash-nav__item ${active ? 'is-active' : ''}`}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => selectTab(tab.id)}
                    >
                      <Icon aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            <div className="acad-dash-main">
              {activeTab === 'overview' && (
                <div className="acad-dash-stack">
                  <section className="acad-dash-surface" aria-labelledby="overview-status-heading">
                    <div className="acad-dash-surface__head">
                      <div>
                        <p className="console-label">01. ENROLMENT STANDING</p>
                        <h2 id="overview-status-heading">{statusBanner.label}</h2>
                        <p>{statusBanner.detail}</p>
                      </div>
                      <button
                        type="button"
                        className="button button-quiet"
                        onClick={() => selectTab('enrollment')}
                      >
                        Manage enrolment &amp; plan
                      </button>
                    </div>

                    <dl className="academy-summary-facts">
                      <div>
                        <dt>Selected commercial tier</dt>
                        <dd>{metrics.planSummary.planLabel}</dd>
                      </div>
                      <div>
                        <dt>Official enrolment letter / Student ID</dt>
                        <dd>{statusBanner.officialDocsStatus}</dd>
                      </div>
                      <div>
                        <dt>Account sync</dt>
                        <dd>{signedInEmail ?? 'Browser storage only (sign in optional)'}</dd>
                      </div>
                    </dl>
                  </section>

                  <section className="acad-dash-surface" aria-labelledby="overview-pathways-heading">
                    <div className="acad-dash-surface__head">
                      <div>
                        <p className="console-label">02. ACTIVE COURSE PROGRESS</p>
                        <h2 id="overview-pathways-heading">Your learning pathways</h2>
                      </div>
                      <button
                        type="button"
                        className="button button-primary"
                        onClick={() => selectTab('courses')}
                      >
                        Track lessons &amp; notes <ArrowRightIcon aria-hidden="true" />
                      </button>
                    </div>

                    <div className="acad-track-progress-grid">
                      {trackBreakdowns.map(({ track, progress }) => (
                        <article key={track.id} className="acad-track-progress-item">
                          <div className="acad-track-progress-item__meta">
                            <span>{track.code}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{track.durationWeeks} weeks</span>
                          </div>
                          <h3>{track.title}</h3>
                          <div
                            className="acad-progress-bar"
                            aria-label={`${progress.percentComplete}% complete`}
                          >
                            <span style={{ width: `${progress.percentComplete}%` }} />
                          </div>
                          <div className="acad-track-progress-item__stats tabular-nums">
                            <strong>{progress.percentComplete}% complete</strong>
                            <span>
                              {progress.completedModules} / {progress.totalModules} modules
                            </span>
                          </div>
                          <p className="acad-track-progress-item__next">
                            {progress.nextModule
                              ? `Up next: ${progress.nextModule.code} · ${progress.nextModule.title}`
                              : 'Pathway modules completed'}
                          </p>
                        </article>
                      ))}
                    </div>
                  </section>

                  <section className="acad-dash-surface" aria-labelledby="overview-next-steps-heading">
                    <div className="acad-dash-surface__head">
                      <div>
                        <p className="console-label">03. QUICK WORKSPACE ACTIONS</p>
                        <h2 id="overview-next-steps-heading">Continue where you left off</h2>
                      </div>
                    </div>

                    <div className="acad-quick-actions-grid">
                      <button
                        type="button"
                        className="acad-quick-action-card"
                        onClick={() => selectTab('assignments')}
                      >
                        <CheckCircle2Icon aria-hidden="true" />
                        <strong>Submit practical assignments</strong>
                        <span>
                          Record bounce summaries, Drive project links, and 1-on-1 coaching sessions.
                        </span>
                      </button>

                      <Link to="/apply" className="acad-quick-action-card">
                        <UserCheckIcon aria-hidden="true" />
                        <strong>Complete intake application</strong>
                        <span>
                          Submit personal details, hourly session requests, and truth declaration.
                        </span>
                      </Link>

                      <Link to="/account" className="acad-quick-action-card">
                        <FolderKanbanIcon aria-hidden="true" />
                        <strong>Open My Account &amp; Drive Vault</strong>
                        <span>
                          Manage Stripe billing, invoices, Store orders, and Google Drive stems.
                        </span>
                      </Link>
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'courses' && (
                <DashboardCurriculumPanel
                  enrolledTracks={state.enrolledTracks}
                  moduleProgress={state.moduleProgress}
                  completedExerciseIds={state.completedExerciseIds}
                  onUpdateModuleProgress={handleUpdateModuleProgress}
                />
              )}

              {activeTab === 'enrollment' && (
                <DashboardEnrollmentPanel
                  enrolledTracks={state.enrolledTracks}
                  selectedPaymentPlan={state.selectedPaymentPlan}
                  includeIndividualSessions={state.includeIndividualSessions}
                  includeHourlyLessons={state.includeHourlyLessons}
                  hourlyLessonsPerMonth={state.hourlyLessonsPerMonth}
                  submittedApplication={state.submittedApplication}
                  verifiedMembershipItemId={verifiedMembership?.item_id ?? null}
                  verifiedMembershipStatus={verifiedMembership?.status ?? null}
                  isSamplePreview={state.isSamplePreview}
                  onSaveEnrollmentPlan={handleSaveEnrollmentPlan}
                />
              )}

              {activeTab === 'assignments' && (
                <DashboardAssignmentsSessionsPanel
                  enrolledTracks={state.enrolledTracks}
                  assignmentSubmissions={state.assignmentSubmissions}
                  completedExerciseIds={state.completedExerciseIds}
                  liveSessions={state.liveSessions}
                  onSubmitAssignment={handleSubmitAssignment}
                  onAddLiveSession={handleAddLiveSession}
                  onCycleSessionStatus={handleCycleSessionStatus}
                  onDeleteSession={handleDeleteSession}
                />
              )}

              {activeTab === 'resources' && (
                <div className="acad-dash-stack">
                  <section className="acad-dash-surface" aria-labelledby="resources-tools-heading">
                    <div className="acad-dash-surface__head">
                      <div>
                        <p className="console-label">01. LEARNING TOOLS &amp; WORKSPACE SYNC</p>
                        <h2 id="resources-tools-heading">Connected Lukulu Academy resources</h2>
                        <p>
                          Access interactive DAW drills, export your self-tracked progress report,
                          or open Google Workspace tools inside My Account.
                        </p>
                      </div>
                    </div>

                    <div className="academy-governance-alert">
                      <ShieldAlertIcon aria-hidden="true" />
                      <div>
                        <strong>Entitlement-gated study packs</strong>
                        <p>
                          Paid downloadable sample packs and full video module archives unlock only
                          after verified Stripe webhook confirmation inside your signed-in My Account.
                        </p>
                      </div>
                    </div>

                    <div className="academy-panel__actions">
                      <Link to="/apply?tab=simulator" className="button button-primary">
                        <SlidersHorizontalIcon aria-hidden="true" />
                        <span>Launch DAW Simulator</span>
                      </Link>
                      <Link to="/account" className="button button-quiet">
                        <FolderKanbanIcon aria-hidden="true" />
                        <span>Open Drive Studio Vault &amp; Billing</span>
                      </Link>
                      <button
                        type="button"
                        className="button button-quiet"
                        onClick={exportProgressJson}
                      >
                        <DownloadIcon aria-hidden="true" />
                        <span>Export progress JSON</span>
                      </button>
                      <button
                        type="button"
                        className="button button-quiet"
                        onClick={() => setState(createDefaultDashboardState())}
                      >
                        <RotateCcwIcon aria-hidden="true" />
                        <span>Reset browser workspace</span>
                      </button>
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}

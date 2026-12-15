import { useEffect, useState } from 'react';
import {
  ArrowLeftIcon,
  BookOpenCheckIcon,
  GraduationCapIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UserCircle2Icon,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DawSimulator } from '../components/DawSimulator';
import { DocumentTitle } from '../components/DocumentTitle';
import { Footer } from '../components/Footer';
import { OfferGovernanceConsole } from '../components/OfferGovernanceConsole';
import { PageHero } from '../components/PageHero';
import { StudentApplicationForm } from '../components/StudentApplicationForm';
import {
  INITIAL_EVIDENCE_ITEMS,
  INITIAL_PHASE_TASKS,
  type AttendanceLogEntry,
  type EvidenceItem,
  type EvidenceStatus,
  type PhaseTask,
  type StudentApplicationRecord,
} from '../utils/academyLogic';

type WorkspaceTab = 'application' | 'simulator' | 'governance';

const STORAGE_KEY = 'lukulu_academy_workspace_v1';

interface WorkspacePersistedState {
  submittedApplication: StudentApplicationRecord | null;
  attendanceLog: AttendanceLogEntry[];
  completedExerciseIds: string[];
  phaseTasks: PhaseTask[];
  evidenceItems: EvidenceItem[];
}

function loadInitialState(): WorkspacePersistedState {
  const defaults: WorkspacePersistedState = {
    submittedApplication: null,
    attendanceLog: [],
    completedExerciseIds: [],
    phaseTasks: INITIAL_PHASE_TASKS,
    evidenceItems: INITIAL_EVIDENCE_ITEMS,
  };

  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<WorkspacePersistedState>;
    return {
      submittedApplication: parsed.submittedApplication ?? null,
      attendanceLog: Array.isArray(parsed.attendanceLog) ? parsed.attendanceLog : [],
      completedExerciseIds: Array.isArray(parsed.completedExerciseIds)
        ? parsed.completedExerciseIds
        : [],
      phaseTasks: Array.isArray(parsed.phaseTasks) && parsed.phaseTasks.length > 0
        ? parsed.phaseTasks
        : INITIAL_PHASE_TASKS,
      evidenceItems: Array.isArray(parsed.evidenceItems) && parsed.evidenceItems.length > 0
        ? parsed.evidenceItems
        : INITIAL_EVIDENCE_ITEMS,
    };
  } catch {
    return defaults;
  }
}

export function AcademyApplicationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialTab: WorkspaceTab =
    tabParam === 'simulator' || tabParam === 'governance' ? tabParam : 'application';

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [state, setState] = useState<WorkspacePersistedState>(() => loadInitialState());

  useEffect(() => {
    if (tabParam === 'simulator' || tabParam === 'governance' || tabParam === 'application') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const selectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    if (tab === 'application') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const handleApplicationSubmitted = (record: StudentApplicationRecord) => {
    setState((prev) => ({
      ...prev,
      submittedApplication: record,
      attendanceLog:
        prev.attendanceLog.length > 0
          ? prev.attendanceLog
          : [
              {
                id: `att-${Date.now()}`,
                date: new Date().toISOString().slice(0, 10),
                activity: 'Student intake application submitted',
                module: 'Lukulu Academy Admissions',
                status: 'completed',
                minutes: 15,
              },
            ],
    }));
  };

  const handleResetApplication = () => {
    setState((prev) => ({
      ...prev,
      submittedApplication: null,
    }));
  };

  const handleAddAttendance = (entry: Omit<AttendanceLogEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      attendanceLog: [
        {
          ...entry,
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
        ...prev.attendanceLog,
      ],
    }));
  };

  const handleCompleteExercise = (exerciseId: string, exerciseTitle: string) => {
    setState((prev) => {
      const alreadyCompleted = prev.completedExerciseIds.includes(exerciseId);
      return {
        ...prev,
        completedExerciseIds: alreadyCompleted
          ? prev.completedExerciseIds
          : [...prev.completedExerciseIds, exerciseId],
        attendanceLog: [
          {
            id: `att-${Date.now()}`,
            date: new Date().toISOString().slice(0, 10),
            activity: `Completed ${exerciseTitle}`,
            module: 'DAW Simulator Lab',
            status: 'completed',
            minutes: 25,
          },
          ...prev.attendanceLog,
        ],
      };
    });
  };

  const handleTogglePhaseTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      phaseTasks: prev.phaseTasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task,
      ),
    }));
  };

  const handleUpdateEvidenceStatus = (evidenceId: string, status: EvidenceStatus) => {
    setState((prev) => ({
      ...prev,
      evidenceItems: prev.evidenceItems.map((item) =>
        item.id === evidenceId ? { ...item, status } : item,
      ),
    }));
  };

  const handleResetTracker = () => {
    setState((prev) => ({
      ...prev,
      phaseTasks: INITIAL_PHASE_TASKS,
      evidenceItems: INITIAL_EVIDENCE_ITEMS,
    }));
  };

  return (
    <>
      <DocumentTitle
        title="Academy Intake & DAW Lab"
        description="Apply to Lukulu Academy, test interactive DAW Simulator exercises, and track genuine Google AI Student Offer verification governance."
      />
      <PageHero
        compact
        eyebrow="Lukulu Recordings · Academy"
        title="Student application & DAW lab"
        description="Apply for FL Studio, Music Business, and Production Theory programmes, complete browser DAW Simulator exercises, and track student verification governance."
        aside={
          <div className="page-hero__route-note">
            <GraduationCapIcon aria-hidden="true" />
            <p className="console-label">PROGRAMME STATUS</p>
            <strong>Planning &amp; intake preparation</strong>
            <span>
              Genuine records only. No fabricated student IDs or enrolment letters are generated.
            </span>
          </div>
        }
      />

      <section className="academy-apply-page signal-section section-pad" aria-label="Academy application workspace">
        <div className="page-shell">
          <div className="division-subpanel mb-4 flex flex-wrap items-center justify-between gap-3">
            <Link to="/academy" className="section-link">
              <ArrowLeftIcon aria-hidden="true" /> Back to Academy overview
            </Link>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/academy/dashboard" className="section-link">
                <GraduationCapIcon aria-hidden="true" /> Open Student Dashboard
              </Link>
              <Link to="/account" className="section-link">
                <UserCircle2Icon aria-hidden="true" /> View My Account
              </Link>
            </div>
          </div>

          <div className="academy-workspace-tabs" role="tablist" aria-label="Academy workspace sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'application'}
              className={`academy-workspace-tab ${activeTab === 'application' ? 'is-active' : ''}`}
              onClick={() => selectTab('application')}
            >
              <BookOpenCheckIcon aria-hidden="true" />
              <span>01. Student Application</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'simulator'}
              className={`academy-workspace-tab ${activeTab === 'simulator' ? 'is-active' : ''}`}
              onClick={() => selectTab('simulator')}
            >
              <SlidersHorizontalIcon aria-hidden="true" />
              <span>02. DAW Simulator</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'governance'}
              className={`academy-workspace-tab ${activeTab === 'governance' ? 'is-active' : ''}`}
              onClick={() => selectTab('governance')}
            >
              <ShieldCheckIcon aria-hidden="true" />
              <span>03. Offer &amp; Governance</span>
            </button>
          </div>

          <div className="academy-workspace-panel">
            {activeTab === 'application' && (
              <StudentApplicationForm
                submittedApplication={state.submittedApplication}
                attendanceLog={state.attendanceLog}
                completedExerciseIds={state.completedExerciseIds}
                onApplicationSubmitted={handleApplicationSubmitted}
                onResetApplication={handleResetApplication}
                onAddAttendanceEntry={handleAddAttendance}
                onOpenDawSimulator={() => selectTab('simulator')}
                onOpenGovernance={() => selectTab('governance')}
              />
            )}

            {activeTab === 'simulator' && (
              <DawSimulator
                completedExerciseIds={state.completedExerciseIds}
                onCompleteExercise={handleCompleteExercise}
              />
            )}

            {activeTab === 'governance' && (
              <OfferGovernanceConsole
                phaseTasks={state.phaseTasks}
                evidenceItems={state.evidenceItems}
                hasSubmittedApplication={Boolean(state.submittedApplication)}
                onTogglePhaseTask={handleTogglePhaseTask}
                onUpdateEvidenceStatus={handleUpdateEvidenceStatus}
                onResetTracker={handleResetTracker}
              />
            )}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}

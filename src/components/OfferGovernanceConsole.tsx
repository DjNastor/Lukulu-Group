import { useMemo, useState } from 'react';
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  FileCheck2Icon,
  ShieldCheckIcon,
} from 'lucide-react';
import {
  evaluateOfferReadiness,
  GOVERNANCE_LEDGER,
  summarizeGovernanceCounts,
  type EvidenceItem,
  type EvidenceStatus,
  type GovernanceClassification,
  type PhaseTask,
} from '../utils/academyLogic';

interface OfferGovernanceConsoleProps {
  phaseTasks: PhaseTask[];
  evidenceItems: EvidenceItem[];
  hasSubmittedApplication: boolean;
  onTogglePhaseTask: (taskId: string) => void;
  onUpdateEvidenceStatus: (evidenceId: string, status: EvidenceStatus) => void;
  onResetTracker: () => void;
}

const CLASSIFICATION_LABELS: Record<GovernanceClassification, string> = {
  confirmed_fact: 'Confirmed fact',
  proposed_programme: 'Proposed programme',
  actual_enrolment: 'Actual enrolment',
  outstanding_document: 'Outstanding document',
  verification_decision: 'Verification decision',
};

const EVIDENCE_STATUS_OPTIONS: Array<{ value: EvidenceStatus; label: string }> = [
  { value: 'outstanding', label: 'Outstanding — not obtained' },
  { value: 'requested', label: 'Requested from institution' },
  { value: 'obtained_authentic', label: 'Obtained — authentic document' },
  { value: 'submitted', label: 'Submitted to provider' },
];

export function OfferGovernanceConsole({
  phaseTasks,
  evidenceItems,
  hasSubmittedApplication,
  onTogglePhaseTask,
  onUpdateEvidenceStatus,
  onResetTracker,
}: OfferGovernanceConsoleProps) {
  const [ledgerFilter, setLedgerFilter] = useState<'all' | GovernanceClassification>('all');

  const readiness = useMemo(
    () => evaluateOfferReadiness(phaseTasks, evidenceItems, hasSubmittedApplication),
    [phaseTasks, evidenceItems, hasSubmittedApplication],
  );

  const counts = useMemo(() => summarizeGovernanceCounts(GOVERNANCE_LEDGER), []);

  const filteredLedger = useMemo(
    () =>
      ledgerFilter === 'all'
        ? GOVERNANCE_LEDGER
        : GOVERNANCE_LEDGER.filter((item) => item.classification === ledgerFilter),
    [ledgerFilter],
  );

  const phases = [1, 2, 3, 4] as const;

  return (
    <div className="governance-stack">
      <div className="academy-panel">
        <div className="academy-panel__head">
          <div>
            <p className="console-label">GOOGLE AI STUDENT OFFER · GOVERNANCE &amp; ELIGIBILITY</p>
            <h2>Honest readiness &amp; verification tracker</h2>
            <p>
              Track Phase 1–4 progress, verify MTN Skills Academy and Lukulu Academy evidence
              strictly against authentic documentation rules, and separate confirmed facts from
              proposed plans.
            </p>
          </div>
          <button type="button" className="button button-quiet" onClick={onResetTracker}>
            Reset tracker
          </button>
        </div>

        <div className="governance-readiness-banner" role="status">
          <AlertTriangleIcon aria-hidden="true" />
          <div>
            <strong>Current Offer Status: {readiness.statusLabel}</strong>
            <p>
              Planning a course or creating a student portal does not automatically establish
              eligibility for a student discount. Only authentic supporting documents accepted by
              Google or its verification provider may be submitted.
            </p>
          </div>
        </div>

        <div className="governance-kpi-strip tabular-nums">
          <div>
            <span>Phase tasks complete</span>
            <strong>
              {readiness.completedTasks} / {readiness.totalTasks}
            </strong>
          </div>
          <div>
            <span>Authentic evidence on file</span>
            <strong>{readiness.authenticDocumentsCount}</strong>
          </div>
          <div>
            <span>Documents outstanding</span>
            <strong>{readiness.outstandingDocumentsCount}</strong>
          </div>
          <div>
            <span>Confirmed facts tracked</span>
            <strong>{counts.confirmedFacts}</strong>
          </div>
        </div>

        {readiness.blockers.length > 0 && (
          <div className="governance-blockers">
            <h3>Active verification blockers</h3>
            <ul>
              {readiness.blockers.map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="academy-panel">
        <div className="academy-panel__head">
          <div>
            <p className="console-label">SECTION 08 · FACT VS. PROPOSAL GOVERNANCE</p>
            <h2>Verified status ledger</h2>
          </div>
          <div className="drive-vault__filters" role="group" aria-label="Filter governance ledger">
            <button
              type="button"
              className={`drive-vault__filter ${ledgerFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setLedgerFilter('all')}
            >
              All records
            </button>
            {(['confirmed_fact', 'proposed_programme', 'actual_enrolment', 'verification_decision'] as const).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  className={`drive-vault__filter ${ledgerFilter === key ? 'is-active' : ''}`}
                  onClick={() => setLedgerFilter(key)}
                >
                  {CLASSIFICATION_LABELS[key]}
                </button>
              ),
            )}
          </div>
        </div>

        <ul className="governance-ledger-list">
          {filteredLedger.map((item) => (
            <li key={item.id}>
              <div className="governance-ledger-list__meta">
                <span>{CLASSIFICATION_LABELS[item.classification]}</span>
                <span aria-hidden="true">·</span>
                <span>Lukulu Governance Record</span>
              </div>
              <strong>{item.statement}</strong>
              <p>{item.detail}</p>
              {item.url && (
                <a href={item.url} target="_blank" rel="noreferrer">
                  <ExternalLinkIcon aria-hidden="true" />
                  <span>Open MTN AI Basics reference</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="governance-split-grid">
        <section className="academy-panel" aria-labelledby="phases-heading">
          <div className="academy-panel__head">
            <div>
              <p className="console-label">SECTION 06 · IMPLEMENTATION PHASES</p>
              <h2 id="phases-heading">Phase 1–4 execution checklist</h2>
            </div>
          </div>

          <div className="governance-phases">
            {phases.map((phaseNum) => {
              const tasks = phaseTasks.filter((t) => t.phase === phaseNum);
              const doneCount = tasks.filter((t) => t.completed).length;
              return (
                <div key={phaseNum} className="governance-phase-block">
                  <div className="governance-phase-block__head">
                    <h3>{tasks[0]?.phaseTitle}</h3>
                    <span className="tabular-nums">
                      {doneCount} / {tasks.length} complete
                    </span>
                  </div>
                  <ul>
                    {tasks.map((task) => (
                      <li key={task.id}>
                        <label className="academy-checkbox-row">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => onTogglePhaseTask(task.id)}
                          />
                          <span>{task.label}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section className="academy-panel" aria-labelledby="evidence-heading">
          <div className="academy-panel__head">
            <div>
              <p className="console-label">SECTION 05 · AUTHENTIC EVIDENCE LOG</p>
              <h2 id="evidence-heading">Supporting documentation status</h2>
            </div>
          </div>

          <div className="academy-governance-alert">
            <ShieldCheckIcon aria-hidden="true" />
            <div>
              <strong>Strict integrity policy</strong>
              <p>
                No fabricated student cards, certificates, registration numbers, or enrolment
                letters may be created or uploaded.
              </p>
            </div>
          </div>

          <ul className="governance-evidence-list">
            {evidenceItems.map((item) => (
              <li key={item.id}>
                <div className="governance-evidence-list__top">
                  <div>
                    <div className="governance-ledger-list__meta">
                      <span>{item.source}</span>
                      <span aria-hidden="true">·</span>
                      <span>{CLASSIFICATION_LABELS[item.classification]}</span>
                    </div>
                    <strong>{item.title}</strong>
                    <p>{item.notes}</p>
                    {item.url && (
                      <a href={item.url} target="_blank" rel="noreferrer">
                        <ExternalLinkIcon aria-hidden="true" />
                        <span>Verify platform URL</span>
                      </a>
                    )}
                  </div>
                  <div className="governance-evidence-list__control">
                    <label>
                      <span className="sr-only">Status for {item.title}</span>
                      <select
                        value={item.status}
                        onChange={(e) =>
                          onUpdateEvidenceStatus(item.id, e.target.value as EvidenceStatus)
                        }
                      >
                        {EVIDENCE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <span className="governance-status-text">
                      {item.status === 'obtained_authentic' || item.status === 'submitted' ? (
                        <>
                          <FileCheck2Icon aria-hidden="true" /> Authentic on record
                        </>
                      ) : (
                        <>
                          <CheckCircle2Icon aria-hidden="true" /> Pending verification
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

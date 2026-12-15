import { useState, type FormEvent } from 'react';
import {
  AlertCircleIcon,
  BookOpenCheckIcon,
  CalendarCheck2Icon,
  CheckCircle2Icon,
  Clock3Icon,
  FileCheck2Icon,
  FileWarningIcon,
  LoaderCircleIcon,
  PlusIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
  UserCheckIcon,
} from 'lucide-react';
import { getAuth } from 'firebase/auth';
import { supabase } from '../lib/supabase';
import {
  calculateProgrammePlan,
  HOURLY_LESSON_RATE_ZAR,
  PAYMENT_PLANS,
  PROGRAMME_TRACKS,
  SOUTH_AFRICAN_PROVINCES,
  validateStudentApplication,
  type AttendanceLogEntry,
  type PaymentPlanId,
  type ProgrammeTrackId,
  type StudentApplicationInput,
  type StudentApplicationRecord,
} from '../utils/academyLogic';

interface StudentApplicationFormProps {
  submittedApplication: StudentApplicationRecord | null;
  attendanceLog: AttendanceLogEntry[];
  completedExerciseIds: string[];
  onApplicationSubmitted: (record: StudentApplicationRecord) => void;
  onResetApplication: () => void;
  onAddAttendanceEntry: (entry: Omit<AttendanceLogEntry, 'id'>) => void;
  onOpenDawSimulator: () => void;
  onOpenGovernance: () => void;
}

const DEFAULT_FORM: StudentApplicationInput = {
  fullName: '',
  email: '',
  phone: '',
  province: 'Gauteng',
  experienceLevel: 'beginner',
  selectedTracks: ['fl-studio', 'production-theory'],
  paymentPlan: 'pro-349',
  includeIndividualSessions: false,
  includeHourlyLessons: false,
  hourlyLessonsPerMonth: 2,
  learningGoal: '',
  truthDeclarationAccepted: false,
};

export function StudentApplicationForm({
  submittedApplication,
  attendanceLog,
  completedExerciseIds,
  onApplicationSubmitted,
  onResetApplication,
  onAddAttendanceEntry,
  onOpenDawSimulator,
  onOpenGovernance,
}: StudentApplicationFormProps) {
  const [form, setForm] = useState<StudentApplicationInput>(DEFAULT_FORM);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof StudentApplicationInput, string>>
  >({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [logActivity, setLogActivity] = useState('FL Studio pattern practice');
  const [logMinutes, setLogMinutes] = useState(45);

  const planSummary = calculateProgrammePlan(form);

  const toggleTrack = (trackId: ProgrammeTrackId) => {
    setFieldErrors((prev) => ({ ...prev, selectedTracks: undefined }));
    setForm((prev) => {
      const exists = prev.selectedTracks.includes(trackId);
      return {
        ...prev,
        selectedTracks: exists
          ? prev.selectedTracks.filter((id) => id !== trackId)
          : [...prev.selectedTracks, trackId],
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setSubmitError(null);

    const validation = validateStudentApplication(form);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
        const fbToken = await getAuth().currentUser?.getIdToken().catch(() => null);
        const token = data.session?.access_token || fbToken;
        if (token) headers.Authorization = `Bearer ${token}`;
      } catch {
        // Optional auth enrichment on application submit
      }

      const response = await fetch('/api/applications', {
        method: 'POST',
        headers,
        body: JSON.stringify(form),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        application?: StudentApplicationRecord;
        error?: string;
      };

      if (response.ok && payload.application) {
        onApplicationSubmitted(payload.application);
        return;
      }

      if (response.status >= 400 && response.status < 500) {
        setSubmitError(payload.error || 'Please review your application fields and try again.');
        return;
      }

      throw new Error(payload.error || 'Server unavailable');
    } catch {
      const fallbackRecord: StudentApplicationRecord = {
        ...form,
        referenceId: `LAR-APP-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-LOCAL`,
        submittedAt: new Date().toISOString(),
        enrolmentStatus: 'programme_in_planning',
        paymentStatus: form.paymentPlan === 'free-intro' ? 'not_applicable' : 'not_billed',
        officialDocumentStatus: 'not_issued',
        storageMode: 'local',
      };
      onApplicationSubmitted(fallbackRecord);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogAttendance = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!logActivity.trim()) return;
    onAddAttendanceEntry({
      date: new Date().toISOString().slice(0, 10),
      activity: logActivity.trim(),
      module: 'Self-paced studio practice',
      status: 'completed',
      minutes: Math.max(5, Math.min(360, Number(logMinutes) || 30)),
    });
    setLogActivity('');
  };

  if (submittedApplication) {
    const submittedPlan = calculateProgrammePlan(submittedApplication);
    const totalMinutes = attendanceLog.reduce((sum, item) => sum + item.minutes, 0);

    return (
      <div className="academy-workspace-grid">
        <div className="academy-panel">
          <div className="academy-panel__head">
            <div>
              <p className="console-label">APPLICATION RECORD · {submittedApplication.referenceId}</p>
              <h2>Application submitted for review</h2>
              <p>
                Recorded on{' '}
                <span className="tabular-nums">
                  {new Date(submittedApplication.submittedAt).toLocaleDateString('en-ZA', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>{' '}
                · Storage: {submittedApplication.storageMode === 'server' ? 'Server record' : 'Browser record'}
              </p>
            </div>
            <button
              type="button"
              className="button button-quiet"
              onClick={onResetApplication}
            >
              <RotateCcwIcon aria-hidden="true" />
              <span>Start new application</span>
            </button>
          </div>

          <div className="academy-governance-alert" role="status">
            <ShieldAlertIcon aria-hidden="true" />
            <div>
              <strong>Authentic status notice — programme in planning</strong>
              <p>
                This submission records your Lukulu Academy application request. It is{' '}
                <strong>not</strong> an official enrolment certificate, student ID, or proof of
                student status for third-party verification.
              </p>
            </div>
          </div>

          <dl className="academy-summary-facts">
            <div>
              <dt>Applicant</dt>
              <dd>{submittedApplication.fullName}</dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>{submittedApplication.email} · {submittedApplication.phone}</dd>
            </div>
            <div>
              <dt>Location &amp; level</dt>
              <dd>{submittedApplication.province} · {submittedApplication.experienceLevel}</dd>
            </div>
            <div>
              <dt>Enrolment status</dt>
              <dd>Pending review (Programme in planning)</dd>
            </div>
            <div>
              <dt>Selected tracks</dt>
              <dd>
                {PROGRAMME_TRACKS.filter((t) =>
                  submittedApplication.selectedTracks.includes(t.id),
                )
                  .map((t) => t.title)
                  .join(' · ')}
              </dd>
            </div>
            <div>
              <dt>Payment record</dt>
              <dd className="tabular-nums">
                {submittedPlan.planLabel} ·{' '}
                {submittedApplication.paymentPlan === 'proposed-10k-3month'
                  ? `Proposed R${submittedPlan.baseMonthlyZar.toLocaleString('en-ZA')} (3 months)`
                  : `Estimated R${submittedPlan.estimatedTotalMonthlyZar}/mo`}{' '}
                · {submittedApplication.paymentStatus.replace('_', ' ')}
              </dd>
            </div>
          </dl>

          <div className="academy-doc-checklist">
            <h3>Authentic enrolment confirmation &amp; document status</h3>
            <ul>
              <li>
                <FileCheck2Icon aria-hidden="true" />
                <div>
                  <strong>Application receipt ({submittedApplication.referenceId})</strong>
                  <span>Issued · Internal intake acknowledgement only</span>
                </div>
              </li>
              <li>
                <FileWarningIcon aria-hidden="true" />
                <div>
                  <strong>Official enrolment confirmation letter</strong>
                  <span>Not issued · Issued only after formal intake approval &amp; active cohort start</span>
                </div>
              </li>
              <li>
                <FileWarningIcon aria-hidden="true" />
                <div>
                  <strong>Institution-issued student ID</strong>
                  <span>Not issued · No fabricated student numbers or cards are generated</span>
                </div>
              </li>
            </ul>
          </div>

          <div className="academy-panel__actions">
            <button type="button" className="button button-primary" onClick={onOpenDawSimulator}>
              <BookOpenCheckIcon aria-hidden="true" />
              <span>Open DAW simulator exercises</span>
            </button>
            <button type="button" className="button button-quiet" onClick={onOpenGovernance}>
              <ShieldAlertIcon aria-hidden="true" />
              <span>Check Google AI Student Offer tracker</span>
            </button>
          </div>
        </div>

        <aside className="academy-panel">
          <div className="academy-panel__head">
            <div>
              <p className="console-label">ATTENDANCE &amp; PROGRESS</p>
              <h2>Participation log</h2>
            </div>
          </div>

          <div className="academy-metrics-row">
            <div>
              <span className="tabular-nums">{attendanceLog.length}</span>
              <small>Logged sessions</small>
            </div>
            <div>
              <span className="tabular-nums">{completedExerciseIds.length} / 3</span>
              <small>DAW exercises</small>
            </div>
            <div>
              <span className="tabular-nums">{totalMinutes} min</span>
              <small>Practice time</small>
            </div>
          </div>

          <form className="academy-inline-form" onSubmit={handleLogAttendance}>
            <label>
              <span>Log practice or lesson activity</span>
              <input
                type="text"
                value={logActivity}
                onChange={(e) => setLogActivity(e.target.value)}
                placeholder="e.g., FL Studio mixing drill"
                required
              />
            </label>
            <label>
              <span>Minutes</span>
              <input
                type="number"
                min={5}
                max={360}
                value={logMinutes}
                onChange={(e) => setLogMinutes(Number(e.target.value))}
                required
              />
            </label>
            <button type="submit" className="button button-quiet">
              <PlusIcon aria-hidden="true" />
              <span>Log session</span>
            </button>
          </form>

          {attendanceLog.length === 0 ? (
            <p className="academy-empty-note">
              No attendance or practice sessions recorded yet. Complete a DAW simulator exercise or
              log a study session above.
            </p>
          ) : (
            <ul className="academy-attendance-list">
              {attendanceLog.map((entry) => (
                <li key={entry.id}>
                  <div>
                    <strong>{entry.activity}</strong>
                    <span>
                      {entry.module} · {entry.status}
                    </span>
                  </div>
                  <div className="tabular-nums">
                    <span>{entry.date}</span>
                    <strong>{entry.minutes} min</strong>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    );
  }

  return (
    <div className="academy-workspace-grid">
      <form className="academy-panel" onSubmit={handleSubmit} noValidate>
        <div className="academy-panel__head">
          <div>
            <p className="console-label">STAGE 01–04 · GENUINE ENROLMENT INTAKE</p>
            <h2>Student registration &amp; course selection</h2>
            <p>
              Register your personal details, select your Lukulu Academy modules, and review
              transparent payment &amp; verification governance before submitting.
            </p>
          </div>
        </div>

        <fieldset className="academy-fieldset">
          <legend>01. Personal &amp; contact information</legend>
          <div className="form-grid">
            <label>
              <span>Full legal name</span>
              <input
                type="text"
                name="fullName"
                value={form.fullName}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, fullName: undefined }));
                  setForm((p) => ({ ...p, fullName: e.target.value }));
                }}
                placeholder="e.g. Thabo Ndlovu"
                autoComplete="name"
                required
              />
              {fieldErrors.fullName && <small className="field-error">{fieldErrors.fullName}</small>}
            </label>

            <label>
              <span>Email address</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, email: undefined }));
                  setForm((p) => ({ ...p, email: e.target.value }));
                }}
                placeholder="student@example.co.za"
                autoComplete="email"
                required
              />
              {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
            </label>

            <label>
              <span>Phone / WhatsApp</span>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, phone: undefined }));
                  setForm((p) => ({ ...p, phone: e.target.value }));
                }}
                placeholder="+27 82 555 0199"
                autoComplete="tel"
                required
              />
              {fieldErrors.phone && <small className="field-error">{fieldErrors.phone}</small>}
            </label>

            <label>
              <span>Province / Region</span>
              <select
                name="province"
                value={form.province}
                onChange={(e) => setForm((p) => ({ ...p, province: e.target.value }))}
              >
                {SOUTH_AFRICAN_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-span">
              <span>Current production experience</span>
              <select
                name="experienceLevel"
                value={form.experienceLevel}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    experienceLevel: e.target.value as StudentApplicationInput['experienceLevel'],
                  }))
                }
              >
                <option value="beginner">Beginner — starting from scratch</option>
                <option value="intermediate">Intermediate — making beats, improving mixes</option>
                <option value="advanced">Advanced — release strategy &amp; mastering</option>
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset className="academy-fieldset">
          <legend>02. Educational programme &amp; course selection</legend>
          <p className="academy-fieldset__note">
            Every core track includes practical assignments, digital learning materials, and
            browser-based DAW Simulator exercises where applicable.
          </p>
          <div className="academy-track-grid">
            {PROGRAMME_TRACKS.map((track) => {
              const checked = form.selectedTracks.includes(track.id);
              return (
                <label
                  key={track.id}
                  className={`academy-track-option ${checked ? 'is-selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleTrack(track.id)}
                  />
                  <div>
                    <div className="academy-track-option__meta">
                      <span>{track.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{track.durationWeeks} weeks</span>
                      {track.includesDawSimulator && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>DAW Simulator</span>
                        </>
                      )}
                    </div>
                    <strong>{track.title}</strong>
                    <p>{track.focus}</p>
                  </div>
                </label>
              );
            })}
          </div>
          {fieldErrors.selectedTracks && (
            <small className="field-error">{fieldErrors.selectedTracks}</small>
          )}

          <div className="academy-optional-grid">
            <label className="academy-checkbox-row">
              <input
                type="checkbox"
                checked={form.includeIndividualSessions}
                onChange={(e) =>
                  setForm((p) => ({ ...p, includeIndividualSessions: e.target.checked }))
                }
              />
              <span>
                <strong>Optional individual teaching sessions</strong>
                <small>1-on-1 feedback and project walkthroughs scheduled with an instructor.</small>
              </span>
            </label>

            <label className="academy-checkbox-row">
              <input
                type="checkbox"
                checked={form.includeHourlyLessons}
                onChange={(e) =>
                  setForm((p) => ({ ...p, includeHourlyLessons: e.target.checked }))
                }
              />
              <span>
                <strong>Optional live online lessons (charged hourly)</strong>
                <small className="tabular-nums">
                  Indicative rate R{HOURLY_LESSON_RATE_ZAR}/hour, confirmed during enrolment.
                </small>
              </span>
            </label>

            {form.includeHourlyLessons && (
              <label className="academy-hours-input">
                <span>Requested live online lesson hours per month (1–40)</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={form.hourlyLessonsPerMonth}
                  onChange={(e) => {
                    setFieldErrors((p) => ({ ...p, hourlyLessonsPerMonth: undefined }));
                    setForm((p) => ({ ...p, hourlyLessonsPerMonth: Number(e.target.value) }));
                  }}
                />
                {fieldErrors.hourlyLessonsPerMonth && (
                  <small className="field-error">{fieldErrors.hourlyLessonsPerMonth}</small>
                )}
              </label>
            )}
          </div>
        </fieldset>

        <fieldset className="academy-fieldset">
          <legend>03. Membership &amp; payment preference</legend>
          <div className="academy-plan-grid">
            {PAYMENT_PLANS.map((plan) => {
              const selected = form.paymentPlan === plan.id;
              return (
                <label key={plan.id} className={`academy-plan-option ${selected ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="paymentPlan"
                    value={plan.id}
                    checked={selected}
                    onChange={() =>
                      setForm((p) => ({ ...p, paymentPlan: plan.id as PaymentPlanId }))
                    }
                  />
                  <div>
                    <strong className="tabular-nums">
                      {plan.label} ·{' '}
                      {plan.id === 'proposed-10k-3month'
                        ? `R${plan.monthlyZar.toLocaleString('en-ZA')} / 3 months`
                        : `R${plan.monthlyZar}/mo`}
                    </strong>
                    <small>{plan.note}</small>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="academy-fieldset">
          <legend>04. Learning goals &amp; truth declaration</legend>
          <label className="academy-goal-label">
            <span>What do you want to finish during this programme?</span>
            <textarea
              name="learningGoal"
              rows={3}
              value={form.learningGoal}
              onChange={(e) => {
                setFieldErrors((p) => ({ ...p, learningGoal: undefined }));
                setForm((p) => ({ ...p, learningGoal: e.target.value }));
              }}
              placeholder="Describe the music style, DAW skills, or release goal you are working toward."
              required
            />
            {fieldErrors.learningGoal && (
              <small className="field-error">{fieldErrors.learningGoal}</small>
            )}
          </label>

          <label className="academy-checkbox-row academy-declaration">
            <input
              type="checkbox"
              checked={form.truthDeclarationAccepted}
              onChange={(e) => {
                setFieldErrors((p) => ({ ...p, truthDeclarationAccepted: undefined }));
                setForm((p) => ({ ...p, truthDeclarationAccepted: e.target.checked }));
              }}
            />
            <span>
              <strong>Truthful application &amp; eligibility acknowledgement</strong>
              <small>
                I confirm my registration details are accurate. I understand Lukulu Academy is in
                planning and submitting this application does not automatically establish
                eligibility for Google&apos;s AI Student Offer or generate an official student ID.
              </small>
            </span>
          </label>
          {fieldErrors.truthDeclarationAccepted && (
            <small className="field-error">{fieldErrors.truthDeclarationAccepted}</small>
          )}
        </fieldset>

        {submitError && (
          <div className="status-panel status-panel--error" role="status">
            <AlertCircleIcon aria-hidden="true" />
            <div>
              <strong>Application check needed</strong>
              <p>{submitError}</p>
            </div>
          </div>
        )}

        <button type="submit" className="button button-primary button-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <LoaderCircleIcon className="spin" aria-hidden="true" />
          ) : (
            <UserCheckIcon aria-hidden="true" />
          )}
          <span>{isSubmitting ? 'Submitting application…' : 'Submit student application'}</span>
        </button>
      </form>

      <aside className="academy-panel">
        <div className="academy-panel__head">
          <div>
            <p className="console-label">LIVE APPLICATION SUMMARY</p>
            <h2>Enrolment &amp; fee preview</h2>
          </div>
        </div>

        <dl className="academy-summary-facts">
          <div>
            <dt>Selected tracks</dt>
            <dd className="tabular-nums">{planSummary.trackCount} track(s)</dd>
          </div>
          <div>
            <dt>Programme length</dt>
            <dd className="tabular-nums">Up to {planSummary.maxWeeks || 0} weeks</dd>
          </div>
          <div>
            <dt>Membership base</dt>
            <dd className="tabular-nums">
              {planSummary.planLabel} ·{' '}
              {form.paymentPlan === 'proposed-10k-3month'
                ? `R${planSummary.baseMonthlyZar.toLocaleString('en-ZA')} / 3 months`
                : `R${planSummary.baseMonthlyZar}/mo`}
            </dd>
          </div>
          <div>
            <dt>Live hourly lessons</dt>
            <dd className="tabular-nums">
              {planSummary.hourlyHours > 0
                ? `${planSummary.hourlyHours} hr/mo · R${planSummary.estimatedHourlyZar}`
                : 'Not selected'}
            </dd>
          </div>
          <div>
            <dt>
              {form.paymentPlan === 'proposed-10k-3month'
                ? 'Proposed package + hourly'
                : 'Estimated monthly total'}
            </dt>
            <dd className="tabular-nums academy-total-figure">
              {form.paymentPlan === 'proposed-10k-3month'
                ? `R${planSummary.estimatedTotalMonthlyZar.toLocaleString('en-ZA')}`
                : `R${planSummary.estimatedTotalMonthlyZar} / month`}
            </dd>
          </div>
        </dl>

        <div className="academy-governance-alert">
          <Clock3Icon aria-hidden="true" />
          <div>
            <strong>No upfront payment taken here</strong>
            <p>
              Payment records are only created when you confirm a paid membership or hourly booking
              after intake review.
            </p>
          </div>
        </div>

        <div className="academy-doc-checklist">
          <h3>What happens after you apply</h3>
          <ul>
            <li>
              <CheckCircle2Icon aria-hidden="true" />
              <div>
                <strong>1. Application receipt created</strong>
                <span>Saved with a traceable reference number for intake follow-up.</span>
              </div>
            </li>
            <li>
              <CalendarCheck2Icon aria-hidden="true" />
              <div>
                <strong>2. Curriculum &amp; live hours confirmed</strong>
                <span>Lukulu confirms cohort dates, materials, and optional 1-on-1 timing.</span>
              </div>
            </li>
            <li>
              <ShieldAlertIcon aria-hidden="true" />
              <div>
                <strong>3. Verification honesty safeguard</strong>
                <span>
                  Authentic enrolment confirmation documents are issued only for verified active
                  enrolments.
                </span>
              </div>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

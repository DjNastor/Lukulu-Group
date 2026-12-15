import { useState } from 'react';
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  FileCheck2Icon,
  FileWarningIcon,
  GraduationCapIcon,
  ShieldAlertIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CheckoutButton } from '../CheckoutButton';
import {
  calculateProgrammePlan,
  HOURLY_LESSON_RATE_ZAR,
  PAYMENT_PLANS,
  PROGRAMME_TRACKS,
  type PaymentPlanId,
  type ProgrammeTrackId,
  type StudentApplicationRecord,
} from '../../utils/academyLogic';

interface DashboardEnrollmentPanelProps {
  enrolledTracks: ProgrammeTrackId[];
  selectedPaymentPlan: PaymentPlanId;
  includeIndividualSessions: boolean;
  includeHourlyLessons: boolean;
  hourlyLessonsPerMonth: number;
  submittedApplication: StudentApplicationRecord | null;
  verifiedMembershipItemId: string | null;
  verifiedMembershipStatus: string | null;
  isSamplePreview: boolean;
  onSaveEnrollmentPlan: (next: {
    enrolledTracks: ProgrammeTrackId[];
    selectedPaymentPlan: PaymentPlanId;
    includeIndividualSessions: boolean;
    includeHourlyLessons: boolean;
    hourlyLessonsPerMonth: number;
  }) => void;
}

const PLAN_TO_STRIPE_ITEM: Partial<Record<PaymentPlanId, string>> = {
  'basic-149': 'plan_basic',
  'pro-349': 'plan_pro',
  'vip-999': 'plan_vip',
  'proposed-10k-3month': 'academy_flagship_10k',
};

export function DashboardEnrollmentPanel({
  enrolledTracks,
  selectedPaymentPlan,
  includeIndividualSessions,
  includeHourlyLessons,
  hourlyLessonsPerMonth,
  submittedApplication,
  verifiedMembershipItemId,
  verifiedMembershipStatus,
  isSamplePreview,
  onSaveEnrollmentPlan,
}: DashboardEnrollmentPanelProps) {
  const [draftTracks, setDraftTracks] = useState<ProgrammeTrackId[]>(enrolledTracks);
  const [draftPlan, setDraftPlan] = useState<PaymentPlanId>(selectedPaymentPlan);
  const [draftOneOnOne, setDraftOneOnOne] = useState(includeIndividualSessions);
  const [draftHourly, setDraftHourly] = useState(includeHourlyLessons);
  const [draftHours, setDraftHours] = useState(hourlyLessonsPerMonth);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);

  const previewSummary = calculateProgrammePlan({
    selectedTracks: draftTracks,
    paymentPlan: draftPlan,
    includeIndividualSessions: draftOneOnOne,
    includeHourlyLessons: draftHourly,
    hourlyLessonsPerMonth: draftHours,
  });

  const toggleTrack = (trackId: ProgrammeTrackId) => {
    setSelectionNotice(null);
    setDraftTracks((prev) => {
      if (prev.includes(trackId)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== trackId);
      }
      return [...prev, trackId];
    });
  };

  const applyPlanUpdate = () => {
    onSaveEnrollmentPlan({
      enrolledTracks: draftTracks,
      selectedPaymentPlan: draftPlan,
      includeIndividualSessions: draftOneOnOne,
      includeHourlyLessons: draftHourly,
      hourlyLessonsPerMonth: draftHours,
    });
    setSelectionNotice('Study pathway and tuition preferences updated.');
  };

  const stripeItemId = PLAN_TO_STRIPE_ITEM[draftPlan];

  return (
    <div className="acad-dash-stack">
      <section className="acad-dash-surface" aria-labelledby="enrollment-tracks-heading">
        <div className="acad-dash-surface__head">
          <div>
            <p className="console-label">01. ENROLMENT &amp; COURSE SELECTION</p>
            <h2 id="enrollment-tracks-heading">Manage your Academy pathways &amp; tuition tier</h2>
            <p>
              Choose the pathways tracked in your dashboard, estimate hourly lesson preferences, and
              review live Stripe checkout availability versus intake approval.
            </p>
          </div>
          <Link to="/apply" className="button button-quiet">
            <GraduationCapIcon aria-hidden="true" />
            <span>{submittedApplication ? 'View intake form' : 'Submit official application'}</span>
          </Link>
        </div>

        <div className="academy-track-grid">
          {PROGRAMME_TRACKS.map((track) => {
            const selected = draftTracks.includes(track.id);
            return (
              <label
                key={track.id}
                className={`academy-track-option ${selected ? 'is-selected' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => toggleTrack(track.id)}
                />
                <div>
                  <div className="academy-track-option__meta">
                    <span>{track.code}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{track.durationWeeks} weeks</span>
                  </div>
                  <strong>{track.title}</strong>
                  <p>{track.focus}</p>
                </div>
              </label>
            );
          })}
        </div>

        <div className="academy-plan-grid">
          {PAYMENT_PLANS.map((plan) => {
            const selected = draftPlan === plan.id;
            return (
              <label
                key={plan.id}
                className={`academy-plan-option ${selected ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name="dashboardPaymentPlan"
                  checked={selected}
                  onChange={() => {
                    setDraftPlan(plan.id);
                    setSelectionNotice(null);
                  }}
                />
                <div>
                  <strong className="tabular-nums">
                    {plan.label} ·{' '}
                    {plan.id === 'proposed-10k-3month'
                      ? 'R10,000 once-off (3 months)'
                      : `R${plan.monthlyZar}/mo`}
                  </strong>
                  <small>{plan.note}</small>
                </div>
              </label>
            );
          })}
        </div>

        <div className="academy-optional-grid">
          <label className="academy-checkbox-row">
            <input
              type="checkbox"
              checked={draftOneOnOne}
              onChange={(e) => setDraftOneOnOne(e.target.checked)}
            />
            <span>
              <strong>Optional 1-on-1 individual teaching</strong>
              <small>Separately scheduled project review &amp; feedback sessions.</small>
            </span>
          </label>

          <label className="academy-checkbox-row">
            <input
              type="checkbox"
              checked={draftHourly}
              onChange={(e) => setDraftHourly(e.target.checked)}
            />
            <span>
              <strong>Optional live online coaching (hourly)</strong>
              <small className="tabular-nums">
                Estimated at R{HOURLY_LESSON_RATE_ZAR}/hr, scheduled separately after intake.
              </small>
            </span>
          </label>

          {draftHourly && (
            <label className="academy-hours-input">
              <span>Planned monthly live lesson hours (1–40)</span>
              <input
                type="number"
                min={1}
                max={40}
                value={draftHours}
                onChange={(e) => setDraftHours(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
              />
            </label>
          )}
        </div>

        <dl className="academy-summary-facts">
          <div>
            <dt>Active pathways selected</dt>
            <dd className="tabular-nums">{previewSummary.trackCount} track(s)</dd>
          </div>
          <div>
            <dt>Selected commercial tier</dt>
            <dd>{previewSummary.planLabel}</dd>
          </div>
          <div>
            <dt>Base fee</dt>
            <dd className="tabular-nums">
              {draftPlan === 'proposed-10k-3month'
                ? 'R10,000 once-off (proposed)'
                : `R${previewSummary.baseMonthlyZar}/month`}
            </dd>
          </div>
          <div>
            <dt>Estimated hourly add-on</dt>
            <dd className="tabular-nums">
              {previewSummary.hourlyHours > 0
                ? `${previewSummary.hourlyHours} hr × R${HOURLY_LESSON_RATE_ZAR} = R${previewSummary.estimatedHourlyZar}`
                : 'Not selected'}
            </dd>
          </div>
        </dl>

        {selectionNotice && (
          <div className="status-panel status-panel--success" role="status">
            <CheckCircle2Icon aria-hidden="true" />
            <div>
              <strong>Saved to workspace</strong>
              <p>{selectionNotice}</p>
            </div>
          </div>
        )}

        <div className="academy-panel__actions">
          <button type="button" className="button button-primary" onClick={applyPlanUpdate}>
            Update tracked courses &amp; plan
          </button>

          {stripeItemId && (
            <CheckoutButton
              itemId={stripeItemId}
              context={{ source: 'academy_dashboard', tracks: draftTracks.join(',') }}
              className="button button-quiet"
            >
              Proceed to Stripe checkout ({previewSummary.planLabel})
            </CheckoutButton>
          )}

          <Link to="/apply" className="button button-quiet">
            Submit formal intake application <ArrowRightIcon aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="acad-dash-surface" aria-labelledby="verification-ledger-heading">
        <div className="acad-dash-surface__head">
          <div>
            <p className="console-label">02. AUTHENTIC RECORDS &amp; VERIFICATION LEDGER</p>
            <h2 id="verification-ledger-heading">Enrolment proof &amp; compliance boundaries</h2>
          </div>
          <Link to="/apply?tab=governance" className="button button-quiet">
            <ShieldAlertIcon aria-hidden="true" />
            <span>Google AI Offer Governance</span>
          </Link>
        </div>

        <div className="academy-doc-checklist">
          <ul>
            <li>
              {submittedApplication ? (
                <FileCheck2Icon aria-hidden="true" />
              ) : (
                <FileWarningIcon aria-hidden="true" />
              )}
              <div>
                <strong>
                  Intake Application Receipt{' '}
                  {submittedApplication ? `(${submittedApplication.referenceId})` : ''}
                </strong>
                <span>
                  {submittedApplication
                    ? `Recorded on ${new Date(submittedApplication.submittedAt).toLocaleDateString('en-ZA')} · Intake review pending`
                    : isSamplePreview
                      ? 'Sample preview mode active — no real intake submission on file'
                      : 'Not submitted yet — complete the Student Application to generate a reference ID'}
                </span>
              </div>
            </li>

            <li>
              {verifiedMembershipItemId ? (
                <FileCheck2Icon aria-hidden="true" />
              ) : (
                <FileWarningIcon aria-hidden="true" />
              )}
              <div>
                <strong>Stripe Membership / Payment Entitlement</strong>
                <span>
                  {verifiedMembershipItemId
                    ? `Verified server record (${verifiedMembershipItemId} · ${verifiedMembershipStatus})`
                    : 'Not billed or linked — sign in with your enrolled Supabase email in My Account to load live Stripe records'}
                </span>
              </div>
            </li>

            <li>
              <FileWarningIcon aria-hidden="true" />
              <div>
                <strong>Official Enrolment Confirmation Letter &amp; Student Card</strong>
                <span>
                  Not issued — Lukulu Academy never fabricates institutional student cards,
                  numbers, or third-party discount proof
                </span>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}

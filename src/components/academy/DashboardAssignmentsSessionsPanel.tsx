import { useState, type FormEvent } from 'react';
import {
  AlertCircleIcon,
  CalendarCheck2Icon,
  CheckCircle2Icon,
  Clock3Icon,
  ExternalLinkIcon,
  FileCheck2Icon,
  PlusIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  HOURLY_LESSON_RATE_ZAR,
  PROGRAMME_TRACKS,
  type ProgrammeTrackId,
} from '../../utils/academyLogic';
import {
  ACADEMY_ASSIGNMENTS,
  validateAssignmentSubmission,
  validateLiveSessionInput,
  type AcademyAssignment,
  type AssignmentSubmissionEntry,
  type LiveSessionEntry,
  type LiveSessionStatus,
  type LiveSessionType,
} from '../../utils/academyDashboardLogic';

interface DashboardAssignmentsSessionsPanelProps {
  enrolledTracks: ProgrammeTrackId[];
  assignmentSubmissions: Record<string, AssignmentSubmissionEntry>;
  completedExerciseIds: string[];
  liveSessions: LiveSessionEntry[];
  onSubmitAssignment: (assignmentId: string, submissionNote: string, projectLink: string) => void;
  onAddLiveSession: (session: Omit<LiveSessionEntry, 'id'>) => void;
  onCycleSessionStatus: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

const SESSION_TYPE_LABELS: Record<LiveSessionType, string> = {
  individual_1on1: '1-on-1 Individual Teaching',
  hourly_live: `Hourly Live Online Lesson (R${HOURLY_LESSON_RATE_ZAR}/hr)`,
  self_paced: 'Self-Paced Studio Practice',
};

const SESSION_STATUS_LABELS: Record<LiveSessionStatus, string> = {
  scheduled: 'Scheduled',
  attended: 'Attended',
  completed: 'Completed',
};

export function DashboardAssignmentsSessionsPanel({
  enrolledTracks,
  assignmentSubmissions,
  completedExerciseIds,
  liveSessions,
  onSubmitAssignment,
  onAddLiveSession,
  onCycleSessionStatus,
  onDeleteSession,
}: DashboardAssignmentsSessionsPanelProps) {
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [assignmentError, setAssignmentError] = useState<string | null>(null);

  const [sessionTopic, setSessionTopic] = useState('');
  const [sessionTrack, setSessionTrack] = useState<ProgrammeTrackId>(enrolledTracks[0] ?? 'fl-studio');
  const [sessionType, setSessionType] = useState<LiveSessionType>('individual_1on1');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [sessionMinutes, setSessionMinutes] = useState(60);
  const [sessionNotes, setSessionNotes] = useState('');
  const [sessionError, setSessionError] = useState<string | null>(null);

  const enrolledAssignments = ACADEMY_ASSIGNMENTS.filter((a) => enrolledTracks.includes(a.trackId));

  const openSubmissionForm = (assignment: AcademyAssignment) => {
    const existing = assignmentSubmissions[assignment.id];
    setActiveAssignmentId(assignment.id);
    setNoteInput(existing?.submissionNote ?? '');
    setLinkInput(existing?.projectLink ?? '');
    setAssignmentError(null);
  };

  const handleAssignmentSubmit = (event: FormEvent<HTMLFormElement>, assignmentId: string) => {
    event.preventDefault();
    const validation = validateAssignmentSubmission({
      submissionNote: noteInput,
      projectLink: linkInput,
    });
    if (!validation.valid) {
      setAssignmentError(validation.error);
      return;
    }
    setAssignmentError(null);
    onSubmitAssignment(assignmentId, noteInput.trim(), linkInput.trim());
    setActiveAssignmentId(null);
  };

  const handleSessionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateLiveSessionInput({
      topic: sessionTopic,
      date: sessionDate,
      minutes: sessionMinutes,
    });
    if (!validation.valid) {
      setSessionError(validation.error);
      return;
    }
    setSessionError(null);
    onAddLiveSession({
      topic: sessionTopic.trim(),
      trackId: sessionTrack,
      sessionType,
      date: sessionDate,
      status: sessionType === 'self_paced' ? 'completed' : 'scheduled',
      minutes: sessionMinutes,
      notes: sessionNotes.trim(),
    });
    setSessionTopic('');
    setSessionNotes('');
  };

  return (
    <div className="acad-dash-stack">
      <section className="acad-dash-surface" aria-labelledby="assignments-queue-heading">
        <div className="acad-dash-surface__head">
          <div>
            <p className="console-label">01. PRACTICAL ASSIGNMENTS &amp; PROJECTS</p>
            <h2 id="assignments-queue-heading">Deliverables &amp; project submissions</h2>
            <p>
              Submit bounce links, Google Drive project folders, or completion notes for each track.
              DAW Simulator lab passes link automatically below.
            </p>
          </div>
          <Link to="/apply?tab=simulator" className="button button-quiet">
            <SlidersHorizontalIcon aria-hidden="true" />
            <span>Launch DAW Simulator</span>
          </Link>
        </div>

        <div className="acad-assignment-grid">
          {enrolledAssignments.map((assignment) => {
            const sub = assignmentSubmissions[assignment.id];
            const dawPassed = Boolean(
              assignment.dawExerciseId && completedExerciseIds.includes(assignment.dawExerciseId),
            );
            const isSubmitted = sub?.status === 'submitted' || sub?.status === 'feedback_ready' || dawPassed;
            const isOpen = activeAssignmentId === assignment.id;
            const track = PROGRAMME_TRACKS.find((t) => t.id === assignment.trackId);

            return (
              <article key={assignment.id} className="acad-assignment-card">
                <div className="acad-assignment-card__head">
                  <div className="acad-module-row__meta">
                    <span>{assignment.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{track?.title ?? assignment.trackId}</span>
                  </div>
                  <span
                    className={`acad-state-tag ${isSubmitted ? 'acad-state-tag--done' : 'acad-state-tag--pending'}`}
                  >
                    {isSubmitted ? (
                      <CheckCircle2Icon aria-hidden="true" />
                    ) : (
                      <Clock3Icon aria-hidden="true" />
                    )}
                    <span>{dawPassed && !sub ? 'DAW Lab passed' : isSubmitted ? 'Submitted' : 'Due / Pending'}</span>
                  </span>
                </div>

                <h3>{assignment.title}</h3>
                <p>{assignment.brief}</p>
                <p className="acad-module-row__deliverable">
                  <strong>Format:</strong> {assignment.expectedFormat}
                </p>

                {sub?.submissionNote && !isOpen && (
                  <div className="acad-submission-summary">
                    <FileCheck2Icon aria-hidden="true" />
                    <div>
                      <strong>Recorded note</strong>
                      <p>{sub.submissionNote}</p>
                      {sub.projectLink && (
                        <a href={sub.projectLink} target="_blank" rel="noreferrer">
                          Open project link <ExternalLinkIcon aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {isOpen ? (
                  <form
                    className="acad-assignment-form"
                    onSubmit={(e) => handleAssignmentSubmit(e, assignment.id)}
                    noValidate
                  >
                    <label>
                      <span>Project / Mix reflection or submission notes</span>
                      <textarea
                        rows={2}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Describe your exported BPM, headroom, or document deliverable"
                        required
                      />
                    </label>
                    <label>
                      <span>Optional Google Drive or audio preview URL (https://)</span>
                      <input
                        type="url"
                        value={linkInput}
                        onChange={(e) => setLinkInput(e.target.value)}
                        placeholder="https://drive.google.com/..."
                      />
                    </label>
                    {assignmentError && (
                      <div className="status-panel status-panel--error" role="status">
                        <AlertCircleIcon aria-hidden="true" />
                        <p>{assignmentError}</p>
                      </div>
                    )}
                    <div className="acad-note-editor__actions">
                      <button type="submit" className="button button-primary">
                        Save assignment submission
                      </button>
                      <button
                        type="button"
                        className="button button-quiet"
                        onClick={() => setActiveAssignmentId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="acad-assignment-card__actions">
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => openSubmissionForm(assignment)}
                    >
                      {isSubmitted ? 'Update submission' : 'Submit deliverable'}
                    </button>
                    {assignment.dawExerciseId && (
                      <Link to="/apply?tab=simulator" className="acad-text-action">
                        Open linked DAW lab
                      </Link>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="acad-dash-surface" aria-labelledby="live-sessions-heading">
        <div className="acad-dash-surface__head">
          <div>
            <p className="console-label">02. LIVE LESSONS, 1-ON-1 COACHING &amp; ATTENDANCE</p>
            <h2 id="live-sessions-heading">Schedule hourly sessions &amp; log attendance</h2>
            <p>
              Optional individual teaching and hourly online lessons (R{HOURLY_LESSON_RATE_ZAR}/hr)
              are tracked alongside self-paced studio practice hours.
            </p>
          </div>
          <Link to="/enquire?category=academy&service=course-advice" className="button button-quiet">
            <CalendarCheck2Icon aria-hidden="true" />
            <span>Request instructor slot</span>
          </Link>
        </div>

        <form className="acad-session-form" onSubmit={handleSessionSubmit} noValidate>
          <label>
            <span>Session topic or practice focus</span>
            <input
              type="text"
              value={sessionTopic}
              onChange={(e) => setSessionTopic(e.target.value)}
              placeholder="e.g., 1-on-1 FL Studio Low-End Mixing Check"
              required
            />
          </label>

          <label>
            <span>Course track</span>
            <select
              value={sessionTrack}
              onChange={(e) => setSessionTrack(e.target.value as ProgrammeTrackId)}
            >
              {PROGRAMME_TRACKS.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.title}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Session format</span>
            <select
              value={sessionType}
              onChange={(e) => setSessionType(e.target.value as LiveSessionType)}
            >
              {(['individual_1on1', 'hourly_live', 'self_paced'] as LiveSessionType[]).map((type) => (
                <option key={type} value={type}>
                  {SESSION_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Date</span>
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
            />
          </label>

          <label>
            <span>Duration (min)</span>
            <input
              type="number"
              min={15}
              max={240}
              value={sessionMinutes}
              onChange={(e) => setSessionMinutes(Number(e.target.value))}
              required
            />
          </label>

          <label className="acad-session-form__notes">
            <span>Optional notes or questions for instructor</span>
            <input
              type="text"
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="e.g., Check sidechain timing between kick and log-drum"
            />
          </label>

          {sessionError && (
            <div className="status-panel status-panel--error acad-session-form__error" role="status">
              <AlertCircleIcon aria-hidden="true" />
              <p>{sessionError}</p>
            </div>
          )}

          <button type="submit" className="button button-primary">
            <PlusIcon aria-hidden="true" />
            <span>Add session to schedule</span>
          </button>
        </form>

        {liveSessions.length === 0 ? (
          <div className="acad-empty-state">
            <CalendarCheck2Icon aria-hidden="true" />
            <h3>No coaching or study sessions logged yet</h3>
            <p>
              Log a 1-on-1 request, hourly coaching plan, or self-paced studio drill above to build
              your attendance record.
            </p>
          </div>
        ) : (
          <div className="audit-matrix-wrap">
            <table className="audit-matrix-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Session &amp; Track</th>
                  <th>Format</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {liveSessions.map((session) => {
                  const track = PROGRAMME_TRACKS.find((t) => t.id === session.trackId);
                  return (
                    <tr key={session.id}>
                      <td className="tabular-nums">{session.date}</td>
                      <td>
                        <strong>{session.topic}</strong>
                        <div className="acad-table-sub">{track?.code ?? session.trackId}{session.notes ? ` · ${session.notes}` : ''}</div>
                      </td>
                      <td>{SESSION_TYPE_LABELS[session.sessionType]}</td>
                      <td className="tabular-nums">{session.minutes} min</td>
                      <td>
                        <button
                          type="button"
                          className={`acad-state-tag acad-state-tag--${session.status === 'completed' ? 'done' : session.status === 'attended' ? 'progress' : 'pending'}`}
                          onClick={() => onCycleSessionStatus(session.id)}
                          aria-label={`Toggle status for ${session.topic}`}
                        >
                          {session.status === 'completed' ? (
                            <CheckCircle2Icon aria-hidden="true" />
                          ) : (
                            <Clock3Icon aria-hidden="true" />
                          )}
                          <span>{SESSION_STATUS_LABELS[session.status]}</span>
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="acad-icon-remove"
                          onClick={() => onDeleteSession(session.id)}
                          aria-label={`Remove session ${session.topic}`}
                        >
                          <Trash2Icon aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

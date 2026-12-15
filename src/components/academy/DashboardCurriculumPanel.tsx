import { useMemo, useState } from 'react';
import {
  CheckCircle2Icon,
  CircleDashedIcon,
  Clock3Icon,
  PlayCircleIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  XIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PROGRAMME_TRACKS, type ProgrammeTrackId } from '../../utils/academyLogic';
import {
  ACADEMY_CURRICULUM_MODULES,
  computeTrackProgress,
  cycleModuleStatus,
  filterCurriculumModules,
  getEffectiveModuleStatus,
  type CurriculumModule,
  type ModuleProgressEntry,
  type ModuleProgressStatus,
} from '../../utils/academyDashboardLogic';

interface DashboardCurriculumPanelProps {
  enrolledTracks: ProgrammeTrackId[];
  moduleProgress: Record<string, ModuleProgressEntry>;
  completedExerciseIds: string[];
  onUpdateModuleProgress: (moduleId: string, status: ModuleProgressStatus, note?: string) => void;
}

const STATUS_LABELS: Record<ModuleProgressStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

export function DashboardCurriculumPanel({
  enrolledTracks,
  moduleProgress,
  completedExerciseIds,
  onUpdateModuleProgress,
}: DashboardCurriculumPanelProps) {
  const [trackFilter, setTrackFilter] = useState<'enrolled' | 'all' | ProgrammeTrackId>('enrolled');
  const [statusFilter, setStatusFilter] = useState<'all' | ModuleProgressStatus>('all');
  const [query, setQuery] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const trackSummaries = useMemo(
    () =>
      PROGRAMME_TRACKS.filter((t) => enrolledTracks.includes(t.id)).map((track) => ({
        track,
        progress: computeTrackProgress(track.id, moduleProgress, completedExerciseIds),
      })),
    [enrolledTracks, moduleProgress, completedExerciseIds],
  );

  const visibleModules = useMemo(
    () =>
      filterCurriculumModules(ACADEMY_CURRICULUM_MODULES, {
        enrolledTracks,
        trackFilter,
        statusFilter,
        query,
        moduleProgress,
        completedExerciseIds,
      }),
    [enrolledTracks, trackFilter, statusFilter, query, moduleProgress, completedExerciseIds],
  );

  const openNoteEditor = (mod: CurriculumModule) => {
    setEditingNoteId(mod.id);
    setNoteDraft(moduleProgress[mod.id]?.note ?? '');
  };

  const saveModuleNote = (mod: CurriculumModule) => {
    const currentStatus = getEffectiveModuleStatus(mod, moduleProgress, completedExerciseIds);
    onUpdateModuleProgress(mod.id, currentStatus, noteDraft.trim());
    setEditingNoteId(null);
  };

  return (
    <div className="acad-dash-stack">
      <section className="acad-dash-surface" aria-labelledby="track-progress-heading">
        <div className="acad-dash-surface__head">
          <div>
            <p className="console-label">01. ENROLLED TRACKS &amp; MILESTONES</p>
            <h2 id="track-progress-heading">Course completion by pathway</h2>
          </div>
          <Link to="/apply?tab=simulator" className="button button-quiet">
            <SlidersHorizontalIcon aria-hidden="true" />
            <span>Open DAW Simulator</span>
          </Link>
        </div>

        <div className="acad-track-progress-grid">
          {trackSummaries.map(({ track, progress }) => (
            <article key={track.id} className="acad-track-progress-item">
              <div className="acad-track-progress-item__meta">
                <span>{track.code}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{track.durationWeeks} weeks</span>
              </div>
              <h3>{track.title}</h3>
              <div className="acad-progress-bar" aria-label={`${progress.percentComplete}% complete`}>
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
                  ? `Next: ${progress.nextModule.code} · ${progress.nextModule.title}`
                  : 'All modules in this pathway marked completed.'}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="acad-dash-surface" aria-labelledby="module-tracker-heading">
        <div className="acad-dash-surface__head">
          <div>
            <p className="console-label">02. MODULE &amp; LESSON TRACKER</p>
            <h2 id="module-tracker-heading">Curriculum checklist &amp; study notes</h2>
            <p>
              Advance each lesson as you study and record mix or theory reflections. DAW Simulator
              exercises sync automatically when completed in the lab.
            </p>
          </div>
        </div>

        <div className="acad-filter-toolbar">
          <div className="course-filter" role="group" aria-label="Filter modules by track">
            <button
              type="button"
              className={trackFilter === 'enrolled' ? 'is-active' : ''}
              aria-pressed={trackFilter === 'enrolled'}
              onClick={() => setTrackFilter('enrolled')}
            >
              Enrolled tracks
            </button>
            <button
              type="button"
              className={trackFilter === 'all' ? 'is-active' : ''}
              aria-pressed={trackFilter === 'all'}
              onClick={() => setTrackFilter('all')}
            >
              All tracks
            </button>
            {PROGRAMME_TRACKS.map((track) => (
              <button
                key={track.id}
                type="button"
                className={trackFilter === track.id ? 'is-active' : ''}
                aria-pressed={trackFilter === track.id}
                onClick={() => setTrackFilter(track.id)}
              >
                {track.code}
              </button>
            ))}
          </div>

          <div className="acad-filter-toolbar__right">
            <div className="course-filter" role="group" aria-label="Filter modules by completion state">
              {(['all', 'not_started', 'in_progress', 'completed'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  className={statusFilter === status ? 'is-active' : ''}
                  aria-pressed={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === 'all' ? 'All states' : STATUS_LABELS[status]}
                </button>
              ))}
            </div>

            <label className="course-search">
              <span className="sr-only">Search curriculum modules</span>
              <div>
                <SearchIcon aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search lessons, DAW or topics"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear module search"
                  >
                    <XIcon aria-hidden="true" />
                  </button>
                )}
              </div>
            </label>
          </div>
        </div>

        <div className="course-library__status tabular-nums" role="status" aria-live="polite">
          <strong>{visibleModules.length}</strong> module(s) displayed
        </div>

        {visibleModules.length === 0 ? (
          <div className="acad-empty-state">
            <SearchIcon aria-hidden="true" />
            <h3>No curriculum modules matched</h3>
            <p>Adjust your track, status filter, or search term to view available Academy modules.</p>
            <button
              type="button"
              className="button button-quiet"
              onClick={() => {
                setTrackFilter('enrolled');
                setStatusFilter('all');
                setQuery('');
              }}
            >
              Reset module filters
            </button>
          </div>
        ) : (
          <div className="acad-module-list">
            {visibleModules.map((mod) => {
              const status = getEffectiveModuleStatus(mod, moduleProgress, completedExerciseIds);
              const savedNote = moduleProgress[mod.id]?.note ?? '';
              const isEditing = editingNoteId === mod.id;
              const dawSynced =
                Boolean(mod.dawExerciseId && completedExerciseIds.includes(mod.dawExerciseId));

              return (
                <article key={mod.id} className="acad-module-row">
                  <div className="acad-module-row__main">
                    <div className="acad-module-row__meta">
                      <span>{mod.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mod.weekLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{mod.estimatedMinutes} min</span>
                      <span aria-hidden="true">·</span>
                      <span>{mod.deliveryMode}</span>
                    </div>
                    <h3>{mod.title}</h3>
                    <p>{mod.summary}</p>
                    <p className="acad-module-row__deliverable">
                      <strong>Deliverable:</strong> {mod.deliverable}
                    </p>
                    {savedNote && !isEditing && (
                      <p className="acad-module-row__note">
                        <strong>Your study note:</strong> {savedNote}
                      </p>
                    )}

                    {isEditing && (
                      <div className="acad-note-editor">
                        <label>
                          <span>Study or practice reflection note for {mod.code}</span>
                          <input
                            type="text"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="e.g., Completed bass routing at -12 dB peak"
                            maxLength={500}
                          />
                        </label>
                        <div className="acad-note-editor__actions">
                          <button
                            type="button"
                            className="button button-primary"
                            onClick={() => saveModuleNote(mod)}
                          >
                            Save note
                          </button>
                          <button
                            type="button"
                            className="button button-quiet"
                            onClick={() => setEditingNoteId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="acad-module-row__controls">
                    <button
                      type="button"
                      className={`acad-status-button acad-status-button--${status}`}
                      onClick={() => onUpdateModuleProgress(mod.id, cycleModuleStatus(status))}
                      aria-label={`Change ${mod.code} status from ${STATUS_LABELS[status]}`}
                    >
                      {status === 'completed' ? (
                        <CheckCircle2Icon aria-hidden="true" />
                      ) : status === 'in_progress' ? (
                        <PlayCircleIcon aria-hidden="true" />
                      ) : (
                        <CircleDashedIcon aria-hidden="true" />
                      )}
                      <span>{STATUS_LABELS[status]}</span>
                    </button>

                    <div className="acad-module-row__links">
                      <button
                        type="button"
                        className="acad-text-action"
                        onClick={() => openNoteEditor(mod)}
                      >
                        {savedNote ? 'Edit note' : 'Add note'}
                      </button>
                      {mod.dawExerciseId && (
                        <Link to="/apply?tab=simulator" className="acad-text-action">
                          <Clock3Icon aria-hidden="true" />
                          <span>{dawSynced ? 'DAW Lab passed' : 'Open DAW Lab'}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

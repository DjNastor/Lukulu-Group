import {
  calculateProgrammePlan,
  DAW_EXERCISES,
  HOURLY_LESSON_RATE_ZAR,
  INITIAL_EVIDENCE_ITEMS,
  INITIAL_PHASE_TASKS,
  PAYMENT_PLANS,
  PROGRAMME_TRACKS,
  type AttendanceLogEntry,
  type EvidenceItem,
  type PaymentPlanId,
  type PhaseTask,
  type ProgrammeTrackId,
  type StudentApplicationRecord,
} from './academyLogic';

export type ModuleProgressStatus = 'not_started' | 'in_progress' | 'completed';
export type AssignmentSubmissionStatus = 'not_started' | 'submitted' | 'feedback_ready';
export type LiveSessionType = 'individual_1on1' | 'hourly_live' | 'self_paced';
export type LiveSessionStatus = 'scheduled' | 'attended' | 'completed';

export interface CurriculumModule {
  id: string;
  trackId: ProgrammeTrackId;
  code: string;
  weekLabel: string;
  title: string;
  deliveryMode: 'Self-paced video & notes' | 'DAW Simulator Lab' | 'Theory & Piano Roll' | 'Practical Mix & Export' | 'Live Workshop Prep';
  estimatedMinutes: number;
  summary: string;
  deliverable: string;
  dawExerciseId?: string;
}

export interface ModuleProgressEntry {
  status: ModuleProgressStatus;
  note: string;
  updatedAt: string;
}

export interface AcademyAssignment {
  id: string;
  trackId: ProgrammeTrackId;
  code: string;
  title: string;
  brief: string;
  expectedFormat: string;
  dawExerciseId?: string;
}

export interface AssignmentSubmissionEntry {
  status: AssignmentSubmissionStatus;
  submissionNote: string;
  projectLink: string;
  updatedAt: string;
}

export interface LiveSessionEntry {
  id: string;
  date: string;
  topic: string;
  trackId: ProgrammeTrackId;
  sessionType: LiveSessionType;
  status: LiveSessionStatus;
  minutes: number;
  notes: string;
}

export interface AcademyDashboardState {
  submittedApplication: StudentApplicationRecord | null;
  enrolledTracks: ProgrammeTrackId[];
  selectedPaymentPlan: PaymentPlanId;
  includeIndividualSessions: boolean;
  includeHourlyLessons: boolean;
  hourlyLessonsPerMonth: number;
  moduleProgress: Record<string, ModuleProgressEntry>;
  assignmentSubmissions: Record<string, AssignmentSubmissionEntry>;
  liveSessions: LiveSessionEntry[];
  attendanceLog: AttendanceLogEntry[];
  completedExerciseIds: string[];
  phaseTasks: PhaseTask[];
  evidenceItems: EvidenceItem[];
  isSamplePreview: boolean;
  updatedAt: string;
}

export const ACADEMY_WORKSPACE_STORAGE_KEY = 'lukulu_academy_workspace_v1';

export const ACADEMY_CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: 'fl-m1',
    trackId: 'fl-studio',
    code: 'FL-01',
    weekLabel: 'Week 1',
    title: 'FL Studio Interface, Audio Setup & Channel Rack',
    deliveryMode: 'Self-paced video & notes',
    estimatedMinutes: 45,
    summary: 'Configure ASIO/audio drivers, browser folders, tempo, and Channel Rack signal flow.',
    deliverable: 'Clean starter project template with grouped drum channels.',
  },
  {
    id: 'fl-m2',
    trackId: 'fl-studio',
    code: 'FL-02',
    weekLabel: 'Week 2',
    title: '16-Step Drum Programming & Afro/Amapiano Swing',
    deliveryMode: 'DAW Simulator Lab',
    estimatedMinutes: 60,
    summary: 'Build punchy four-on-the-floor kicks, off-beat shakers, and syncopated rim grooves.',
    deliverable: 'Completed 16-step Afro House groove in DAW Simulator.',
    dawExerciseId: 'ex-afro-groove',
  },
  {
    id: 'fl-m3',
    trackId: 'fl-studio',
    code: 'FL-03',
    weekLabel: 'Week 3',
    title: 'Piano Roll Harmony, Chords & Melodic Motif',
    deliveryMode: 'Theory & Piano Roll',
    estimatedMinutes: 60,
    summary: 'Write minor and seventh chord voicings, inversions, and counter-melodies in key.',
    deliverable: '8-bar chord and topline progression exported as MIDI and audio.',
  },
  {
    id: 'fl-m4',
    trackId: 'fl-studio',
    code: 'FL-04',
    weekLabel: 'Week 4',
    title: 'Log-Drum & Sub-Bass Pocket Programming',
    deliveryMode: 'DAW Simulator Lab',
    estimatedMinutes: 60,
    summary: 'Balance low-end sustain, pitch glides, and percussion transients without phase mud.',
    deliverable: 'Completed Amapiano log-drum syncopation lab.',
    dawExerciseId: 'ex-amapiano-log',
  },
  {
    id: 'fl-m5',
    trackId: 'fl-studio',
    code: 'FL-05',
    weekLabel: 'Week 5',
    title: 'Mixer Routing, Gain Staging & EQ Fundamentals',
    deliveryMode: 'Practical Mix & Export',
    estimatedMinutes: 75,
    summary: 'Route tracks cleanly to buses, set -12 dBFS headroom, and carve conflicting frequencies.',
    deliverable: 'Gain-staged mix session ready for instructor review.',
  },
  {
    id: 'fl-m6',
    trackId: 'fl-studio',
    code: 'FL-06',
    weekLabel: 'Week 6',
    title: 'Full Arrangement & Release-Ready Stem Export',
    deliveryMode: 'Practical Mix & Export',
    estimatedMinutes: 75,
    summary: 'Structure intro, drop, breakdown, and outro transitions; export 24-bit WAV + stems.',
    deliverable: 'Full arranged beat with labelled wet/dry stem folder.',
  },
  {
    id: 'mb-m1',
    trackId: 'music-business',
    code: 'MB-01',
    weekLabel: 'Week 1',
    title: 'Composition vs Master Recording Copyright',
    deliveryMode: 'Self-paced video & notes',
    estimatedMinutes: 45,
    summary: 'Separate songwriting publishing shares from master recording ownership in South Africa.',
    deliverable: 'Rights ownership breakdown for one original demo.',
  },
  {
    id: 'mb-m2',
    trackId: 'music-business',
    code: 'MB-02',
    weekLabel: 'Week 2',
    title: 'Producer Split Sheets & Collaboration Agreements',
    deliveryMode: 'Live Workshop Prep',
    estimatedMinutes: 45,
    summary: 'Document percentage splits, credits, and producer royalty terms before release day.',
    deliverable: 'Drafted collaboration split sheet with sample artist credits.',
  },
  {
    id: 'mb-m3',
    trackId: 'music-business',
    code: 'MB-03',
    weekLabel: 'Week 2',
    title: 'Non-Exclusive vs Exclusive Beat Licensing',
    deliveryMode: 'Self-paced video & notes',
    estimatedMinutes: 45,
    summary: 'Understand stream caps, MP3 vs WAV+Stems tiers, and clean exclusive buyout workflows.',
    deliverable: 'Personal beat store pricing and licence checklist.',
  },
  {
    id: 'mb-m4',
    trackId: 'music-business',
    code: 'MB-04',
    weekLabel: 'Week 3',
    title: 'ISRCs, Metadata Hygiene & Royalty Collection Prep',
    deliveryMode: 'Live Workshop Prep',
    estimatedMinutes: 60,
    summary: 'Organise composer credits, ISRC codes, and collection registration prep honestly.',
    deliverable: 'Completed track metadata sheet for upcoming release.',
  },
  {
    id: 'mb-m5',
    trackId: 'music-business',
    code: 'MB-05',
    weekLabel: 'Week 4',
    title: '4-Week Independent Release & Label Pitch Plan',
    deliveryMode: 'Practical Mix & Export',
    estimatedMinutes: 60,
    summary: 'Coordinate artwork, distributor lead time, social content, and LabelRadar submissions.',
    deliverable: 'Realistic 4-week release calendar and asset checklist.',
  },
  {
    id: 'th-m1',
    trackId: 'production-theory',
    code: 'TH-01',
    weekLabel: 'Week 1',
    title: 'Pulse, Subdivision & Syncopated Groove Math',
    deliveryMode: 'DAW Simulator Lab',
    estimatedMinutes: 40,
    summary: 'Master 16th-note subdivisions, backbeat anchors, and swing timing across genres.',
    deliverable: 'Completed Boom-Bap backbeat exercise in DAW Simulator.',
    dawExerciseId: 'ex-hiphop-boom',
  },
  {
    id: 'th-m2',
    trackId: 'production-theory',
    code: 'TH-02',
    weekLabel: 'Week 2',
    title: 'Minor Scales, Triads & Soulful Seventh Voicings',
    deliveryMode: 'Theory & Piano Roll',
    estimatedMinutes: 50,
    summary: 'Build A Minor and F Major 7 voicings by ear and interval count in the piano roll.',
    deliverable: 'Chord progression study matching A Minor and Fmaj7 drills.',
  },
  {
    id: 'th-m3',
    trackId: 'production-theory',
    code: 'TH-03',
    weekLabel: 'Week 3',
    title: 'Bass Movement, Passing Notes & Tension',
    deliveryMode: 'Theory & Piano Roll',
    estimatedMinutes: 50,
    summary: 'Connect chord roots cleanly using octaves and fifths for dancefloor drive.',
    deliverable: '8-bar bassline paired with harmonic pads.',
  },
  {
    id: 'th-m4',
    trackId: 'production-theory',
    code: 'TH-04',
    weekLabel: 'Week 4',
    title: 'Arrangement Dynamics & Harmonic Contrast',
    deliveryMode: 'Self-paced video & notes',
    estimatedMinutes: 45,
    summary: 'Control listener attention by filtering, muting, and re-voicing sections every 8 bars.',
    deliverable: 'Annotated arrangement map for an original song.',
  },
  {
    id: 'r14-m1',
    trackId: 'reason-certificate',
    code: 'R14-01',
    weekLabel: 'Weeks 1–3',
    title: 'Foundation: Reason 14 Rack, Drums & Harmony',
    deliveryMode: 'DAW Simulator Lab',
    estimatedMinutes: 180,
    summary: 'Set up Reason Studio, build rhythmic foundations, and establish chord/bass progressions.',
    deliverable: 'Core 16-bar Reason 14 production sketch.',
  },
  {
    id: 'r14-m2',
    trackId: 'reason-certificate',
    code: 'R14-02',
    weekLabel: 'Weeks 4–6',
    title: 'Production: Sound Design, Sampling & Arrangement',
    deliveryMode: 'Practical Mix & Export',
    estimatedMinutes: 180,
    summary: 'Sculpt custom patches, chop vocal/percussion samples, and expand to a full song skeleton.',
    deliverable: 'Full 2.5–4 minute arranged Reason 14 rough draft.',
  },
  {
    id: 'r14-m3',
    trackId: 'reason-certificate',
    code: 'R14-03',
    weekLabel: 'Weeks 7–9',
    title: 'Engineering: Recording, Bus Routing & Mixing',
    deliveryMode: 'Practical Mix & Export',
    estimatedMinutes: 180,
    summary: 'Record clean audio, configure parallel compression and sidechain busses, and refine balance.',
    deliverable: 'Revision-ready stereo mix bounce.',
  },
  {
    id: 'r14-m4',
    trackId: 'reason-certificate',
    code: 'R14-04',
    weekLabel: 'Weeks 10–12',
    title: 'Release: Streaming Master & Complete Delivery Pack',
    deliveryMode: 'Live Workshop Prep',
    estimatedMinutes: 180,
    summary: 'Finish creative FX automation, master for streaming loudness, and compile release metadata.',
    deliverable: 'Final master WAV, instrumental, stems, and release sheet.',
  },
];

export const ACADEMY_ASSIGNMENTS: AcademyAssignment[] = [
  {
    id: 'asg-fl-groove',
    trackId: 'fl-studio',
    code: 'ASG-FL1',
    title: 'Afro House 16-Step Groove & Channel Rack Setup',
    brief: 'Programme a balanced 4-on-the-floor kick, clap, and off-beat hat pattern and verify it in the DAW Simulator.',
    expectedFormat: 'DAW Simulator pass + project notes or WAV/Drive link',
    dawExerciseId: 'ex-afro-groove',
  },
  {
    id: 'asg-fl-mix',
    trackId: 'fl-studio',
    code: 'ASG-FL2',
    title: 'Gain-Staged Mix & Labelled Stem Package',
    brief: 'Organise mixer inserts, leave -6 dB headroom before limiting, and summarise your EQ/bus moves.',
    expectedFormat: 'Google Drive folder link or mixdown reflection notes',
  },
  {
    id: 'asg-mb-splits',
    trackId: 'music-business',
    code: 'ASG-MB1',
    title: 'Split Sheet & Track Metadata Pack',
    brief: 'Prepare writer/producer split percentages, roles, and track title/ISRC placeholders for one song.',
    expectedFormat: 'Document URL or structured split summary',
  },
  {
    id: 'asg-mb-release',
    trackId: 'music-business',
    code: 'ASG-MB2',
    title: '4-Week Independent Release Plan',
    brief: 'Outline distribution lead dates, cover artwork prep, and promo milestones for a single release.',
    expectedFormat: 'Timeline notes or Google Doc link',
  },
  {
    id: 'asg-th-logdrum',
    trackId: 'production-theory',
    code: 'ASG-TH1',
    title: 'Amapiano Log-Drum & Seventh Chord Voicing Study',
    brief: 'Pass the Amapiano syncopation + F Major 7 drill in DAW Simulator and document your bass note choices.',
    expectedFormat: 'DAW Simulator pass + harmony note',
    dawExerciseId: 'ex-amapiano-log',
  },
  {
    id: 'asg-r14-release',
    trackId: 'reason-certificate',
    code: 'ASG-R14',
    title: 'Final Certificate Track & Release Package',
    brief: 'Submit your completed 2.5–4 min original track, instrumental bounce, stems, and credit list for final assessment.',
    expectedFormat: 'Google Drive link + track notes',
  },
];

const VALID_TRACK_IDS = new Set<ProgrammeTrackId>(PROGRAMME_TRACKS.map((t) => t.id));
const VALID_PLAN_IDS = new Set<PaymentPlanId>(PAYMENT_PLANS.map((p) => p.id));

export function createDefaultDashboardState(): AcademyDashboardState {
  return {
    submittedApplication: null,
    enrolledTracks: ['fl-studio', 'music-business'],
    selectedPaymentPlan: 'proposed-10k-3month',
    includeIndividualSessions: false,
    includeHourlyLessons: false,
    hourlyLessonsPerMonth: 2,
    moduleProgress: {},
    assignmentSubmissions: {},
    liveSessions: [],
    attendanceLog: [],
    completedExerciseIds: [],
    phaseTasks: INITIAL_PHASE_TASKS,
    evidenceItems: INITIAL_EVIDENCE_ITEMS,
    isSamplePreview: false,
    updatedAt: new Date().toISOString(),
  };
}

export function createSampleStudentPreviewState(): AcademyDashboardState {
  const now = new Date().toISOString();
  return {
    submittedApplication: null,
    enrolledTracks: ['fl-studio', 'music-business', 'production-theory'],
    selectedPaymentPlan: 'pro-349',
    includeIndividualSessions: true,
    includeHourlyLessons: true,
    hourlyLessonsPerMonth: 4,
    moduleProgress: {
      'fl-m1': { status: 'completed', note: 'Template saved with Drum, Bass, Keys, and Vocal buses.', updatedAt: now },
      'fl-m2': { status: 'completed', note: 'Passed Afro House groove in DAW Simulator.', updatedAt: now },
      'fl-m3': { status: 'in_progress', note: 'Practising Fmaj7 to A minor voicings in Piano Roll.', updatedAt: now },
      'mb-m1': { status: 'completed', note: 'Separated master and publishing columns for new single.', updatedAt: now },
      'th-m1': { status: 'in_progress', note: 'Working on 16th-note swing placement.', updatedAt: now },
    },
    assignmentSubmissions: {
      'asg-fl-groove': {
        status: 'submitted',
        submissionNote: '120 BPM Afro House groove bounced at 24-bit WAV with -8 dB peak headroom.',
        projectLink: '',
        updatedAt: now,
      },
      'asg-mb-splits': {
        status: 'submitted',
        submissionNote: 'Drafted 50/50 producer/vocalist split sheet for upcoming Amapiano demo.',
        projectLink: '',
        updatedAt: now,
      },
    },
    liveSessions: [
      {
        id: 'sample-ses-1',
        date: now.slice(0, 10),
        topic: '1-on-1 FL Studio Mixer Routing & Low-End Check',
        trackId: 'fl-studio',
        sessionType: 'individual_1on1',
        status: 'scheduled',
        minutes: 60,
        notes: 'Sample scheduled coaching session (preview only).',
      },
      {
        id: 'sample-ses-2',
        date: now.slice(0, 10),
        topic: 'DAW Simulator Practice · Groove & Chords',
        trackId: 'production-theory',
        sessionType: 'self_paced',
        status: 'completed',
        minutes: 45,
        notes: 'Completed Exercise 01 groove + chord check.',
      },
    ],
    attendanceLog: [
      {
        id: 'sample-att-1',
        date: now.slice(0, 10),
        activity: 'Sample study preview: DAW Simulator & Mixer prep',
        module: 'FL Studio Music Production',
        status: 'completed',
        minutes: 45,
      },
    ],
    completedExerciseIds: ['ex-afro-groove'],
    phaseTasks: INITIAL_PHASE_TASKS,
    evidenceItems: INITIAL_EVIDENCE_ITEMS,
    isSamplePreview: true,
    updatedAt: now,
  };
}

export function normalizeDashboardState(raw: unknown): AcademyDashboardState {
  const defaults = createDefaultDashboardState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }
  const input = raw as Partial<AcademyDashboardState>;
  const submittedApplication = input.submittedApplication ?? null;

  const rawTracks = Array.isArray(input.enrolledTracks)
    ? input.enrolledTracks.filter((id): id is ProgrammeTrackId => VALID_TRACK_IDS.has(id as ProgrammeTrackId))
    : submittedApplication?.selectedTracks?.filter((id): id is ProgrammeTrackId =>
        VALID_TRACK_IDS.has(id as ProgrammeTrackId),
      ) ?? defaults.enrolledTracks;

  const enrolledTracks = rawTracks.length > 0 ? Array.from(new Set(rawTracks)) : defaults.enrolledTracks;

  const candidatePlan = input.selectedPaymentPlan ?? submittedApplication?.paymentPlan;
  const selectedPaymentPlan: PaymentPlanId =
    candidatePlan && VALID_PLAN_IDS.has(candidatePlan) ? candidatePlan : defaults.selectedPaymentPlan;

  const moduleProgress: Record<string, ModuleProgressEntry> = {};
  if (input.moduleProgress && typeof input.moduleProgress === 'object' && !Array.isArray(input.moduleProgress)) {
    for (const [key, entry] of Object.entries(input.moduleProgress)) {
      if (!entry || typeof entry !== 'object') continue;
      const status: ModuleProgressStatus =
        entry.status === 'completed' || entry.status === 'in_progress' ? entry.status : 'not_started';
      moduleProgress[key] = {
        status,
        note: typeof entry.note === 'string' ? entry.note.slice(0, 500) : '',
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : defaults.updatedAt,
      };
    }
  }

  const assignmentSubmissions: Record<string, AssignmentSubmissionEntry> = {};
  if (
    input.assignmentSubmissions &&
    typeof input.assignmentSubmissions === 'object' &&
    !Array.isArray(input.assignmentSubmissions)
  ) {
    for (const [key, entry] of Object.entries(input.assignmentSubmissions)) {
      if (!entry || typeof entry !== 'object') continue;
      const status: AssignmentSubmissionStatus =
        entry.status === 'submitted' || entry.status === 'feedback_ready' ? entry.status : 'not_started';
      assignmentSubmissions[key] = {
        status,
        submissionNote: typeof entry.submissionNote === 'string' ? entry.submissionNote.slice(0, 800) : '',
        projectLink: typeof entry.projectLink === 'string' ? entry.projectLink.slice(0, 300) : '',
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : defaults.updatedAt,
      };
    }
  }

  const liveSessions = Array.isArray(input.liveSessions)
    ? input.liveSessions
        .filter((item): item is LiveSessionEntry => Boolean(item && typeof item.id === 'string' && typeof item.topic === 'string'))
        .slice(0, 50)
    : [];

  return {
    submittedApplication,
    enrolledTracks,
    selectedPaymentPlan,
    includeIndividualSessions: Boolean(
      input.includeIndividualSessions ?? submittedApplication?.includeIndividualSessions,
    ),
    includeHourlyLessons: Boolean(
      input.includeHourlyLessons ?? submittedApplication?.includeHourlyLessons,
    ),
    hourlyLessonsPerMonth: Math.max(
      0,
      Math.min(40, Number(input.hourlyLessonsPerMonth ?? submittedApplication?.hourlyLessonsPerMonth ?? 2) || 0),
    ),
    moduleProgress,
    assignmentSubmissions,
    liveSessions,
    attendanceLog: Array.isArray(input.attendanceLog) ? input.attendanceLog.slice(0, 50) : [],
    completedExerciseIds: Array.isArray(input.completedExerciseIds)
      ? Array.from(new Set(input.completedExerciseIds.filter((id): id is string => typeof id === 'string')))
      : [],
    phaseTasks:
      Array.isArray(input.phaseTasks) && input.phaseTasks.length > 0 ? input.phaseTasks : INITIAL_PHASE_TASKS,
    evidenceItems:
      Array.isArray(input.evidenceItems) && input.evidenceItems.length > 0
        ? input.evidenceItems
        : INITIAL_EVIDENCE_ITEMS,
    isSamplePreview: Boolean(input.isSamplePreview),
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : defaults.updatedAt,
  };
}

export function cycleModuleStatus(current: ModuleProgressStatus): ModuleProgressStatus {
  if (current === 'not_started') return 'in_progress';
  if (current === 'in_progress') return 'completed';
  return 'not_started';
}

export function getEffectiveModuleStatus(
  mod: CurriculumModule,
  moduleProgress: Record<string, ModuleProgressEntry>,
  completedExerciseIds: string[],
): ModuleProgressStatus {
  const explicit = moduleProgress[mod.id]?.status;
  if (explicit) return explicit;
  if (mod.dawExerciseId && completedExerciseIds.includes(mod.dawExerciseId)) {
    return 'completed';
  }
  return 'not_started';
}

export function computeTrackProgress(
  trackId: ProgrammeTrackId,
  moduleProgress: Record<string, ModuleProgressEntry>,
  completedExerciseIds: string[] = [],
) {
  const modules = ACADEMY_CURRICULUM_MODULES.filter((m) => m.trackId === trackId);
  let completedModules = 0;
  let inProgressModules = 0;
  let nextModule: CurriculumModule | null = null;

  for (const mod of modules) {
    const status = getEffectiveModuleStatus(mod, moduleProgress, completedExerciseIds);
    if (status === 'completed') {
      completedModules += 1;
    } else {
      if (status === 'in_progress') inProgressModules += 1;
      if (!nextModule) nextModule = mod;
    }
  }

  const totalModules = modules.length;
  const percentComplete = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;

  return {
    trackId,
    totalModules,
    completedModules,
    inProgressModules,
    percentComplete,
    nextModule,
  };
}

export function computeOverallDashboardMetrics(state: AcademyDashboardState) {
  const enrolledModules = ACADEMY_CURRICULUM_MODULES.filter((m) =>
    state.enrolledTracks.includes(m.trackId),
  );
  let completedModules = 0;
  let inProgressModules = 0;

  for (const mod of enrolledModules) {
    const status = getEffectiveModuleStatus(mod, state.moduleProgress, state.completedExerciseIds);
    if (status === 'completed') completedModules += 1;
    else if (status === 'in_progress') inProgressModules += 1;
  }

  const totalEnrolledModules = enrolledModules.length;
  const overallPercent =
    totalEnrolledModules > 0 ? Math.round((completedModules / totalEnrolledModules) * 100) : 0;

  const enrolledAssignments = ACADEMY_ASSIGNMENTS.filter((a) =>
    state.enrolledTracks.includes(a.trackId),
  );
  const submittedAssignmentsCount = enrolledAssignments.filter((asg) => {
    const sub = state.assignmentSubmissions[asg.id];
    const dawMatched = asg.dawExerciseId ? state.completedExerciseIds.includes(asg.dawExerciseId) : false;
    return sub?.status === 'submitted' || sub?.status === 'feedback_ready' || dawMatched;
  }).length;

  const attendanceMinutes = state.attendanceLog.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0);
  const sessionMinutes = state.liveSessions
    .filter((s) => s.status !== 'scheduled')
    .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
  const loggedMinutes = attendanceMinutes + sessionMinutes;
  const scheduledSessionsCount = state.liveSessions.filter((s) => s.status === 'scheduled').length;

  const planSummary = calculateProgrammePlan({
    selectedTracks: state.enrolledTracks,
    paymentPlan: state.selectedPaymentPlan,
    includeIndividualSessions: state.includeIndividualSessions,
    includeHourlyLessons: state.includeHourlyLessons,
    hourlyLessonsPerMonth: state.hourlyLessonsPerMonth,
  });

  return {
    activeTrackCount: state.enrolledTracks.length,
    totalEnrolledModules,
    completedModules,
    inProgressModules,
    overallPercent,
    submittedAssignmentsCount,
    totalTrackAssignments: enrolledAssignments.length,
    loggedMinutes,
    totalHoursFormatted: `${(loggedMinutes / 60).toFixed(1)} hrs`,
    scheduledSessionsCount,
    dawCompletedCount: state.completedExerciseIds.length,
    dawTotalCount: DAW_EXERCISES.length,
    planSummary,
  };
}

export function filterCurriculumModules(
  modules: CurriculumModule[],
  options: {
    enrolledTracks: ProgrammeTrackId[];
    trackFilter: 'enrolled' | 'all' | ProgrammeTrackId;
    statusFilter: 'all' | ModuleProgressStatus;
    query: string;
    moduleProgress: Record<string, ModuleProgressEntry>;
    completedExerciseIds: string[];
  },
): CurriculumModule[] {
  const needle = options.query.trim().toLowerCase();
  return modules.filter((mod) => {
    if (options.trackFilter === 'enrolled' && !options.enrolledTracks.includes(mod.trackId)) {
      return false;
    }
    if (
      options.trackFilter !== 'enrolled' &&
      options.trackFilter !== 'all' &&
      mod.trackId !== options.trackFilter
    ) {
      return false;
    }
    const effectiveStatus = getEffectiveModuleStatus(
      mod,
      options.moduleProgress,
      options.completedExerciseIds,
    );
    if (options.statusFilter !== 'all' && effectiveStatus !== options.statusFilter) {
      return false;
    }
    if (!needle) return true;
    return [mod.code, mod.title, mod.summary, mod.deliverable, mod.deliveryMode]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
}

export function validateAssignmentSubmission(input: {
  submissionNote: string;
  projectLink: string;
}): { valid: true } | { valid: false; error: string } {
  const note = input.submissionNote.trim();
  const link = input.projectLink.trim();

  if (note.length < 10) {
    return {
      valid: false,
      error: 'Add at least 10 characters describing your mix, bounce, or split sheet deliverable.',
    };
  }
  if (link) {
    try {
      const parsed = new URL(link);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { valid: false, error: 'Project link must start with https:// or http://.' };
      }
    } catch {
      return { valid: false, error: 'Enter a valid https:// project or Google Drive URL.' };
    }
  }
  return { valid: true };
}

export function validateLiveSessionInput(input: {
  topic: string;
  date: string;
  minutes: number;
}): { valid: true } | { valid: false; error: string } {
  if (input.topic.trim().length < 5 || input.topic.trim().length > 140) {
    return { valid: false, error: 'Session topic must be between 5 and 140 characters.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return { valid: false, error: 'Select a valid YYYY-MM-DD session date.' };
  }
  if (!Number.isFinite(input.minutes) || input.minutes < 15 || input.minutes > 240) {
    return { valid: false, error: 'Session duration must be between 15 and 240 minutes.' };
  }
  return { valid: true };
}

export function deriveEnrollmentStatusBanner(options: {
  submittedApplication: StudentApplicationRecord | null;
  verifiedMembershipItemId: string | null;
  verifiedMembershipStatus: string | null;
  isSamplePreview: boolean;
}) {
  if (options.verifiedMembershipItemId && ['active', 'trialing'].includes(options.verifiedMembershipStatus ?? '')) {
    return {
      label: 'Active Paid Membership',
      detail: `Server-verified Stripe subscription (${options.verifiedMembershipItemId}) is linked to your account.`,
      tone: 'active' as const,
      officialDocsStatus: 'Pending cohort assignment completion',
    };
  }
  if (options.submittedApplication) {
    return {
      label: `Application ${options.submittedApplication.referenceId} · Pending Review`,
      detail:
        'Your intake application is recorded for Lukulu review. Official student confirmation letters are issued only after approved cohort start.',
      tone: 'pending' as const,
      officialDocsStatus: 'Not issued (awaiting cohort approval)',
    };
  }
  if (options.isSamplePreview) {
    return {
      label: 'Sample Study Preview',
      detail:
        'Exploring with sample data only. Clear preview or submit an honest application before expecting cohort enrolment records.',
      tone: 'preview' as const,
      officialDocsStatus: 'Not issued (sample preview)',
    };
  }
  return {
    label: 'Self-Tracked Study Workspace',
    detail:
      'Track courses, DAW Simulator labs, and practice sessions below. Submit your student intake application or sign in to sync records to Lukulu servers.',
    tone: 'draft' as const,
    officialDocsStatus: 'Not issued (no active cohort enrolment)',
  };
}

export { HOURLY_LESSON_RATE_ZAR };

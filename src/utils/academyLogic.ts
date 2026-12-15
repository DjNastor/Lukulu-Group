export type ProgrammeTrackId =
  | 'fl-studio'
  | 'music-business'
  | 'production-theory'
  | 'reason-certificate';

export type PaymentPlanId =
  | 'free-intro'
  | 'basic-149'
  | 'pro-349'
  | 'vip-999'
  | 'hourly-only'
  | 'proposed-10k-3month';

export type GovernanceClassification =
  | 'confirmed_fact'
  | 'proposed_programme'
  | 'actual_enrolment'
  | 'outstanding_document'
  | 'verification_decision';

export type PhaseStatus = 'not_started' | 'in_progress' | 'completed';

export type EvidenceStatus = 'outstanding' | 'requested' | 'obtained_authentic' | 'submitted';

export interface ProgrammeTrack {
  id: ProgrammeTrackId;
  code: string;
  title: string;
  focus: string;
  durationWeeks: number;
  includesDawSimulator: boolean;
  includesAssignments: boolean;
}

export interface StudentApplicationInput {
  fullName: string;
  email: string;
  phone: string;
  province: string;
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  selectedTracks: ProgrammeTrackId[];
  paymentPlan: PaymentPlanId;
  includeIndividualSessions: boolean;
  includeHourlyLessons: boolean;
  hourlyLessonsPerMonth: number;
  learningGoal: string;
  truthDeclarationAccepted: boolean;
}

export interface StudentApplicationRecord extends StudentApplicationInput {
  referenceId: string;
  submittedAt: string;
  enrolmentStatus: 'pending_review' | 'programme_in_planning';
  paymentStatus: 'not_billed' | 'pending_checkout' | 'not_applicable';
  officialDocumentStatus: 'not_issued';
  storageMode: 'server' | 'local';
}

export interface AttendanceLogEntry {
  id: string;
  date: string;
  activity: string;
  module: string;
  status: 'attended' | 'completed' | 'scheduled';
  minutes: number;
}

export type DawTrackName = 'kick' | 'snare' | 'hat' | 'logDrum';

export type DawPattern = Record<DawTrackName, boolean[]>;

export interface DawExerciseDefinition {
  id: string;
  title: string;
  genre: string;
  targetBpm: number;
  objective: string;
  theoryPrompt: string;
  expectedChord: string;
  minActiveSteps: Record<DawTrackName, number>;
}

export interface PhaseTask {
  id: string;
  phase: 1 | 2 | 3 | 4;
  phaseTitle: string;
  label: string;
  completed: boolean;
}

export interface EvidenceItem {
  id: string;
  title: string;
  source: string;
  classification: GovernanceClassification;
  status: EvidenceStatus;
  notes: string;
  url?: string;
}

export interface GovernanceRecordItem {
  id: string;
  statement: string;
  classification: GovernanceClassification;
  detail: string;
  url?: string;
}

export const HOURLY_LESSON_RATE_ZAR = 350;

export const PROGRAMME_TRACKS: ProgrammeTrack[] = [
  {
    id: 'fl-studio',
    code: 'FL-PROD',
    title: 'FL Studio Music Production',
    focus: 'Channel Rack, Piano Roll, drum programming, mixing systems and stem export.',
    durationWeeks: 6,
    includesDawSimulator: true,
    includesAssignments: true,
  },
  {
    id: 'music-business',
    code: 'MB-REL',
    title: 'Music Business',
    focus: 'Copyright, split sheets, beat licensing, royalties, metadata and independent release planning.',
    durationWeeks: 4,
    includesDawSimulator: false,
    includesAssignments: true,
  },
  {
    id: 'production-theory',
    code: 'TH-101',
    title: 'Music Production Theory',
    focus: 'Scales, triad harmony, basslines, groove variation and song arrangement structure.',
    durationWeeks: 4,
    includesDawSimulator: true,
    includesAssignments: true,
  },
  {
    id: 'reason-certificate',
    code: 'R14-CERT',
    title: 'Reason 14 Music Production Certificate',
    focus: '12-week flagship release project from setup and sound design to mastering.',
    durationWeeks: 12,
    includesDawSimulator: true,
    includesAssignments: true,
  },
];

export const PAYMENT_PLANS: Array<{ id: PaymentPlanId; label: string; monthlyZar: number; note: string }> = [
  { id: 'free-intro', label: 'Free Intro Assessment', monthlyZar: 0, note: 'Access intro overview and DAW simulator exercises' },
  { id: 'basic-149', label: 'Basic Membership', monthlyZar: 149, note: 'Beginner courses and digital learning materials' },
  { id: 'pro-349', label: 'Pro Membership', monthlyZar: 349, note: 'All courses, live workshops and feedback' },
  { id: 'vip-999', label: 'VIP Membership', monthlyZar: 999, note: 'Full access plus direct mentorship' },
  { id: 'proposed-10k-3month', label: 'Proposed 3-Month Flagship (R10,000 once-off)', monthlyZar: 0, note: 'FL Studio + Music Business bundle (proposed commercial package, confirmed on intake)' },
  { id: 'hourly-only', label: 'Hourly Live Lessons Only', monthlyZar: 0, note: `Pay per scheduled hour (R${HOURLY_LESSON_RATE_ZAR}/hr)` },
];

export const SOUTH_AFRICAN_PROVINCES = [
  'Gauteng',
  'Western Cape',
  'KwaZulu-Natal',
  'Eastern Cape',
  'Free State',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape',
  'Outside South Africa',
] as const;

export const DAW_EXERCISES: DawExerciseDefinition[] = [
  {
    id: 'ex-afro-groove',
    title: 'Exercise 01: Four-on-the-Floor Afro House Groove',
    genre: 'Afro House',
    targetBpm: 120,
    objective: 'Place at least 4 kicks, 2 snares/claps, and 4 off-beat hats across the 16-step bar.',
    theoryPrompt: 'Select the root triad for an A minor groove (A - C - E).',
    expectedChord: 'A Minor (A - C - E)',
    minActiveSteps: { kick: 4, snare: 2, hat: 4, logDrum: 0 },
  },
  {
    id: 'ex-amapiano-log',
    title: 'Exercise 02: Amapiano Log-Drum Syncopation',
    genre: 'Amapiano',
    targetBpm: 112,
    objective: 'Build a syncopated pattern with at least 4 kicks, 4 hats, and 3 log-drum hits.',
    theoryPrompt: 'Identify the warm major seventh chord voicing used in soulful keys (F - A - C - E).',
    expectedChord: 'F Major 7 (F - A - C - E)',
    minActiveSteps: { kick: 4, snare: 1, hat: 4, logDrum: 3 },
  },
  {
    id: 'ex-hiphop-boom',
    title: 'Exercise 03: Boom-Bap & Trap Backbeat',
    genre: 'Hip-Hop',
    targetBpm: 94,
    objective: 'Anchor steps 5 and 13 on snare with at least 3 kicks and 6 hi-hats.',
    theoryPrompt: 'Choose the relative minor of C Major for moody melody writing.',
    expectedChord: 'A Minor (A - C - E)',
    minActiveSteps: { kick: 3, snare: 2, hat: 6, logDrum: 0 },
  },
];

export const INITIAL_PHASE_TASKS: PhaseTask[] = [
  {
    id: 'p1-terms',
    phase: 1,
    phaseTitle: 'Phase 1 · Eligibility research',
    label: 'Confirm current Google AI Student Offer terms and active promotional dates',
    completed: false,
  },
  {
    id: 'p1-countries',
    phase: 1,
    phaseTitle: 'Phase 1 · Eligibility research',
    label: 'Establish accepted countries (including South Africa) and qualifying institutions',
    completed: false,
  },
  {
    id: 'p1-rules',
    phase: 1,
    phaseTitle: 'Phase 1 · Eligibility research',
    label: 'Check official verification provider rules and accepted document formats',
    completed: false,
  },
  {
    id: 'p2-active',
    phase: 2,
    phaseTitle: 'Phase 2 · MTN student verification',
    label: 'Confirm whether existing MTN Skills Academy AI Basics enrolment is active',
    completed: false,
  },
  {
    id: 'p2-proof',
    phase: 2,
    phaseTitle: 'Phase 2 · MTN student verification',
    label: 'Request genuine enrolment confirmation from MTN Skills Academy if available',
    completed: false,
  },
  {
    id: 'p2-fit',
    phase: 2,
    phaseTitle: 'Phase 2 · MTN student verification',
    label: 'Verify whether MTN documentation satisfies Google verification provider criteria',
    completed: false,
  },
  {
    id: 'p3-curriculum',
    phase: 3,
    phaseTitle: 'Phase 3 · Lukulu Academy',
    label: 'Finalise FL Studio, Music Business, Theory and DAW Simulator curriculum',
    completed: false,
  },
  {
    id: 'p3-enrolment',
    phase: 3,
    phaseTitle: 'Phase 3 · Lukulu Academy',
    label: 'Establish genuine student intake, payment records and attendance tracking',
    completed: false,
  },
  {
    id: 'p3-access',
    phase: 3,
    phaseTitle: 'Phase 3 · Lukulu Academy',
    label: 'Implement verified student accounts and digital learning access',
    completed: false,
  },
  {
    id: 'p4-apply',
    phase: 4,
    phaseTitle: 'Phase 4 · Application',
    label: 'Complete official Google AI Student Offer application with accurate data',
    completed: false,
  },
  {
    id: 'p4-docs',
    phase: 4,
    phaseTitle: 'Phase 4 · Application',
    label: 'Submit only authentic supporting documents issued by a qualifying institution',
    completed: false,
  },
  {
    id: 'p4-outcome',
    phase: 4,
    phaseTitle: 'Phase 4 · Application',
    label: 'Record the verification decision made by Google or its verification provider',
    completed: false,
  },
];

export const INITIAL_EVIDENCE_ITEMS: EvidenceItem[] = [
  {
    id: 'ev-mtn-enrolment',
    title: 'MTN Skills Academy — AI Basics enrolment confirmation',
    source: 'MTN Skills Academy',
    classification: 'outstanding_document',
    status: 'outstanding',
    notes: 'Course URL identified; available MTN proof of enrolment is currently none.',
    url: 'https://skillsacademy.mtn.com/courses/ai-basics',
  },
  {
    id: 'ev-lukulu-enrolment',
    title: 'Lukulu Academy — Official student registration record',
    source: 'Lukulu Academy (South Africa)',
    classification: 'outstanding_document',
    status: 'outstanding',
    notes: 'Programme is currently in planning and preparation. No official registration issued yet.',
  },
  {
    id: 'ev-student-id',
    title: 'Institution-issued student identification',
    source: 'Qualifying Education Provider',
    classification: 'outstanding_document',
    status: 'outstanding',
    notes: 'Must be genuinely issued by an institution accepted by the verification provider.',
  },
  {
    id: 'ev-participation',
    title: 'Current course registration or participation documentation',
    source: 'Qualifying Education Provider',
    classification: 'outstanding_document',
    status: 'outstanding',
    notes: 'Dated participation or attendance record for the active academic period.',
  },
  {
    id: 'ev-provider-extra',
    title: 'Verification provider supplementary document (if requested)',
    source: 'Google Verification Provider',
    classification: 'verification_decision',
    status: 'outstanding',
    notes: 'Subject to Google and its verification provider rules once Phase 1 is confirmed.',
  },
];

export const GOVERNANCE_LEDGER: GovernanceRecordItem[] = [
  {
    id: 'gov-1',
    classification: 'confirmed_fact',
    statement: 'MTN Skills Academy identified as an existing learning platform',
    detail: 'AI Basics course page documented for Phase 2 eligibility and enrolment verification.',
    url: 'https://skillsacademy.mtn.com/courses/ai-basics',
  },
  {
    id: 'gov-2',
    classification: 'confirmed_fact',
    statement: 'Available MTN proof of enrolment: currently none',
    detail: 'No official confirmation letter or transcript from MTN is currently on file.',
  },
  {
    id: 'gov-3',
    classification: 'proposed_programme',
    statement: 'Lukulu Academy curriculum & student portal in planning and preparation',
    detail: 'Covers FL Studio, music business, production theory, assignments, DAW Simulator exercises, and optional 1-on-1 or hourly online lessons.',
  },
  {
    id: 'gov-4',
    classification: 'actual_enrolment',
    statement: 'Verified qualifying student enrolment: none confirmed yet',
    detail: 'Creating a web application form or planning a syllabus does not automatically establish eligibility for a student discount.',
  },
  {
    id: 'gov-5',
    classification: 'verification_decision',
    statement: 'Google AI Student Offer decision: not yet submitted',
    detail: 'Final eligibility decisions rest solely with Google or its appointed verification provider under authentic document rules.',
  },
];

export function validateStudentApplication(
  input: StudentApplicationInput,
): { valid: true } | { valid: false; errors: Partial<Record<keyof StudentApplicationInput, string>> } {
  const errors: Partial<Record<keyof StudentApplicationInput, string>> = {};

  if (input.fullName.trim().length < 2 || input.fullName.trim().length > 100) {
    errors.fullName = 'Enter your full legal name (2 to 100 characters).';
  }

  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (input.phone.trim().length < 7 || input.phone.trim().length > 30) {
    errors.phone = 'Enter a valid contact phone or WhatsApp number.';
  }

  if (!input.province.trim()) {
    errors.province = 'Select your province or region.';
  }

  if (input.selectedTracks.length === 0) {
    errors.selectedTracks = 'Select at least one Lukulu Academy course track.';
  }

  if (input.includeHourlyLessons && (input.hourlyLessonsPerMonth < 1 || input.hourlyLessonsPerMonth > 40)) {
    errors.hourlyLessonsPerMonth = 'Hourly online lessons must be between 1 and 40 hours per month.';
  }

  if (input.learningGoal.trim().length < 15) {
    errors.learningGoal = 'Describe your musical goals in at least 15 characters.';
  }

  if (!input.truthDeclarationAccepted) {
    errors.truthDeclarationAccepted =
      'Confirm that your details are accurate and that this application does not constitute verified student discount eligibility.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }
  return { valid: true };
}

export function calculateProgrammePlan(input: Pick<
  StudentApplicationInput,
  'selectedTracks' | 'paymentPlan' | 'includeIndividualSessions' | 'includeHourlyLessons' | 'hourlyLessonsPerMonth'
>) {
  const plan = PAYMENT_PLANS.find((p) => p.id === input.paymentPlan) ?? PAYMENT_PLANS[0];
  const baseMonthlyZar = plan.monthlyZar;
  const hourlyHours = input.includeHourlyLessons ? Math.max(0, Math.min(40, input.hourlyLessonsPerMonth)) : 0;
  const estimatedHourlyZar = hourlyHours * HOURLY_LESSON_RATE_ZAR;
  const estimatedTotalMonthlyZar = baseMonthlyZar + estimatedHourlyZar;
  const tracks = PROGRAMME_TRACKS.filter((t) => input.selectedTracks.includes(t.id));
  const maxWeeks = tracks.reduce((max, t) => Math.max(max, t.durationWeeks), 0);

  return {
    planLabel: plan.label,
    baseMonthlyZar,
    hourlyHours,
    estimatedHourlyZar,
    estimatedTotalMonthlyZar,
    trackCount: tracks.length,
    maxWeeks,
    hasIndividualSessions: input.includeIndividualSessions,
  };
}

export function createEmptyDawPattern(): DawPattern {
  return {
    kick: Array.from({ length: 16 }, () => false),
    snare: Array.from({ length: 16 }, () => false),
    hat: Array.from({ length: 16 }, () => false),
    logDrum: Array.from({ length: 16 }, () => false),
  };
}

export function getPresetDawPattern(exerciseId: string): DawPattern {
  const pattern = createEmptyDawPattern();
  if (exerciseId === 'ex-afro-groove') {
    [0, 4, 8, 12].forEach((i) => {
      pattern.kick[i] = true;
    });
    [4, 12].forEach((i) => {
      pattern.snare[i] = true;
    });
    [2, 6, 10, 14].forEach((i) => {
      pattern.hat[i] = true;
    });
    return pattern;
  }
  if (exerciseId === 'ex-amapiano-log') {
    [0, 4, 8, 12].forEach((i) => {
      pattern.kick[i] = true;
    });
    [4, 12].forEach((i) => {
      pattern.snare[i] = true;
    });
    [2, 6, 10, 14].forEach((i) => {
      pattern.hat[i] = true;
    });
    [3, 7, 11, 14].forEach((i) => {
      pattern.logDrum[i] = true;
    });
    return pattern;
  }
  // ex-hiphop-boom
  [0, 7, 10].forEach((i) => {
    pattern.kick[i] = true;
  });
  [4, 12].forEach((i) => {
    pattern.snare[i] = true;
  });
  [0, 2, 4, 6, 8, 10, 12, 14].forEach((i) => {
    pattern.hat[i] = true;
  });
  return pattern;
}

export function toggleDawStep(pattern: DawPattern, track: DawTrackName, stepIndex: number): DawPattern {
  if (stepIndex < 0 || stepIndex >= 16) return pattern;
  return {
    ...pattern,
    [track]: pattern[track].map((val, idx) => (idx === stepIndex ? !val : val)),
  };
}

export function evaluateDawExercise(
  exercise: DawExerciseDefinition,
  pattern: DawPattern,
  selectedChord: string,
): { passed: boolean; feedback: string[]; activeCounts: Record<DawTrackName, number> } {
  const activeCounts: Record<DawTrackName, number> = {
    kick: pattern.kick.filter(Boolean).length,
    snare: pattern.snare.filter(Boolean).length,
    hat: pattern.hat.filter(Boolean).length,
    logDrum: pattern.logDrum.filter(Boolean).length,
  };

  const feedback: string[] = [];

  (Object.keys(exercise.minActiveSteps) as DawTrackName[]).forEach((track) => {
    const required = exercise.minActiveSteps[track];
    if (activeCounts[track] < required) {
      feedback.push(`Add at least ${required} active steps on ${track} (currently ${activeCounts[track]}).`);
    }
  });

  if (selectedChord !== exercise.expectedChord) {
    feedback.push(`Select the matching theory voicing: ${exercise.expectedChord}.`);
  }

  return {
    passed: feedback.length === 0,
    feedback,
    activeCounts,
  };
}

export function evaluateOfferReadiness(
  tasks: PhaseTask[],
  evidence: EvidenceItem[],
  hasSubmittedApplication: boolean,
): {
  statusLabel: 'Not yet eligible for submission' | 'Phase checks in progress' | 'Ready for provider submission check';
  completedTasks: number;
  totalTasks: number;
  authenticDocumentsCount: number;
  outstandingDocumentsCount: number;
  blockers: string[];
} {
  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;
  const authenticDocumentsCount = evidence.filter(
    (e) => e.status === 'obtained_authentic' || e.status === 'submitted',
  ).length;
  const outstandingDocumentsCount = evidence.filter(
    (e) => e.status === 'outstanding' || e.status === 'requested',
  ).length;

  const phase1Done = tasks.filter((t) => t.phase === 1).every((t) => t.completed);
  const phase2Or3EvidenceReady = evidence.some(
    (e) =>
      (e.id === 'ev-mtn-enrolment' || e.id === 'ev-lukulu-enrolment') &&
      (e.status === 'obtained_authentic' || e.status === 'submitted'),
  );

  const blockers: string[] = [];
  if (!phase1Done) {
    blockers.push('Phase 1 eligibility terms, country list, and provider verification rules are not yet confirmed.');
  }
  if (!phase2Or3EvidenceReady) {
    blockers.push('No authentic proof of active enrolment from MTN Skills Academy or an accredited Lukulu intake is on file.');
  }
  if (!hasSubmittedApplication) {
    blockers.push('No student enrolment application record has been submitted in the Lukulu portal.');
  }

  const statusLabel =
    blockers.length === 0
      ? 'Ready for provider submission check'
      : completedTasks > 0 || hasSubmittedApplication
        ? 'Phase checks in progress'
        : 'Not yet eligible for submission';

  return {
    statusLabel,
    completedTasks,
    totalTasks,
    authenticDocumentsCount,
    outstandingDocumentsCount,
    blockers,
  };
}

export function summarizeGovernanceCounts(items: GovernanceRecordItem[]) {
  return {
    confirmedFacts: items.filter((i) => i.classification === 'confirmed_fact').length,
    proposedProgrammes: items.filter((i) => i.classification === 'proposed_programme').length,
    actualEnrolments: items.filter((i) => i.classification === 'actual_enrolment').length,
    outstandingDocuments: items.filter((i) => i.classification === 'outstanding_document').length,
    verificationDecisions: items.filter((i) => i.classification === 'verification_decision').length,
  };
}

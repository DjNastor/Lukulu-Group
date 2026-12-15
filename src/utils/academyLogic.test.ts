import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProgrammePlan,
  createEmptyDawPattern,
  DAW_EXERCISES,
  evaluateDawExercise,
  evaluateOfferReadiness,
  getPresetDawPattern,
  GOVERNANCE_LEDGER,
  INITIAL_EVIDENCE_ITEMS,
  INITIAL_PHASE_TASKS,
  summarizeGovernanceCounts,
  toggleDawStep,
  validateStudentApplication,
  type StudentApplicationInput,
} from './academyLogic';

const validInput: StudentApplicationInput = {
  fullName: 'Thabo Ndlovu',
  email: 'thabo@example.co.za',
  phone: '+27 82 555 0199',
  province: 'Gauteng',
  experienceLevel: 'beginner',
  selectedTracks: ['fl-studio', 'music-business'],
  paymentPlan: 'pro-349',
  includeIndividualSessions: true,
  includeHourlyLessons: true,
  hourlyLessonsPerMonth: 2,
  learningGoal: 'Complete an Afro House EP and learn beat licensing.',
  truthDeclarationAccepted: true,
};

test('validateStudentApplication accepts complete honest application', () => {
  const result = validateStudentApplication(validInput);
  assert.equal(result.valid, true);
});

test('validateStudentApplication rejects missing truth declaration and invalid email', () => {
  const result = validateStudentApplication({
    ...validInput,
    email: 'invalid-email',
    selectedTracks: [],
    truthDeclarationAccepted: false,
  });
  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.ok(result.errors.email);
    assert.ok(result.errors.selectedTracks);
    assert.ok(result.errors.truthDeclarationAccepted);
  }
});

test('calculateProgrammePlan computes base membership plus hourly lessons', () => {
  const summary = calculateProgrammePlan(validInput);
  assert.equal(summary.baseMonthlyZar, 349);
  assert.equal(summary.hourlyHours, 2);
  assert.equal(summary.estimatedHourlyZar, 700);
  assert.equal(summary.estimatedTotalMonthlyZar, 1049);
  assert.equal(summary.maxWeeks, 6);
});

test('DAW step toggle and exercise evaluation enforce beat and theory rules', () => {
  const exercise = DAW_EXERCISES[1]; // Amapiano
  const empty = createEmptyDawPattern();
  const failResult = evaluateDawExercise(exercise, empty, 'A Minor (A - C - E)');
  assert.equal(failResult.passed, false);
  assert.ok(failResult.feedback.length >= 3);

  const preset = getPresetDawPattern(exercise.id);
  const passResult = evaluateDawExercise(exercise, preset, exercise.expectedChord);
  assert.equal(passResult.passed, true);
  assert.equal(passResult.feedback.length, 0);

  const toggled = toggleDawStep(empty, 'kick', 0);
  assert.equal(toggled.kick[0], true);
  assert.equal(empty.kick[0], false);
});

test('evaluateOfferReadiness stays blocked until Phase 1 and authentic enrolment proof exist', () => {
  const initial = evaluateOfferReadiness(INITIAL_PHASE_TASKS, INITIAL_EVIDENCE_ITEMS, false);
  assert.equal(initial.statusLabel, 'Not yet eligible for submission');
  assert.equal(initial.authenticDocumentsCount, 0);
  assert.equal(initial.blockers.length, 3);

  const phase1Completed = INITIAL_PHASE_TASKS.map((task) =>
    task.phase === 1 ? { ...task, completed: true } : task,
  );
  const withAuthenticMtn = INITIAL_EVIDENCE_ITEMS.map((item) =>
    item.id === 'ev-mtn-enrolment' ? { ...item, status: 'obtained_authentic' as const } : item,
  );
  const ready = evaluateOfferReadiness(phase1Completed, withAuthenticMtn, true);
  assert.equal(ready.statusLabel, 'Ready for provider submission check');
  assert.equal(ready.blockers.length, 0);
});

test('summarizeGovernanceCounts separates confirmed facts from proposed programmes', () => {
  const counts = summarizeGovernanceCounts(GOVERNANCE_LEDGER);
  assert.equal(counts.confirmedFacts, 2);
  assert.equal(counts.proposedProgrammes, 1);
  assert.equal(counts.actualEnrolments, 1);
  assert.equal(counts.verificationDecisions, 1);
});

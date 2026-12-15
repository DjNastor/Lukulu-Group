import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACADEMY_CURRICULUM_MODULES,
  computeOverallDashboardMetrics,
  computeTrackProgress,
  createDefaultDashboardState,
  createSampleStudentPreviewState,
  cycleModuleStatus,
  deriveEnrollmentStatusBanner,
  filterCurriculumModules,
  normalizeDashboardState,
  validateAssignmentSubmission,
  validateLiveSessionInput,
} from './academyDashboardLogic';

test('cycleModuleStatus advances cleanly through not_started, in_progress, and completed', () => {
  assert.equal(cycleModuleStatus('not_started'), 'in_progress');
  assert.equal(cycleModuleStatus('in_progress'), 'completed');
  assert.equal(cycleModuleStatus('completed'), 'not_started');
});

test('computeTrackProgress counts explicit completions and DAW Simulator matches accurately', () => {
  const track = computeTrackProgress(
    'fl-studio',
    {
      'fl-m1': { status: 'completed', note: 'Done', updatedAt: '2026-12-14T00:00:00Z' },
      'fl-m3': { status: 'in_progress', note: 'Working', updatedAt: '2026-12-14T00:00:00Z' },
    },
    ['ex-afro-groove'],
  );

  assert.equal(track.totalModules, 6);
  assert.equal(track.completedModules, 2); // fl-m1 explicit + fl-m2 via ex-afro-groove
  assert.equal(track.inProgressModules, 1);
  assert.equal(track.percentComplete, 33);
  assert.equal(track.nextModule?.id, 'fl-m3');
});

test('computeOverallDashboardMetrics aggregates hours, modules, and assignments across enrolled tracks', () => {
  const sample = createSampleStudentPreviewState();
  const metrics = computeOverallDashboardMetrics(sample);

  assert.equal(metrics.activeTrackCount, 3);
  assert.equal(metrics.totalEnrolledModules, 15); // 6 fl-studio + 5 music-business + 4 production-theory
  assert.equal(metrics.completedModules, 3);
  assert.equal(metrics.inProgressModules, 2);
  assert.equal(metrics.overallPercent, 20);
  assert.equal(metrics.submittedAssignmentsCount, 2);
  assert.equal(metrics.scheduledSessionsCount, 1);
  assert.equal(metrics.loggedMinutes, 90); // 45 attendance + 45 completed liveSession
  assert.equal(metrics.totalHoursFormatted, '1.5 hrs');
});

test('filterCurriculumModules filters by enrolled tracks, status, and search query', () => {
  const sample = createSampleStudentPreviewState();
  const filtered = filterCurriculumModules(ACADEMY_CURRICULUM_MODULES, {
    enrolledTracks: sample.enrolledTracks,
    trackFilter: 'enrolled',
    statusFilter: 'completed',
    query: 'channel',
    moduleProgress: sample.moduleProgress,
    completedExerciseIds: sample.completedExerciseIds,
  });

  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'fl-m1');
});

test('validateAssignmentSubmission and validateLiveSessionInput reject invalid payloads', () => {
  assert.equal(validateAssignmentSubmission({ submissionNote: 'short', projectLink: '' }).valid, false);
  assert.equal(
    validateAssignmentSubmission({ submissionNote: 'Completed full WAV stem pack', projectLink: 'ftp://bad.link' }).valid,
    false,
  );
  assert.equal(
    validateAssignmentSubmission({
      submissionNote: 'Completed 120 BPM groove and stem export',
      projectLink: 'https://drive.google.com/drive/folders/abc',
    }).valid,
    true,
  );

  assert.equal(validateLiveSessionInput({ topic: 'Mix', date: '2026-12-15', minutes: 60 }).valid, false);
  assert.equal(validateLiveSessionInput({ topic: '1-on-1 Mixing Check', date: 'bad-date', minutes: 60 }).valid, false);
  assert.equal(validateLiveSessionInput({ topic: '1-on-1 Mixing Check', date: '2026-12-15', minutes: 5 }).valid, false);
  assert.equal(validateLiveSessionInput({ topic: '1-on-1 Mixing Check', date: '2026-12-15', minutes: 60 }).valid, true);
});

test('normalizeDashboardState preserves safe defaults and rejects fabricated or malformed fields', () => {
  const normalized = normalizeDashboardState({
    enrolledTracks: ['fl-studio', 'non-existent-track'],
    selectedPaymentPlan: 'invented-plan',
    hourlyLessonsPerMonth: 999,
  });

  assert.deepEqual(normalized.enrolledTracks, ['fl-studio']);
  assert.equal(normalized.selectedPaymentPlan, 'proposed-10k-3month');
  assert.equal(normalized.hourlyLessonsPerMonth, 40);

  const defaults = createDefaultDashboardState();
  const banner = deriveEnrollmentStatusBanner({
    submittedApplication: defaults.submittedApplication,
    verifiedMembershipItemId: null,
    verifiedMembershipStatus: null,
    isSamplePreview: false,
  });
  assert.equal(banner.tone, 'draft');
  assert.match(banner.officialDocsStatus, /Not issued/i);
});

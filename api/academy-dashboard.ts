import fs from 'node:fs';
import path from 'node:path';
import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { jsonBodyError, readJsonBody, sendJson } from './_lib/http.js';
import {
  canAccessApplicationRecord,
  createApplicantDigest,
  verifyAuthenticatedActor,
} from './_lib/applicationSecurity.js';

const VALID_TRACKS = new Set([
  'fl-studio',
  'music-business',
  'production-theory',
  'reason-certificate',
]);

const VALID_PLANS = new Set([
  'free-intro',
  'basic-149',
  'pro-349',
  'vip-999',
  'hourly-only',
  'proposed-10k-3month',
]);

const VALID_MODULE_STATUS = new Set(['not_started', 'in_progress', 'completed']);
const VALID_ASSIGNMENT_STATUS = new Set(['not_started', 'submitted', 'feedback_ready']);
const VALID_SESSION_TYPES = new Set(['individual_1on1', 'hourly_live', 'self_paced']);
const VALID_SESSION_STATUS = new Set(['scheduled', 'attended', 'completed']);

interface StoredProgressRecord {
  ownerDigest: string;
  enrolledTracks: string[];
  selectedPaymentPlan: string;
  includeIndividualSessions: boolean;
  includeHourlyLessons: boolean;
  hourlyLessonsPerMonth: number;
  moduleProgress: Record<string, { status: string; note: string; updatedAt: string }>;
  assignmentSubmissions: Record<
    string,
    { status: string; submissionNote: string; projectLink: string; updatedAt: string }
  >;
  liveSessions: Array<{
    id: string;
    date: string;
    topic: string;
    trackId: string;
    sessionType: string;
    status: string;
    minutes: number;
    notes: string;
  }>;
  completedExerciseIds: string[];
  updatedAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DASHBOARD_STORE_PATH = path.resolve(DATA_DIR, 'academy-dashboards.json');
const APPLICATIONS_STORE_PATH = path.resolve(DATA_DIR, 'academy-applications.json');
const memoryDashboardMap = new Map<string, StoredProgressRecord>();

function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return Array.from(value, (ch) => {
    const code = ch.charCodeAt(0);
    return code <= 31 || code === 127 ? ' ' : ch;
  })
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function cleanHttpUrl(value: unknown): string {
  const text = cleanText(value, 300);
  if (!text) return '';
  try {
    const parsed = new URL(text);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function loadDashboardMap(): Map<string, StoredProgressRecord> {
  if (memoryDashboardMap.size > 0) return memoryDashboardMap;
  try {
    if (!DASHBOARD_STORE_PATH.startsWith(DATA_DIR + path.sep) || !fs.existsSync(DASHBOARD_STORE_PATH)) {
      return memoryDashboardMap;
    }
    const parsed = JSON.parse(fs.readFileSync(DASHBOARD_STORE_PATH, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return memoryDashboardMap;
    for (const [key, val] of Object.entries(parsed)) {
      if (val && typeof val === 'object') {
        memoryDashboardMap.set(key, val as StoredProgressRecord);
      }
    }
  } catch {
    // Keep empty memory store on parse failure
  }
  return memoryDashboardMap;
}

function saveDashboardRecord(record: StoredProgressRecord) {
  const map = loadDashboardMap();
  map.set(record.ownerDigest, record);
  try {
    if (!DASHBOARD_STORE_PATH.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(
      DASHBOARD_STORE_PATH,
      JSON.stringify(Object.fromEntries(map.entries()), null, 2),
      'utf8',
    );
  } catch {
    // Non-fatal on read-only runtimes
  }
}

function loadOwnerApplications(actor: { email: string; isStaff: boolean }) {
  try {
    if (!APPLICATIONS_STORE_PATH.startsWith(DATA_DIR + path.sep) || !fs.existsSync(APPLICATIONS_STORE_PATH)) {
      return [];
    }
    const parsed = JSON.parse(fs.readFileSync(APPLICATIONS_STORE_PATH, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as { email?: unknown }).email === 'string' &&
              (actor.email.toLowerCase() === String((item as { email: string }).email).toLowerCase() ||
                canAccessApplicationRecord(actor, String((item as { email: string }).email))),
          ),
      )
      .slice(0, 10);
  } catch {
    return [];
  }
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  const actor = await verifyAuthenticatedActor(request);
  if (!actor) {
    return sendJson(response, 401, {
      error: 'Authentication required to load or sync Academy student progress.',
      code: 'AUTH_REQUIRED',
    });
  }

  const ownerDigest = createApplicantDigest(actor.email);

  if (request.method === 'GET') {
    const map = loadDashboardMap();
    const record = map.get(ownerDigest) ?? null;
    const applications = loadOwnerApplications({ email: actor.email, isStaff: false });

    return sendJson(response, 200, {
      account: {
        provider: actor.provider,
        email: actor.email,
      },
      dashboard: record,
      latestApplication: applications[0] ?? null,
    });
  }

  if (request.method !== 'PUT') {
    response.setHeader('Allow', 'GET, PUT');
    return sendJson(response, 405, { error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody<Record<string, unknown>>(request, 64_000);
  } catch (error) {
    return jsonBodyError(response, error);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(response, 400, {
      error: 'Invalid Academy dashboard payload.',
      code: 'INVALID_PAYLOAD',
    });
  }

  const enrolledTracks = Array.isArray(body.enrolledTracks)
    ? Array.from(
        new Set(
          body.enrolledTracks.filter(
            (id): id is string => typeof id === 'string' && VALID_TRACKS.has(id),
          ),
        ),
      )
    : [];

  if (enrolledTracks.length === 0) {
    return sendJson(response, 400, {
      error: 'Select at least one Lukulu Academy track.',
      code: 'INVALID_TRACKS',
    });
  }

  const selectedPaymentPlan =
    typeof body.selectedPaymentPlan === 'string' && VALID_PLANS.has(body.selectedPaymentPlan)
      ? body.selectedPaymentPlan
      : 'proposed-10k-3month';

  const hourlyLessonsPerMonth = Math.max(
    0,
    Math.min(40, Math.round(Number(body.hourlyLessonsPerMonth ?? 0) || 0)),
  );

  const moduleProgress: StoredProgressRecord['moduleProgress'] = {};
  if (body.moduleProgress && typeof body.moduleProgress === 'object' && !Array.isArray(body.moduleProgress)) {
    for (const [key, val] of Object.entries(body.moduleProgress).slice(0, 60)) {
      if (!val || typeof val !== 'object') continue;
      const entry = val as Record<string, unknown>;
      const status =
        typeof entry.status === 'string' && VALID_MODULE_STATUS.has(entry.status)
          ? entry.status
          : 'not_started';
      moduleProgress[cleanText(key, 40)] = {
        status,
        note: cleanText(entry.note, 500),
        updatedAt: new Date().toISOString(),
      };
    }
  }

  const assignmentSubmissions: StoredProgressRecord['assignmentSubmissions'] = {};
  if (
    body.assignmentSubmissions &&
    typeof body.assignmentSubmissions === 'object' &&
    !Array.isArray(body.assignmentSubmissions)
  ) {
    for (const [key, val] of Object.entries(body.assignmentSubmissions).slice(0, 30)) {
      if (!val || typeof val !== 'object') continue;
      const entry = val as Record<string, unknown>;
      const status =
        typeof entry.status === 'string' && VALID_ASSIGNMENT_STATUS.has(entry.status)
          ? entry.status
          : 'not_started';
      assignmentSubmissions[cleanText(key, 40)] = {
        status,
        submissionNote: cleanText(entry.submissionNote, 800),
        projectLink: cleanHttpUrl(entry.projectLink),
        updatedAt: new Date().toISOString(),
      };
    }
  }

  const liveSessions: StoredProgressRecord['liveSessions'] = [];
  if (Array.isArray(body.liveSessions)) {
    for (const item of body.liveSessions.slice(0, 50)) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const topic = cleanText(entry.topic, 140);
      const date = cleanText(entry.date, 20);
      if (topic.length < 5 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const trackId =
        typeof entry.trackId === 'string' && VALID_TRACKS.has(entry.trackId)
          ? entry.trackId
          : enrolledTracks[0];
      const sessionType =
        typeof entry.sessionType === 'string' && VALID_SESSION_TYPES.has(entry.sessionType)
          ? entry.sessionType
          : 'self_paced';
      const status =
        typeof entry.status === 'string' && VALID_SESSION_STATUS.has(entry.status)
          ? entry.status
          : 'scheduled';
      const minutes = Math.max(15, Math.min(240, Math.round(Number(entry.minutes ?? 45) || 45)));
      liveSessions.push({
        id: cleanText(entry.id, 60) || `ses-${Date.now()}`,
        date,
        topic,
        trackId,
        sessionType,
        status,
        minutes,
        notes: cleanText(entry.notes, 300),
      });
    }
  }

  const completedExerciseIds = Array.isArray(body.completedExerciseIds)
    ? Array.from(
        new Set(
          body.completedExerciseIds
            .filter((id): id is string => typeof id === 'string')
            .map((id) => cleanText(id, 40))
            .filter(Boolean),
        ),
      ).slice(0, 20)
    : [];

  const record: StoredProgressRecord = {
    ownerDigest,
    enrolledTracks,
    selectedPaymentPlan,
    includeIndividualSessions: body.includeIndividualSessions === true,
    includeHourlyLessons: body.includeHourlyLessons === true,
    hourlyLessonsPerMonth,
    moduleProgress,
    assignmentSubmissions,
    liveSessions,
    completedExerciseIds,
    updatedAt: new Date().toISOString(),
  };

  saveDashboardRecord(record);

  return sendJson(response, 200, {
    dashboard: record,
    syncedAt: record.updatedAt,
  });
}

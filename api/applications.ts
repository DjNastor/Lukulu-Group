import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { jsonBodyError, readJsonBody, sendJson } from './_lib/http.js';
import { supabaseAdminRequest } from './_lib/supabase.js';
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
const VALID_LEVELS = new Set(['beginner', 'intermediate', 'advanced']);

type ApplicationPayload = Record<string, unknown>;

export interface StoredApplication {
  referenceId: string;
  applicantDigest: string;
  userId: string | null;
  fullName: string;
  email: string;
  phone: string;
  province: string;
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  selectedTracks: string[];
  paymentPlan: string;
  includeIndividualSessions: boolean;
  includeHourlyLessons: boolean;
  hourlyLessonsPerMonth: number;
  learningGoal: string;
  truthDeclarationAccepted: boolean;
  submittedAt: string;
  enrolmentStatus: 'pending_review' | 'programme_in_planning';
  paymentStatus: 'not_billed' | 'pending_checkout' | 'not_applicable';
  officialDocumentStatus: 'not_issued';
  storageMode: 'server';
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'academy-applications.json');
// Server-side in-memory store avoids relying solely on unencrypted flat files when Supabase is unconfigured
const memoryApplicationStore: StoredApplication[] = [];

function cleanText(value: unknown, min: number, max: number) {
  if (typeof value !== 'string') return null;
  const clean = Array.from(value, (character) => {
    const code = character.charCodeAt(0);
    return code <= 31 || code === 127 ? ' ' : character;
  })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length >= min && clean.length <= max ? clean : null;
}

function readStoredApplications(): StoredApplication[] {
  if (memoryApplicationStore.length > 0) {
    return memoryApplicationStore;
  }
  try {
    if (!STORE_PATH.startsWith(DATA_DIR + path.sep) || !fs.existsSync(STORE_PATH)) {
      return [];
    }
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    const normalized = parsed as StoredApplication[];
    memoryApplicationStore.push(...normalized.slice(0, 100));
    return memoryApplicationStore;
  } catch {
    return [];
  }
}

function persistApplication(record: StoredApplication) {
  const existing = readStoredApplications();
  const updated = [record, ...existing].slice(0, 100);
  memoryApplicationStore.length = 0;
  memoryApplicationStore.push(...updated);

  try {
    if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(updated, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only serverless runtimes; Supabase enquiry forwarding remains primary when configured
  }
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method === 'GET') {
    const actor = await verifyAuthenticatedActor(request);
    if (!actor) {
      return sendJson(response, 401, {
        error: 'Sign in with your Lukulu account to view your submitted applications.',
        code: 'AUTH_REQUIRED',
      });
    }

    const items = readStoredApplications()
      .filter((item) => canAccessApplicationRecord(actor, item.email))
      .map((item) => ({
        referenceId: item.referenceId,
        fullName: item.fullName,
        province: item.province,
        selectedTracks: item.selectedTracks,
        paymentPlan: item.paymentPlan,
        includeIndividualSessions: item.includeIndividualSessions,
        includeHourlyLessons: item.includeHourlyLessons,
        hourlyLessonsPerMonth: item.hourlyLessonsPerMonth,
        submittedAt: item.submittedAt,
        enrolmentStatus: item.enrolmentStatus,
        paymentStatus: item.paymentStatus,
        officialDocumentStatus: item.officialDocumentStatus,
      }));

    return sendJson(response, 200, {
      applications: items,
      scope: actor.isStaff ? 'staff' : 'owner',
    });
  }

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST');
    return sendJson(response, 405, { error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
  }

  let body: ApplicationPayload;
  try {
    body = await readJsonBody<ApplicationPayload>(request, 24_000);
  } catch (error) {
    return jsonBodyError(response, error);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(response, 400, {
      error: 'Invalid application payload.',
      code: 'INVALID_APPLICATION',
    });
  }

  const actor = await verifyAuthenticatedActor(request);

  const fullName = cleanText(body.fullName, 2, 100);
  const email = cleanText(body.email, 5, 254)?.toLowerCase() ?? null;
  const phone = cleanText(body.phone, 7, 30);
  const province = cleanText(body.province, 2, 60);
  const experienceLevel =
    typeof body.experienceLevel === 'string' && VALID_LEVELS.has(body.experienceLevel)
      ? (body.experienceLevel as StoredApplication['experienceLevel'])
      : null;
  const selectedTracks = Array.isArray(body.selectedTracks)
    ? Array.from(
        new Set(
          body.selectedTracks.filter(
            (item): item is string => typeof item === 'string' && VALID_TRACKS.has(item),
          ),
        ),
      )
    : [];
  const paymentPlan =
    typeof body.paymentPlan === 'string' && VALID_PLANS.has(body.paymentPlan)
      ? body.paymentPlan
      : null;
  const includeIndividualSessions = body.includeIndividualSessions === true;
  const includeHourlyLessons = body.includeHourlyLessons === true;
  const rawHours = Number(body.hourlyLessonsPerMonth ?? 0);
  const hourlyLessonsPerMonth = includeHourlyLessons
    ? Number.isFinite(rawHours)
      ? Math.round(rawHours)
      : -1
    : 0;
  const learningGoal = cleanText(body.learningGoal, 15, 1500);
  const truthDeclarationAccepted = body.truthDeclarationAccepted === true;

  if (!fullName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return sendJson(response, 400, {
      error: 'Check your name and email address.',
      code: 'INVALID_IDENTITY',
    });
  }
  if (!phone || !province || !experienceLevel) {
    return sendJson(response, 400, {
      error: 'Check your phone, province, and experience level.',
      code: 'INVALID_CONTACT',
    });
  }
  if (selectedTracks.length === 0 || !paymentPlan) {
    return sendJson(response, 400, {
      error: 'Select at least one course track and a payment option.',
      code: 'INVALID_COURSE',
    });
  }
  if (includeHourlyLessons && (hourlyLessonsPerMonth < 1 || hourlyLessonsPerMonth > 40)) {
    return sendJson(response, 400, {
      error: 'Hourly lessons must be between 1 and 40 hours per month.',
      code: 'INVALID_HOURS',
    });
  }
  if (!learningGoal || !truthDeclarationAccepted) {
    return sendJson(response, 400, {
      error: 'Provide your learning goals and confirm the accuracy declaration.',
      code: 'INVALID_DECLARATION',
    });
  }

  const id = randomUUID();
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const referenceId = `LAR-APP-${date}-${id.slice(0, 6).toUpperCase()}`;

  const record: StoredApplication = {
    referenceId,
    applicantDigest: createApplicantDigest(email),
    userId: actor?.userId ?? null,
    fullName,
    email,
    phone,
    province,
    experienceLevel,
    selectedTracks,
    paymentPlan,
    includeIndividualSessions,
    includeHourlyLessons,
    hourlyLessonsPerMonth,
    learningGoal,
    truthDeclarationAccepted: true,
    submittedAt: new Date().toISOString(),
    enrolmentStatus: 'programme_in_planning',
    paymentStatus: paymentPlan === 'free-intro' ? 'not_applicable' : 'not_billed',
    officialDocumentStatus: 'not_issued',
    storageMode: 'server',
  };

  persistApplication(record);

  await supabaseAdminRequest<unknown[]>('enquiries', {
    method: 'POST',
    body: {
      id,
      reference_id: referenceId,
      name: fullName,
      email,
      phone,
      category: 'academy',
      service: 'remote-course',
      message: `Student application (${selectedTracks.join(', ')}). Plan: ${paymentPlan}. Goal: ${learningGoal}`,
      status: 'new',
    },
    prefer: 'return=minimal',
  }).catch(() => undefined);

  return sendJson(response, 201, {
    application: {
      referenceId: record.referenceId,
      fullName: record.fullName,
      email: record.email,
      phone: record.phone,
      province: record.province,
      experienceLevel: record.experienceLevel,
      selectedTracks: record.selectedTracks,
      paymentPlan: record.paymentPlan,
      includeIndividualSessions: record.includeIndividualSessions,
      includeHourlyLessons: record.includeHourlyLessons,
      hourlyLessonsPerMonth: record.hourlyLessonsPerMonth,
      learningGoal: record.learningGoal,
      truthDeclarationAccepted: record.truthDeclarationAccepted,
      submittedAt: record.submittedAt,
      enrolmentStatus: record.enrolmentStatus,
      paymentStatus: record.paymentStatus,
      officialDocumentStatus: record.officialDocumentStatus,
      storageMode: record.storageMode,
    },
  });
}

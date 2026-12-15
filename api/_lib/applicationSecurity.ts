import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { getBearerToken } from './http.js';
import { verifySupabaseUser } from './supabase.js';

export type VerifiedActor = {
  provider: 'supabase' | 'firebase';
  userId: string;
  email: string;
  isStaff: boolean;
};

type FirebaseLookupResponse = {
  users?: Array<{
    localId?: string;
    email?: string;
    emailVerified?: boolean;
  }>;
};

function readFirebaseApiKey(): string | null {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { apiKey?: unknown };
    return typeof raw.apiKey === 'string' && raw.apiKey.trim() ? raw.apiKey.trim() : null;
  } catch {
    return null;
  }
}

export function getStaffAdminEmails(): Set<string> {
  const configured = process.env.STAFF_ADMIN_EMAILS ?? '';
  return new Set(
    configured
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.includes('@')),
  );
}

export function isStaffEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getStaffAdminEmails().has(email.trim().toLowerCase());
}

export async function verifyFirebaseIdToken(idToken: string): Promise<{ userId: string; email: string } | null> {
  const apiKey = readFirebaseApiKey();
  if (!apiKey || !idToken || idToken.length > 4096) return null;

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(8_000),
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as FirebaseLookupResponse;
    const user = data.users?.[0];
    if (!user?.localId || !user?.email || user.emailVerified !== true) {
      return null;
    }
    return {
      userId: user.localId,
      email: user.email.trim().toLowerCase(),
    };
  } catch {
    return null;
  }
}

export async function verifyAuthenticatedActor(request: IncomingMessage): Promise<VerifiedActor | null> {
  const token = getBearerToken(request);
  if (!token) return null;

  const supabaseResult = await verifySupabaseUser(request);
  if (supabaseResult.status === 'verified' && supabaseResult.user.email) {
    const normalizedEmail = supabaseResult.user.email.trim().toLowerCase();
    return {
      provider: 'supabase',
      userId: supabaseResult.user.id,
      email: normalizedEmail,
      isStaff: isStaffEmail(normalizedEmail),
    };
  }

  const firebaseUser = await verifyFirebaseIdToken(token);
  if (firebaseUser) {
    return {
      provider: 'firebase',
      userId: firebaseUser.userId,
      email: firebaseUser.email,
      isStaff: isStaffEmail(firebaseUser.email),
    };
  }

  return null;
}

export function canAccessApplicationRecord(
  actor: Pick<VerifiedActor, 'email' | 'isStaff'>,
  recordEmail: string,
): boolean {
  if (actor.isStaff) return true;
  return actor.email.trim().toLowerCase() === recordEmail.trim().toLowerCase();
}

export function createApplicantDigest(email: string): string {
  return crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 16);
}

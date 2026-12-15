import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { requireMethod, sendJson } from './_lib/http.js';
import { verifyAuthenticatedActor } from './_lib/applicationSecurity.js';
import { eq, supabaseAdminRequest } from './_lib/supabase.js';

type EnquiryRow = {
  reference_id: string;
  category: string;
  service: string;
  status: string;
  created_at: string;
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (!requireMethod(request, response, 'GET')) return;

  const actor = await verifyAuthenticatedActor(request);
  if (!actor) {
    return sendJson(response, 401, {
      error: 'Authentication required to access your Lukulu account summary.',
      code: 'AUTH_REQUIRED',
    });
  }

  let submissions: EnquiryRow[] = [];
  const enquiryRes = await supabaseAdminRequest<EnquiryRow[]>('enquiries', {
    query: `select=reference_id,category,service,status,created_at&email=${eq(actor.email)}&order=created_at.desc&limit=10`,
  });
  if (enquiryRes.ok && Array.isArray(enquiryRes.data)) {
    submissions = enquiryRes.data;
  }

  return sendJson(response, 200, {
    account: {
      provider: actor.provider,
      email: actor.email,
      isStaff: actor.isStaff,
    },
    submissions,
  });
}

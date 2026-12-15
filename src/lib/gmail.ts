import { clearGoogleDriveAccessToken, DriveUnauthorizedError } from './googleDrive';

export type GmailMessageSummary = {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  labelIds: string[];
};

export type GmailBoxFilter = 'INBOX' | 'SENT' | 'ALL';

function extractHeader(
  headers: Array<{ name?: string; value?: string }> | undefined,
  target: string,
): string {
  const match = headers?.find((item) => item.name?.toLowerCase() === target.toLowerCase());
  return match?.value?.trim() || '';
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export async function listGmailMessages(
  accessToken: string,
  options: { box?: GmailBoxFilter; search?: string } = {},
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams({ maxResults: '12' });
  if (options.box && options.box !== 'ALL') {
    params.set('labelIds', options.box);
  }
  const cleanSearch = options.search?.trim();
  if (cleanSearch) {
    params.set('q', cleanSearch);
  }

  const listResponse = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (listResponse.status === 401) {
    clearGoogleDriveAccessToken();
    throw new DriveUnauthorizedError('Your Gmail session expired. Sign in again to continue.');
  }
  if (!listResponse.ok) {
    throw new Error('Could not load messages from Gmail.');
  }

  const listData = (await listResponse.json()) as {
    messages?: Array<{ id?: string; threadId?: string }>;
  };
  const messageRefs = Array.isArray(listData.messages) ? listData.messages.slice(0, 10) : [];
  if (messageRefs.length === 0) return [];

  const details = await Promise.all(
    messageRefs.map(async (ref) => {
      if (!ref.id) return null;
      const detailResponse = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
          ref.id,
        )}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (detailResponse.status === 401) {
        clearGoogleDriveAccessToken();
        throw new DriveUnauthorizedError('Your Gmail session expired. Sign in again to continue.');
      }
      if (!detailResponse.ok) return null;
      const msg = (await detailResponse.json()) as {
        id?: string;
        threadId?: string;
        snippet?: string;
        labelIds?: string[];
        payload?: { headers?: Array<{ name?: string; value?: string }> };
      };
      return {
        id: msg.id ?? ref.id,
        threadId: msg.threadId ?? ref.threadId ?? '',
        subject: extractHeader(msg.payload?.headers, 'Subject') || '(No subject)',
        from: extractHeader(msg.payload?.headers, 'From') || 'Unknown sender',
        date: extractHeader(msg.payload?.headers, 'Date'),
        snippet: msg.snippet ?? '',
        labelIds: Array.isArray(msg.labelIds) ? msg.labelIds : [],
      } satisfies GmailMessageSummary;
    }),
  );

  return details.filter((item): item is GmailMessageSummary => item !== null);
}

export async function sendGmailMessage(
  accessToken: string,
  payload: { to: string; subject: string; body: string },
): Promise<void> {
  const cleanTo = payload.to.replace(/[\r\n]+/g, ' ').trim();
  const cleanSubject = payload.subject.replace(/[\r\n]+/g, ' ').trim();
  const mimeMessage = [
    `To: ${cleanTo}`,
    `Subject: ${cleanSubject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    payload.body.trim(),
  ].join('\r\n');

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: encodeBase64Url(mimeMessage) }),
  });
  if (response.status === 401) {
    clearGoogleDriveAccessToken();
    throw new DriveUnauthorizedError('Your Gmail session expired. Sign in again to continue.');
  }
  if (!response.ok) {
    throw new Error('Could not send message via Gmail.');
  }
}

export async function trashGmailMessage(accessToken: string, messageId: string): Promise<void> {
  const response = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}/trash`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (response.status === 401) {
    clearGoogleDriveAccessToken();
    throw new DriveUnauthorizedError('Your Gmail session expired. Sign in again to continue.');
  }
  if (!response.ok) {
    throw new Error('Could not move Gmail message to Trash.');
  }
}

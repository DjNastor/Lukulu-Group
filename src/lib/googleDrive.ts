import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.addons.current.action.compose',
  'https://www.googleapis.com/auth/gmail.addons.current.message.action',
  'https://www.googleapis.com/auth/gmail.addons.current.message.metadata',
  'https://www.googleapis.com/auth/gmail.addons.current.message.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.insert',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
  'https://www.googleapis.com/auth/gmail.settings.sharing',
] as const;

export const DRIVE_SCOPES = WORKSPACE_SCOPES;

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function initGoogleDriveAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void,
) {
  return onAuthStateChanged(firebaseAuth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function googleDriveSignIn(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(firebaseAuth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain a Google Drive access token. Please try again.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getGoogleDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearGoogleDriveAccessToken() {
  cachedAccessToken = null;
}

export async function googleDriveSignOut() {
  cachedAccessToken = null;
  await firebaseAuth.signOut();
}

export type DriveFileItem = {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
};

export type DriveFilter = 'all' | 'audio' | 'folders' | 'documents';

export class DriveUnauthorizedError extends Error {
  constructor(message = 'Your Google Drive session expired. Sign in again to continue.') {
    super(message);
    this.name = 'DriveUnauthorizedError';
  }
}

function buildDriveQuery(search: string, filter: DriveFilter) {
  const clauses = ['trashed = false'];
  if (filter === 'folders') {
    clauses.push("mimeType = 'application/vnd.google-apps.folder'");
  } else if (filter === 'audio') {
    clauses.push(
      "(mimeType contains 'audio/' or name contains '.wav' or name contains '.mp3' or name contains '.flp' or name contains '.reason')",
    );
  } else if (filter === 'documents') {
    clauses.push(
      "(mimeType = 'application/pdf' or mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.spreadsheet')",
    );
  }
  const cleanSearch = search.trim().replaceAll("'", "\\'");
  if (cleanSearch) {
    clauses.push(`name contains '${cleanSearch}'`);
  }
  return clauses.join(' and ');
}

export async function listDriveFiles(
  accessToken: string,
  options: { search?: string; filter?: DriveFilter } = {},
): Promise<DriveFileItem[]> {
  const q = buildDriveQuery(options.search ?? '', options.filter ?? 'all');
  const params = new URLSearchParams({
    pageSize: '25',
    orderBy: 'modifiedTime desc',
    q,
    fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink)',
  });
  const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error('Could not load files from Google Drive.');
  }
  const data = (await response.json()) as { files?: DriveFileItem[] };
  return Array.isArray(data.files) ? data.files : [];
}

export async function createDriveFolder(accessToken: string, name: string): Promise<DriveFileItem> {
  const response = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: name.trim(),
        mimeType: 'application/vnd.google-apps.folder',
      }),
    },
  );
  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error('Could not create folder in Google Drive.');
  }
  return (await response.json()) as DriveFileItem;
}

export async function uploadFileToDrive(accessToken: string, file: File): Promise<DriveFileItem> {
  const metadata = {
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
  };
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    },
  );
  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error('Could not upload file to Google Drive.');
  }
  return (await response.json()) as DriveFileItem;
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string,
): Promise<DriveFileItem> {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,modifiedTime,size,webViewLink`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newName.trim() }),
    },
  );
  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error('Could not rename file in Google Drive.');
  }
  return (await response.json()) as DriveFileItem;
}

export async function trashDriveFile(accessToken: string, fileId: string): Promise<void> {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ trashed: true }),
    },
  );
  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error('Could not move file to trash in Google Drive.');
  }
}

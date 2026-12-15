import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircleIcon,
  ExternalLinkIcon,
  FileAudioIcon,
  FileTextIcon,
  FolderIcon,
  FolderPlusIcon,
  HardDriveIcon,
  LoaderCircleIcon,
  LogOutIcon,
  PencilIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
  UploadIcon,
} from 'lucide-react';
import {
  clearGoogleDriveAccessToken,
  createDriveFolder,
  DriveUnauthorizedError,
  googleDriveSignIn,
  googleDriveSignOut,
  initGoogleDriveAuth,
  listDriveFiles,
  renameDriveFile,
  trashDriveFile,
  uploadFileToDrive,
  type DriveFileItem,
  type DriveFilter,
} from '../lib/googleDrive';
import { GoogleSignInButton } from './GoogleSignInButton';

type PendingMutation =
  | { type: 'create-folder'; folderName: string }
  | { type: 'upload-file'; file: File }
  | { type: 'rename-file'; file: DriveFileItem; nextName: string }
  | { type: 'trash-file'; file: DriveFileItem }
  | null;

const filterTabs: Array<{ id: DriveFilter; label: string }> = [
  { id: 'all', label: 'All files' },
  { id: 'audio', label: 'Audio & stems' },
  { id: 'folders', label: 'Folders' },
  { id: 'documents', label: 'Docs & PDFs' },
];

function formatBytes(size?: string) {
  const num = Number(size);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value?: string) {
  if (!value) return 'Unknown date';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

function FileIcon({ mimeType }: { mimeType: string }) {
  if (mimeType === 'application/vnd.google-apps.folder') return <FolderIcon aria-hidden="true" />;
  if (mimeType.startsWith('audio/')) return <FileAudioIcon aria-hidden="true" />;
  return <FileTextIcon aria-hidden="true" />;
}

export function GoogleDriveVault() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);
  const [filter, setFilter] = useState<DriveFilter>('all');
  const [search, setSearch] = useState('');

  const [pendingMutation, setPendingMutation] = useState<PendingMutation>(null);
  const [mutating, setMutating] = useState(false);
  const [mutationFeedback, setMutationFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchFiles = useCallback(
    async (activeToken: string, activeFilter: DriveFilter, activeSearch: string) => {
      setLoadingFiles(true);
      setFilesError(null);
      try {
        const result = await listDriveFiles(activeToken, {
          filter: activeFilter,
          search: activeSearch,
        });
        setFiles(result);
      } catch (err) {
        if (err instanceof DriveUnauthorizedError) {
          clearGoogleDriveAccessToken();
          setToken(null);
          setNeedsAuth(true);
          setAuthNotice(err.message);
        } else {
          setFilesError(err instanceof Error ? err.message : 'Unable to load Google Drive files.');
        }
      } finally {
        setLoadingFiles(false);
      }
    },
    [],
  );

  useEffect(() => {
    const unsubscribe = initGoogleDriveAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setFiles([]);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!needsAuth && token) {
      void fetchFiles(token, filter, search);
    }
  }, [needsAuth, token, filter, search, fetchFiles]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleDriveSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
    } catch (err) {
      setAuthNotice(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.',
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleDisconnect = async () => {
    await googleDriveSignOut();
    setUser(null);
    setToken(null);
    setFiles([]);
    setNeedsAuth(true);
  };

  const handleFileChosen = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPendingMutation({ type: 'upload-file', file });
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation || !token || mutating) return;
    setMutating(true);
    setMutationFeedback(null);
    setFilesError(null);
    try {
      if (pendingMutation.type === 'create-folder') {
        const created = await createDriveFolder(token, pendingMutation.folderName);
        setMutationFeedback(`Created folder "${created.name}" in Google Drive.`);
      } else if (pendingMutation.type === 'upload-file') {
        const uploaded = await uploadFileToDrive(token, pendingMutation.file);
        setMutationFeedback(`Uploaded "${uploaded.name}" to Google Drive.`);
      } else if (pendingMutation.type === 'rename-file') {
        const renamed = await renameDriveFile(
          token,
          pendingMutation.file.id,
          pendingMutation.nextName,
        );
        setMutationFeedback(`Renamed item to "${renamed.name}".`);
      } else if (pendingMutation.type === 'trash-file') {
        await trashDriveFile(token, pendingMutation.file.id);
        setMutationFeedback(`Moved "${pendingMutation.file.name}" to Google Drive Trash.`);
      }
      setPendingMutation(null);
      await fetchFiles(token, filter, search);
    } catch (err) {
      if (err instanceof DriveUnauthorizedError) {
        clearGoogleDriveAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice(err.message);
        setPendingMutation(null);
      } else {
        setFilesError(err instanceof Error ? err.message : 'Google Drive action failed.');
      }
    } finally {
      setMutating(false);
    }
  };

  return (
    <section className="drive-vault" aria-labelledby="drive-vault-heading">
      <div className="drive-vault__head">
        <div>
          <p className="console-label">STUDIO FILE VAULT · GOOGLE DRIVE</p>
          <h2 id="drive-vault-heading">Course templates, stems &amp; mixdowns</h2>
          <p>
            Connect your Google Drive to browse audio stems, Reason 14 or FL Studio project files,
            upload mixdowns, and organize release folders.
          </p>
        </div>
        {!needsAuth && user && (
          <button type="button" className="button button-quiet" onClick={() => void handleDisconnect()}>
            <LogOutIcon aria-hidden="true" />
            <span>Disconnect Drive</span>
          </button>
        )}
      </div>

      {isCheckingAuth ? (
        <div className="student-loading" role="status">
          <LoaderCircleIcon className="spin" aria-hidden="true" />
          <span>Checking Google Drive connection…</span>
        </div>
      ) : needsAuth ? (
        <div className="drive-vault__connect">
          <div>
            <h3>Connect your Google Drive workspace</h3>
            <p className="mt-2 text-sm text-text-muted">
              Lukulu only accesses Google Drive after you sign in and grant permission. No files are
              loaded or modified until you connect.
            </p>
            <ul>
              <li>
                <HardDriveIcon aria-hidden="true" />
                <span>Browse your studio folders, audio stems, and PDF workbooks</span>
              </li>
              <li>
                <UploadIcon aria-hidden="true" />
                <span>Upload mixdowns, demos, and release assets directly to Drive</span>
              </li>
              <li>
                <FolderPlusIcon aria-hidden="true" />
                <span>Organize project folders with confirmation before every change</span>
              </li>
            </ul>
          </div>
          <div className="drive-vault__connect-card">
            <p className="console-label">GOOGLE WORKSPACE ACCESS</p>
            <GoogleSignInButton
              onClick={() => void handleLogin()}
              disabled={isLoggingIn}
              label={isLoggingIn ? 'Connecting Google Drive…' : 'Sign in with Google'}
            />
            {authNotice && (
              <div className="status-panel status-panel--error" role="status">
                <AlertCircleIcon aria-hidden="true" />
                <div>
                  <strong>Google Drive sign-in needed</strong>
                  <p>{authNotice}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="drive-vault__toolbar">
            <div className="drive-vault__filters" role="group" aria-label="Filter Google Drive files">
              {filterTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`drive-vault__filter ${filter === tab.id ? 'is-active' : ''}`}
                  onClick={() => setFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="drive-vault__actions">
              <label className="drive-vault__search">
                <SearchIcon className="h-4 w-4 text-text-dim" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search Drive files…"
                  aria-label="Search Google Drive files"
                />
              </label>

              <button
                type="button"
                className="drive-vault__icon-btn"
                onClick={() =>
                  setPendingMutation({
                    type: 'create-folder',
                    folderName: 'Lukulu Studio Project',
                  })
                }
              >
                <FolderPlusIcon className="h-4 w-4" aria-hidden="true" />
                <span>New folder</span>
              </button>

              <button
                type="button"
                className="drive-vault__icon-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadIcon className="h-4 w-4" aria-hidden="true" />
                <span>Upload file</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                className="sr-only"
                onChange={handleFileChosen}
              />

              <button
                type="button"
                className="drive-vault__icon-btn"
                onClick={() => token && void fetchFiles(token, filter, search)}
                disabled={loadingFiles}
              >
                <RefreshCwIcon className={`h-4 w-4 ${loadingFiles ? 'spin' : ''}`} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {mutationFeedback && (
            <div className="status-panel status-panel--success mb-4" role="status">
              <div>
                <strong>Google Drive updated</strong>
                <p>{mutationFeedback}</p>
              </div>
            </div>
          )}

          {filesError && (
            <div className="status-panel status-panel--error mb-4" role="status">
              <AlertCircleIcon aria-hidden="true" />
              <div>
                <strong>Google Drive request failed</strong>
                <p>{filesError}</p>
              </div>
            </div>
          )}

          {loadingFiles ? (
            <div aria-label="Loading Google Drive files">
              <div className="drive-vault__skeleton" />
              <div className="drive-vault__skeleton" />
              <div className="drive-vault__skeleton" />
            </div>
          ) : files.length === 0 ? (
            <div className="py-8 text-center text-sm text-text-muted">
              No matching files found in your Google Drive for this view.
            </div>
          ) : (
            <div className="drive-vault__list">
              {files.map((item) => (
                <div key={item.id} className="drive-vault__item">
                  <div className="drive-vault__item-info">
                    <FileIcon mimeType={item.mimeType} />
                    <div className="drive-vault__item-text">
                      <strong>{item.name}</strong>
                      <span>
                        Updated {formatDate(item.modifiedTime)} · {formatBytes(item.size)}
                      </span>
                    </div>
                  </div>
                  <div className="drive-vault__item-actions">
                    {item.webViewLink && (
                      <a
                        className="drive-vault__icon-btn"
                        href={item.webViewLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open</span>
                      </a>
                    )}
                    <button
                      type="button"
                      className="drive-vault__icon-btn"
                      onClick={() =>
                        setPendingMutation({
                          type: 'rename-file',
                          file: item,
                          nextName: item.name,
                        })
                      }
                    >
                      <PencilIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rename</span>
                    </button>
                    <button
                      type="button"
                      className="drive-vault__icon-btn drive-vault__icon-btn--danger"
                      onClick={() => setPendingMutation({ type: 'trash-file', file: item })}
                    >
                      <Trash2Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Trash</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {pendingMutation && (
        <div
          className="drive-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
        >
          <div className="drive-modal">
            <p className="console-label">CONFIRM GOOGLE DRIVE CHANGE</p>
            {pendingMutation.type === 'create-folder' && (
              <>
                <h3 id="drive-confirm-title">Create new Google Drive folder?</h3>
                <p>This will create a new folder in your Google Drive root directory.</p>
                <input
                  type="text"
                  value={pendingMutation.folderName}
                  onChange={(event) =>
                    setPendingMutation({ ...pendingMutation, folderName: event.target.value })
                  }
                  aria-label="Folder name"
                />
              </>
            )}
            {pendingMutation.type === 'upload-file' && (
              <>
                <h3 id="drive-confirm-title">Upload file to Google Drive?</h3>
                <p>
                  Upload <strong>{pendingMutation.file.name}</strong> (
                  {formatBytes(String(pendingMutation.file.size))}) to your Google Drive?
                </p>
              </>
            )}
            {pendingMutation.type === 'rename-file' && (
              <>
                <h3 id="drive-confirm-title">Rename file in Google Drive?</h3>
                <p>
                  Enter the updated name for <strong>{pendingMutation.file.name}</strong>.
                </p>
                <input
                  type="text"
                  value={pendingMutation.nextName}
                  onChange={(event) =>
                    setPendingMutation({ ...pendingMutation, nextName: event.target.value })
                  }
                  aria-label="New file name"
                />
              </>
            )}
            {pendingMutation.type === 'trash-file' && (
              <>
                <h3 id="drive-confirm-title">Move file to Google Drive Trash?</h3>
                <p>
                  Are you sure you want to move <strong>{pendingMutation.file.name}</strong> to the
                  trash in your Google Drive?
                </p>
              </>
            )}
            <div className="drive-modal__actions">
              <button
                type="button"
                className="button button-quiet"
                onClick={() => setPendingMutation(null)}
                disabled={mutating}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => void executeConfirmedMutation()}
                disabled={
                  mutating ||
                  (pendingMutation.type === 'create-folder' && !pendingMutation.folderName.trim()) ||
                  (pendingMutation.type === 'rename-file' && !pendingMutation.nextName.trim())
                }
              >
                {mutating ? (
                  <>
                    <LoaderCircleIcon className="spin" aria-hidden="true" />
                    <span>Working…</span>
                  </>
                ) : pendingMutation.type === 'trash-file' ? (
                  'Move to Trash'
                ) : (
                  'Confirm'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

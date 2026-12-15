import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircleIcon,
  LoaderCircleIcon,
  LogOutIcon,
  MailIcon,
  RefreshCwIcon,
  SearchIcon,
  SendIcon,
  Trash2Icon,
} from 'lucide-react';
import {
  clearGoogleDriveAccessToken,
  DriveUnauthorizedError,
  googleDriveSignIn,
  googleDriveSignOut,
  initGoogleDriveAuth,
} from '../lib/googleDrive';
import {
  listGmailMessages,
  sendGmailMessage,
  trashGmailMessage,
  type GmailBoxFilter,
  type GmailMessageSummary,
} from '../lib/gmail';
import { GoogleSignInButton } from './GoogleSignInButton';

type PendingMailMutation =
  | { type: 'send'; to: string; subject: string; body: string }
  | { type: 'trash'; message: GmailMessageSummary }
  | null;

const boxTabs: Array<{ id: GmailBoxFilter; label: string }> = [
  { id: 'INBOX', label: 'Inbox' },
  { id: 'SENT', label: 'Sent' },
  { id: 'ALL', label: 'All mail' },
];

export function GmailInboxDesk() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [box, setBox] = useState<GmailBoxFilter>('INBOX');
  const [search, setSearch] = useState('');

  const [composeOpen, setComposeOpen] = useState(false);
  const [to, setTo] = useState('lukulurecordings@gmail.com');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const [pendingMutation, setPendingMutation] = useState<PendingMailMutation>(null);
  const [mutating, setMutating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchMessages = useCallback(
    async (activeToken: string, activeBox: GmailBoxFilter, activeSearch: string) => {
      setLoadingMessages(true);
      setMessagesError(null);
      try {
        const result = await listGmailMessages(activeToken, {
          box: activeBox,
          search: activeSearch,
        });
        setMessages(result);
      } catch (err) {
        if (err instanceof DriveUnauthorizedError) {
          clearGoogleDriveAccessToken();
          setToken(null);
          setNeedsAuth(true);
          setAuthNotice(err.message);
        } else {
          setMessagesError(err instanceof Error ? err.message : 'Unable to load Gmail messages.');
        }
      } finally {
        setLoadingMessages(false);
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
        setMessages([]);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!needsAuth && token) {
      void fetchMessages(token, box, search);
    }
  }, [needsAuth, token, box, search, fetchMessages]);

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
    setMessages([]);
    setNeedsAuth(true);
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation || !token || mutating) return;
    setMutating(true);
    setFeedback(null);
    setMessagesError(null);
    try {
      if (pendingMutation.type === 'send') {
        await sendGmailMessage(token, {
          to: pendingMutation.to,
          subject: pendingMutation.subject,
          body: pendingMutation.body,
        });
        setFeedback(`Email sent to ${pendingMutation.to}.`);
        setComposeOpen(false);
        setSubject('');
        setBody('');
      } else if (pendingMutation.type === 'trash') {
        await trashGmailMessage(token, pendingMutation.message.id);
        setFeedback(`Moved "${pendingMutation.message.subject}" to Gmail Trash.`);
      }
      setPendingMutation(null);
      await fetchMessages(token, box, search);
    } catch (err) {
      if (err instanceof DriveUnauthorizedError) {
        clearGoogleDriveAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice(err.message);
        setPendingMutation(null);
      } else {
        setMessagesError(err instanceof Error ? err.message : 'Gmail action failed.');
      }
    } finally {
      setMutating(false);
    }
  };

  return (
    <section className="drive-vault" aria-labelledby="gmail-desk-heading">
      <div className="drive-vault__head">
        <div>
          <p className="console-label">STUDIO INBOX · GMAIL</p>
          <h2 id="gmail-desk-heading">Release, booking &amp; academy threads</h2>
          <p>
            Connect Gmail to read studio confirmations, demo replies, and billing notices, or send
            messages with confirmation before sending.
          </p>
        </div>
        {!needsAuth && user && (
          <button type="button" className="button button-quiet" onClick={() => void handleDisconnect()}>
            <LogOutIcon aria-hidden="true" />
            <span>Disconnect Google</span>
          </button>
        )}
      </div>

      {isCheckingAuth ? (
        <div className="student-loading" role="status">
          <LoaderCircleIcon className="spin" aria-hidden="true" />
          <span>Checking Gmail connection…</span>
        </div>
      ) : needsAuth ? (
        <div className="drive-vault__connect">
          <div>
            <h3>Connect your Gmail workspace</h3>
            <p className="mt-2 text-sm text-text-muted">
              Lukulu only accesses your Gmail messages after you sign in and grant permission. No
              emails are fetched or sent automatically.
            </p>
            <ul>
              <li>
                <MailIcon aria-hidden="true" />
                <span>Review incoming studio booking and release correspondence</span>
              </li>
              <li>
                <SendIcon aria-hidden="true" />
                <span>Draft and send messages to Lukulu Academy &amp; Recordings with confirmation</span>
              </li>
              <li>
                <Trash2Icon aria-hidden="true" />
                <span>Archive or move outdated threads to Trash only when confirmed</span>
              </li>
            </ul>
          </div>
          <div className="drive-vault__connect-card">
            <p className="console-label">GOOGLE WORKSPACE ACCESS</p>
            <GoogleSignInButton
              onClick={() => void handleLogin()}
              disabled={isLoggingIn}
              label={isLoggingIn ? 'Connecting Gmail…' : 'Sign in with Google'}
            />
            {authNotice && (
              <div className="status-panel status-panel--error" role="status">
                <AlertCircleIcon aria-hidden="true" />
                <div>
                  <strong>Gmail sign-in needed</strong>
                  <p>{authNotice}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="drive-vault__toolbar">
            <div className="drive-vault__filters" role="group" aria-label="Filter Gmail messages">
              {boxTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`drive-vault__filter ${box === tab.id ? 'is-active' : ''}`}
                  onClick={() => setBox(tab.id)}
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
                  placeholder="Search Gmail threads…"
                  aria-label="Search Gmail messages"
                />
              </label>

              <button
                type="button"
                className="drive-vault__icon-btn"
                onClick={() => setComposeOpen((open) => !open)}
              >
                <SendIcon className="h-4 w-4" aria-hidden="true" />
                <span>{composeOpen ? 'Hide compose' : 'Compose'}</span>
              </button>

              <button
                type="button"
                className="drive-vault__icon-btn"
                onClick={() => token && void fetchMessages(token, box, search)}
                disabled={loadingMessages}
              >
                <RefreshCwIcon
                  className={`h-4 w-4 ${loadingMessages ? 'spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {composeOpen && (
            <div className="mb-5 border border-border bg-bg p-4 grid gap-3">
              <p className="console-label">COMPOSE EMAIL</p>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-1 text-xs text-text-muted">
                  <span>Recipient</span>
                  <input
                    type="email"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                    placeholder="lukulurecordings@gmail.com"
                    className="border border-border bg-surface px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="grid gap-1 text-xs text-text-muted">
                  <span>Subject</span>
                  <input
                    type="text"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    placeholder="Studio mixdown or course question"
                    className="border border-border bg-surface px-3 py-2 text-sm text-white"
                  />
                </label>
              </div>
              <label className="grid gap-1 text-xs text-text-muted">
                <span>Message</span>
                <textarea
                  rows={4}
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  placeholder="Write your message…"
                  className="border border-border bg-surface px-3 py-2 text-sm text-white"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => setComposeOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="button button-primary"
                  disabled={!to.trim() || !subject.trim() || !body.trim()}
                  onClick={() =>
                    setPendingMutation({
                      type: 'send',
                      to: to.trim(),
                      subject: subject.trim(),
                      body: body.trim(),
                    })
                  }
                >
                  <SendIcon aria-hidden="true" />
                  <span>Review &amp; send</span>
                </button>
              </div>
            </div>
          )}

          {feedback && (
            <div className="status-panel status-panel--success mb-4" role="status">
              <div>
                <strong>Gmail updated</strong>
                <p>{feedback}</p>
              </div>
            </div>
          )}

          {messagesError && (
            <div className="status-panel status-panel--error mb-4" role="status">
              <AlertCircleIcon aria-hidden="true" />
              <div>
                <strong>Gmail request failed</strong>
                <p>{messagesError}</p>
              </div>
            </div>
          )}

          {loadingMessages ? (
            <div aria-label="Loading Gmail messages">
              <div className="drive-vault__skeleton" />
              <div className="drive-vault__skeleton" />
              <div className="drive-vault__skeleton" />
            </div>
          ) : messages.length === 0 ? (
            <div className="py-8 text-center text-sm text-text-muted">
              No matching Gmail messages found for this view.
            </div>
          ) : (
            <div className="drive-vault__list">
              {messages.map((message) => (
                <div key={message.id} className="drive-vault__item">
                  <div className="drive-vault__item-info">
                    <MailIcon aria-hidden="true" />
                    <div className="drive-vault__item-text">
                      <strong>{message.subject}</strong>
                      <span>
                        {message.from}
                        {message.date ? ` · ${message.date}` : ''}
                      </span>
                      {message.snippet && (
                        <span className="mt-0.5 text-text-muted">{message.snippet}</span>
                      )}
                    </div>
                  </div>
                  <div className="drive-vault__item-actions">
                    <button
                      type="button"
                      className="drive-vault__icon-btn drive-vault__icon-btn--danger"
                      onClick={() => setPendingMutation({ type: 'trash', message })}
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
          aria-labelledby="gmail-confirm-title"
        >
          <div className="drive-modal">
            <p className="console-label">CONFIRM GMAIL ACTION</p>
            {pendingMutation.type === 'send' ? (
              <>
                <h3 id="gmail-confirm-title">Send this email via Gmail?</h3>
                <p>
                  To: <strong>{pendingMutation.to}</strong>
                  <br />
                  Subject: <strong>{pendingMutation.subject}</strong>
                </p>
              </>
            ) : (
              <>
                <h3 id="gmail-confirm-title">Move message to Gmail Trash?</h3>
                <p>
                  Are you sure you want to move <strong>{pendingMutation.message.subject}</strong>{' '}
                  to Gmail Trash?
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
                disabled={mutating}
              >
                {mutating ? (
                  <>
                    <LoaderCircleIcon className="spin" aria-hidden="true" />
                    <span>Working…</span>
                  </>
                ) : pendingMutation.type === 'send' ? (
                  'Send email'
                ) : (
                  'Move to Trash'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

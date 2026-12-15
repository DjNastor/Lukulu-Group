import { useEffect, useState } from 'react';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  Disc3Icon,
  ExternalLinkIcon,
  NewspaperIcon,
  RadioIcon,
  SendIcon,
  ShieldCheckIcon,
  UsersIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DocumentTitle } from '../components/DocumentTitle';
import { EnquiryForm } from '../components/EnquiryForm';
import { Footer } from '../components/Footer';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { SectionIntro } from '../components/SectionIntro';
import {
  CONFIRMED_LABEL_LINKS,
  LABEL_PUBLISHING_SERVICES,
  VERIFIED_LABEL_ARTISTS,
  VERIFIED_LABEL_RELEASES,
} from '../utils/platformData';

type FeedItem = {
  id?: string;
  title: string;
  summary?: string;
  sourceName?: string;
  source?: string;
  publishedAt?: string;
  date?: string;
  canonicalUrl?: string;
  url?: string;
  type?: string;
  kind?: string;
  approved?: boolean;
};

function safeUrl(value?: string) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function RecordLabelPage() {
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [feedStatus, setFeedStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/news', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) throw new Error('Feed error');
        const data = (await res.json()) as { items?: FeedItem[] };
        const approved = Array.isArray(data.items)
          ? data.items.filter((item) => item && typeof item.title === 'string' && item.approved !== false)
          : [];
        setFeedItems(approved);
        setFeedStatus('ready');
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setFeedStatus('unavailable');
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <DocumentTitle
        title="Record Label"
        description="Lukulu Recordings record label: confirmed catalogue releases, roster information, publishing guidance and demo submissions in South Africa."
      />
      <PageHero
        compact
        eyebrow="Lukulu Recordings · Division 01"
        title="Record label & music catalogue"
        description="Official music releases, artist showcase, publishing enquiries and verified distribution destinations for Lukulu Recordings in South Africa."
        aside={
          <div className="page-hero__route-note">
            <Disc3Icon aria-hidden="true" />
            <p className="console-label">LABEL POLICY</p>
            <strong>Verified releases &amp; human A&amp;R review</strong>
            <span>
              Catalogue links and updates appear here only from confirmed Lukulu channels. Demos
              are reviewed via enquiry or LabelRadar.
            </span>
          </div>
        }
      />

      <section className="signal-section section-pad section-paper" aria-labelledby="label-catalogue-heading">
        <div className="page-shell">
          <SectionIntro
            headingId="label-catalogue-heading"
            number="01"
            eyebrow="Releases & catalogue"
            title="Confirmed music releases"
            description="Access Lukulu Recordings' confirmed store catalogues and approved release notices. Specific track dates and credits appear only where verified."
          />

          <div className="division-card-grid">
            {VERIFIED_LABEL_RELEASES.map((release) => (
              <Reveal key={release.id}>
                <article className="division-card">
                  <div className="division-card__meta">
                    <span>{release.releaseType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{release.artist}</span>
                    <span aria-hidden="true">·</span>
                    <span>{release.releaseDate ?? 'See store catalogue'}</span>
                  </div>
                  <h3>{release.title}</h3>
                  <p>{release.note}</p>
                  {release.credits && (
                    <p className="division-card__sub">Credits: {release.credits}</p>
                  )}
                  <div className="division-card__actions">
                    {release.links.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="button button-quiet"
                      >
                        <span>{link.label}</span>
                        <ExternalLinkIcon aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>

          <div className="division-subpanel">
            <div className="division-subpanel__head">
              <div>
                <p className="console-label">MODERATED LABEL DESK</p>
                <h3>Approved release updates &amp; news</h3>
              </div>
              <Link to="/news" className="section-link">
                Open full news monitor <ArrowRightIcon aria-hidden="true" />
              </Link>
            </div>

            {feedStatus === 'loading' ? (
              <p className="text-sm text-text-muted">Checking approved label feed…</p>
            ) : feedItems.length > 0 ? (
              <div className="news-ledger">
                {feedItems.slice(0, 4).map((item, idx) => {
                  const href = safeUrl(item.canonicalUrl || item.url);
                  return (
                    <article key={item.id ?? `${item.title}-${idx}`}>
                      <span className="news-ledger__number">{String(idx + 1).padStart(2, '0')}</span>
                      <div>
                        <p className="console-label">
                          {item.sourceName || item.source || 'Lukulu Recordings'}
                        </p>
                        <h3>{item.title}</h3>
                        <p>{item.summary || 'Open verified link for release details.'}</p>
                      </div>
                      {href && (
                        <a href={href} target="_blank" rel="noreferrer">
                          Open source <ExternalLinkIcon aria-hidden="true" />
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="academy-governance-alert" role="status">
                <NewspaperIcon aria-hidden="true" />
                <div>
                  <strong>No moderated press/release posts published in database yet</strong>
                  <p>
                    Use the confirmed Beatport, Traxsource, Instagram, and Facebook destinations
                    below for the current live label catalogue.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="signal-section section-pad" aria-labelledby="label-artists-heading">
        <div className="page-shell">
          <SectionIntro
            headingId="label-artists-heading"
            number="02"
            eyebrow="Artists & roster"
            title="Featured roster information"
            description="Artist profiles are published only with verified biographies, credits, and confirmed listening links."
          />

          <div className="division-card-grid">
            {VERIFIED_LABEL_ARTISTS.map((artist) => (
              <article key={artist.id} className="division-card">
                <div className="division-card__brand">
                  <img src="/Lukulu_Logo.png" alt="Lukulu Recordings mark" width="64" height="64" />
                  <div>
                    <div className="division-card__meta">
                      <UsersIcon aria-hidden="true" />
                      <span>{artist.role}</span>
                    </div>
                    <h3>{artist.name}</h3>
                  </div>
                </div>
                <p>{artist.summary}</p>
                <p className="division-card__sub">Status: {artist.catalogueStatus}</p>
                <div className="division-card__actions">
                  {artist.links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="button button-quiet"
                    >
                      <span>{link.label}</span>
                      <ExternalLinkIcon aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </article>
            ))}

            <article className="division-card">
              <div className="division-card__meta">
                <RadioIcon aria-hidden="true" />
                <span>Verified Channels Directory</span>
              </div>
              <h3>Confirmed label &amp; social destinations</h3>
              <p>
                Every external link below corresponds to a confirmed Lukulu Recordings destination.
                Internal label operations (Lukulu HQ / Label Office) remain private to staff.
              </p>
              <div className="source-directory" aria-label="Confirmed label links">
                {CONFIRMED_LABEL_LINKS.map((item) => (
                  <a key={item.url} href={item.url} target="_blank" rel="noreferrer">
                    <span>
                      <strong>{item.name}</strong>
                      <small>{item.kind}</small>
                    </span>
                    <ArrowUpRightIcon aria-hidden="true" />
                  </a>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="signal-section section-pad section-paper" aria-labelledby="label-services-heading">
        <div className="page-shell">
          <SectionIntro
            headingId="label-services-heading"
            number="03"
            eyebrow="Label & publishing"
            title="Submissions & publishing guidance"
            description="Route demos, release questions, and publishing administration enquiries directly for human A&R and label team review."
          />

          <div className="label-gateway">
            {LABEL_PUBLISHING_SERVICES.map((srv, idx) => (
              <article key={srv.id}>
                <span>{String(idx + 1).padStart(2, '0')}</span>
                <SendIcon aria-hidden="true" />
                <div>
                  <h3>{srv.title}</h3>
                  <p>{srv.description}</p>
                </div>
                <Link to={srv.to}>
                  Start enquiry <ArrowRightIcon aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>

          <div className="academy-governance-alert mt-8">
            <ShieldCheckIcon aria-hidden="true" />
            <div>
              <strong>Transparency notice on distribution &amp; rights societies</strong>
              <p>
                Lukulu Recordings does not claim official partnership with any external distributor
                or collection society unless explicitly verified. Enquiries below are reviewed
                individually by the label team.
              </p>
            </div>
          </div>

          <div id="label-enquiry" className="news-demo-layout mt-8">
            <aside>
              <p className="console-label">DIRECT LABEL &amp; DEMO DESK</p>
              <h2>Submit a demo or label enquiry</h2>
              <p>
                Share a streamable listening link (private SoundCloud, Google Drive, or Dropbox) or
                ask about release support, split-sheet guidance, and registration workflow.
              </p>
              <Link to="/account" className="button button-quiet mt-4">
                Check My Account submissions <ArrowRightIcon aria-hidden="true" />
              </Link>
            </aside>
            <EnquiryForm initialCategory="label" initialService="demo-submission" compact />
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}

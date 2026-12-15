import {
  ArrowRightIcon,
  AwardIcon,
  BookOpenCheckIcon,
  CheckCircle2Icon,
  GraduationCapIcon,
  HelpCircleIcon,
  HeadphonesIcon,
  SlidersHorizontalIcon,
  UserCheckIcon,
  VideoIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CheckoutButton } from '../components/CheckoutButton';
import { CoursesSection } from '../components/CoursesSection';
import { DocumentTitle } from '../components/DocumentTitle';
import { Footer } from '../components/Footer';
import { PageHero } from '../components/PageHero';
import { PricingSection } from '../components/PricingSection';
import { ReasonCertificateSection } from '../components/ReasonCertificateSection';
import { Reveal } from '../components/Reveal';
import { SectionIntro } from '../components/SectionIntro';
import { ACADEMY_PATHWAYS, FLAGSHIP_ACADEMY_PACKAGE } from '../utils/platformData';

const STUDENT_PILLARS = [
  {
    code: '01',
    title: 'FL Studio Course',
    note: 'Pattern programming, arrangement, sound design, mixing basics, and practical projects.',
    to: '/apply',
    icon: HeadphonesIcon,
  },
  {
    code: '02',
    title: 'Music Business',
    note: 'Copyrights, royalties, split sheets, contracts, and label release strategy.',
    to: '/academy#academy-pathways-heading',
    icon: BookOpenCheckIcon,
  },
  {
    code: '03',
    title: 'DAW Simulator',
    note: 'Interactive browser drum sequencer, mixer balance, and music theory lab exercises.',
    to: '/apply?tab=simulator',
    icon: SlidersHorizontalIcon,
  },
  {
    code: '04',
    title: 'Live Lessons',
    note: 'Optional 1-on-1 teaching and hourly live sessions (booked separately or via intake).',
    to: '/enquire?category=academy&service=course-advice',
    icon: VideoIcon,
  },
] as const;

const ENROLMENT_STEPS = [
  'Visit Lukulu Academy and review course scope',
  'Inspect package inclusions and transparent availability',
  'Select a learning package or monthly membership option',
  'Complete the student intake application truthfully',
  'Application receipt is recorded securely on the server',
  'Receive application reference ID & intake review confirmation',
  'Complete payment via configured Stripe checkout when billed',
  'Student access unlocks only after verification & payment sync',
  'Log into My Account (Supabase & Google Workspace)',
  'Open your Academy Dashboard & DAW Simulator labs',
] as const;

const ACADEMY_FAQS = [
  {
    q: 'Does applying or testing the DAW Simulator automatically grant a certificate or student discount?',
    a: 'No. Submitting an application creates a traceable intake request only. Certificates require completing assessments, and third-party student discounts depend on verified active institution enrolment rules.',
  },
  {
    q: 'Is the R10,000 Three-Month Flagship Package available for immediate online card checkout?',
    a: 'It is configured under academy_flagship_10k and activates live Stripe checkout once its persistent Stripe Price ID is connected on the server. Existing configured monthly memberships (Basic R149, Pro R349, VIP R999) remain active today.',
  },
  {
    q: 'What is the Lukulu DAW Simulator?',
    a: 'It is a browser-based educational training tool inside the Academy for rhythm patterns, chord theory, arrangement blocks, and mixer balance practice. It does not replace FL Studio or operate as a full commercial DAW audio engine.',
  },
  {
    q: 'Can I preview the Student Dashboard before enrolling?',
    a: 'Yes. Open the read-only Student Portal Demo to inspect sample courses, downloads, and account views using safe placeholder data.',
  },
] as const;

export function AcademyPage() {
  return (
    <>
      <DocumentTitle
        title="Lukulu Academy · Lukulu Education"
        description="Learn. Create. Produce. Remote, self-paced FL Studio music production and Music Business education, DAW Simulator labs and student enrolment."
      />
      <PageHero
        compact
        eyebrow="Lukulu Recordings · Division 02 · Lukulu Education"
        title="Learn. Create. Produce."
        description="Your complete music production learning environment inside Lukulu Recordings: FL Studio Course, Music Business, DAW Simulator lab, and optional live 1-on-1 coaching."
        aside={
          <div className="page-hero__route-note">
            <GraduationCapIcon aria-hidden="true" />
            <p className="console-label">ACADEMY GATEWAY</p>
            <strong>Structured packages · Verified access</strong>
            <span>
              Course access unlocks after verified payment or approved intake inside My Account.
            </span>
          </div>
        }
      />

      <section className="signal-section section-pad section-paper" aria-labelledby="academy-flagship-heading">
        <div className="page-shell">
          <div className="academy-pillars-grid" aria-label="Core student learning pillars">
            {STUDENT_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Link key={pillar.title} to={pillar.to} className="academy-pillar-card">
                  <div className="academy-pillar-card__head">
                    <span>{pillar.code}</span>
                    <Icon aria-hidden="true" />
                  </div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.note}</p>
                </Link>
              );
            })}
          </div>

          <SectionIntro
            headingId="academy-flagship-heading"
            number="01"
            eyebrow="Flagship learning package"
            title="Complete three-month programme"
            description="Lukulu Academy sells structured learning packages combining curriculum, practical assignments, DAW Simulator practice, and progress tracking."
          />

          <Reveal>
            <article className="academy-flagship-box">
              <div className="academy-flagship-box__head">
                <div>
                  <p className="console-label">{FLAGSHIP_ACADEMY_PACKAGE.statusLabel}</p>
                  <h3>{FLAGSHIP_ACADEMY_PACKAGE.title}</h3>
                  <p>{FLAGSHIP_ACADEMY_PACKAGE.availabilityNote}</p>
                </div>
                <div className="academy-flagship-box__price tabular-nums">
                  <span>Proposed once-off fee</span>
                  <strong>R{FLAGSHIP_ACADEMY_PACKAGE.proposedPriceZar.toLocaleString('en-ZA')}</strong>
                  <small>{FLAGSHIP_ACADEMY_PACKAGE.billingStructure}</small>
                </div>
              </div>

              <div className="academy-flagship-box__inclusions">
                <h4>Package inclusions (before application or purchase)</h4>
                <ul>
                  {FLAGSHIP_ACADEMY_PACKAGE.includedItems.map((item) => (
                    <li key={item}>
                      <CheckCircle2Icon aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="academy-flagship-box__actions">
                <Link to="/apply" className="button button-primary">
                  <UserCheckIcon aria-hidden="true" />
                  <span>Apply for Academy intake</span>
                </Link>
                <CheckoutButton
                  itemId="academy_flagship_10k"
                  context={{ programme: 'Three-Month Flagship Package' }}
                  className="button button-quiet"
                >
                  Purchase Complete Course (Stripe)
                </CheckoutButton>
                <Link to="/apply?tab=simulator" className="button button-quiet">
                  <SlidersHorizontalIcon aria-hidden="true" />
                  <span>Open DAW Simulator lab</span>
                </Link>
                <Link to="/academy/dashboard" className="button button-quiet">
                  <BookOpenCheckIcon aria-hidden="true" />
                  <span>Open Student Dashboard</span>
                </Link>
              </div>
            </article>
          </Reveal>
        </div>
      </section>

      <section className="signal-section section-pad" aria-labelledby="academy-pathways-heading">
        <div className="page-shell">
          <SectionIntro
            headingId="academy-pathways-heading"
            number="02"
            eyebrow="Core courses"
            title="Two connected learning pathways"
            description="Each module shows its actual availability state—no unbuilt lessons are claimed as complete."
          />

          <div className="division-card-grid">
            {ACADEMY_PATHWAYS.map((pathway) => (
              <Reveal key={pathway.id}>
                <article className="division-card">
                  <div className="division-card__meta">
                    <span>{pathway.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pathway.status}</span>
                  </div>
                  <h3>{pathway.title}</h3>
                  <p>{pathway.summary}</p>
                  <ul className="pathway-topic-list">
                    {pathway.topics.map((topic) => (
                      <li key={topic.title}>
                        <strong>{topic.title}</strong>
                        <span>{topic.status}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CoursesSection />
      <ReasonCertificateSection />
      <PricingSection />

      <section className="signal-section section-pad" aria-labelledby="academy-journey-heading">
        <div className="page-shell">
          <SectionIntro
            headingId="academy-journey-heading"
            number="06"
            eyebrow="Enrolment & simulator"
            title="How student access works"
            description="Paid course entitlements unlock only after intake approval and verified payment—never from client-side status alone."
          />

          <div className="division-card-grid">
            <article className="division-card">
              <div className="division-card__meta">
                <AwardIcon aria-hidden="true" />
                <span>10-Stage Student Journey</span>
              </div>
              <h3>From application to Academy dashboard</h3>
              <ol className="pathway-step-list tabular-nums">
                {ENROLMENT_STEPS.map((step, index) => (
                  <li key={step}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
              <div className="division-card__actions">
                <Link to="/apply" className="button button-primary">
                  Start student application <ArrowRightIcon aria-hidden="true" />
                </Link>
                <Link to="/academy/dashboard" className="button button-quiet">
                  Student Dashboard
                </Link>
                <Link to="/student/demo" className="button button-quiet">
                  Preview demo portal
                </Link>
              </div>
            </article>

            <article className="division-card">
              <div className="division-card__meta">
                <HelpCircleIcon aria-hidden="true" />
                <span>Frequently Asked Questions</span>
              </div>
              <h3>Academy &amp; DAW Simulator clarity</h3>
              <div className="faq-stack">
                {ACADEMY_FAQS.map((item) => (
                  <details key={item.q} className="faq-item">
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
              <div className="division-card__actions">
                <Link
                  to="/enquire?category=academy&service=course-advice"
                  className="button button-quiet"
                >
                  Contact student support <ArrowRightIcon aria-hidden="true" />
                </Link>
                <Link to="/apply?tab=governance" className="button button-quiet">
                  Student offer readiness
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}

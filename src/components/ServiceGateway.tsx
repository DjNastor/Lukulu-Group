import { ArrowRightIcon, Disc3Icon, GraduationCapIcon, ShoppingBagIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reveal } from './Reveal';

const divisions = [
  {
    number: '01',
    label: 'Record Label',
    note: 'Catalogue releases, label news, publishing & distribution transparency, and curated demo submission.',
    explore: '/label',
    cta: 'Open Record Label',
    icon: Disc3Icon,
  },
  {
    number: '02',
    label: 'Academy',
    note: 'FL Studio production, Music Business, DAW Simulator practice lab, and structured student intake.',
    explore: '/academy',
    cta: 'Open Academy',
    icon: GraduationCapIcon,
  },
  {
    number: '03',
    label: 'Store',
    note: 'Licenced beats, sound packs, studio sessions, cover artwork, and production tools in one catalogue.',
    explore: '/store',
    cta: 'Open Store',
    icon: ShoppingBagIcon,
  },
] as const;

export function ServiceGateway() {
  return (
    <section
      id="divisions"
      className="service-gateway quick-paths section-paper"
      aria-labelledby="divisions-heading"
    >
      <div className="page-shell">
        <Reveal className="service-gateway__head">
          <p className="console-label">ONE COMPANY · THREE CONNECTED DIVISIONS</p>
          <h2 id="divisions-heading">Choose a Lukulu Recordings division</h2>
          <p>
            Every artist release, educational cohort, and studio resource connects into one shared
            customer account.
          </p>
        </Reveal>
        <div className="quick-path-grid">
          {divisions.map((division, index) => {
            const Icon = division.icon;
            return (
              <Reveal key={division.label} delay={index * 0.05}>
                <Link to={division.explore} className="quick-path">
                  <span className="quick-path__number">{division.number}</span>
                  <Icon aria-hidden="true" />
                  <div>
                    <h3>{division.label}</h3>
                    <p>{division.note}</p>
                  </div>
                  <strong>
                    {division.cta} <ArrowRightIcon aria-hidden="true" />
                  </strong>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

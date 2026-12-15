import { motion } from 'framer-motion';
import { ArrowDownIcon, ArrowUpRightIcon, Disc3Icon } from 'lucide-react';
import { Link } from 'react-router-dom';

const stats = [
  { value: '03', label: 'Divisions' },
  { value: '14+', label: 'Courses' },
  { value: 'ZA', label: 'Ecosystem' },
];

export function HeroSection() {
  return (
    <section id="home" className="hero signal-section" aria-labelledby="hero-title">
      <div className="hero-backdrop" aria-hidden="true">
        <span className="hero-disc hero-disc--one" />
        <span className="hero-disc hero-disc--two" />
      </div>

      <div className="page-shell hero-grid">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="signal-label hero-signal">
            <span>00</span>
            <span className="live-dot">Lukulu Recordings · South Africa</span>
          </div>
          <h1 id="hero-title">
            <span>Music.</span>
            <span className="hero-title-accent">Education.</span>
            <span>Technology.</span>
          </h1>
          <p className="hero-lede">
            Lukulu Recordings unites one connected Record Label, practical music production Academy,
            and digital creative Store — built for artists and producers from first beat to release.
          </p>
          <div className="hero-actions">
            <a href="#divisions" className="button button-primary">
              Explore divisions <ArrowDownIcon aria-hidden="true" />
            </a>
            <Link to="/academy" className="button button-quiet">
              Open Academy <ArrowUpRightIcon aria-hidden="true" />
            </Link>
          </div>
        </motion.div>

        <motion.aside
          className="hero-console"
          aria-label="Lukulu Recordings at a glance"
          initial={{ opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="hero-logo-wrap">
            <span className="console-label">LUKULU RECORDINGS / ZA</span>
            <img src="/Lukulu_Logo.png" alt="Lukulu Recordings logo" />
            <Disc3Icon className="console-disc" aria-hidden="true" />
          </div>
          <div className="hero-waveform" aria-hidden="true">
            {Array.from({ length: 32 }, (_, index) => (
              <i key={index} style={{ height: `${18 + ((index * 17) % 58)}%` }} />
            ))}
          </div>
          <div className="hero-stats">
            {stats.map((stat) => (
              <div key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
          <p>Record Label · Academy · Store · My Account</p>
        </motion.aside>
      </div>
    </section>
  );
}
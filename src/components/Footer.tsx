import { FileTextIcon, LockKeyholeIcon, MailIcon, MapPinIcon, PhoneIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="page-shell">
        <div className="footer-lead">
          <Link to="/" className="brand-lockup" aria-label="Lukulu Recordings home">
            <img src="/Lukulu_Logo.png" alt="" />
            <span>
              <strong>LUKULU RECORDINGS</strong>
              <small>Music. Education. Technology.</small>
            </span>
          </Link>
          <p>
            One unified South African music ecosystem connecting Record Label releases, practical
            Academy training, and our Store marketplace.
          </p>
        </div>

        <div className="footer-nav">
          <div>
            <h2>Divisions</h2>
            <Link to="/label">Record Label</Link>
            <Link to="/academy">Academy</Link>
            <Link to="/store">Store</Link>
            <Link to="/account">My Account</Link>
          </div>
          <div>
            <h2>Support &amp; Intake</h2>
            <Link to="/apply">Academy application &amp; DAW lab</Link>
            <Link to="/enquire">
              <MailIcon aria-hidden="true" /> Structured enquiry
            </Link>
            <Link to="/enquire?category=accounts&service=receipt-invoice">
              <FileTextIcon aria-hidden="true" /> Request an invoice
            </Link>
            <a href="tel:+27730933554">
              <PhoneIcon aria-hidden="true" /> +27 73 093 3554
            </a>
            <span>
              <MapPinIcon aria-hidden="true" /> South Africa
            </span>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 Lukulu Recordings. Music. Education. Technology.</p>
          <p>
            <LockKeyholeIcon aria-hidden="true" /> Payments are secured by Stripe’s hosted checkout.
          </p>
        </div>
      </div>
    </footer>
  );
}

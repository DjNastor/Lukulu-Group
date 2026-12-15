import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MenuIcon, UserCircle2Icon, XIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const NAV_LINKS = [
  { label: 'Record Label', to: '/label', section: 'label' },
  { label: 'Academy', to: '/academy', section: 'academy' },
  { label: 'Store', to: '/store', section: 'store' },
  { label: 'My Account', to: '/account', section: 'account', icon: UserCircle2Icon },
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);
  const location = useLocation();

  useEffect(() => setIsOpen(false), [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusFrame = window.requestAnimationFrame(() => firstMobileLinkRef.current?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key === 'Tab') {
        const focusableElements = Array.from(
          mobileNavRef.current?.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ) ?? [],
        );
        if (focusableElements.length === 0) return;
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        const activeElement = document.activeElement;

        if (
          event.shiftKey &&
          (activeElement === firstElement || !mobileNavRef.current?.contains(activeElement))
        ) {
          event.preventDefault();
          lastElement.focus();
        } else if (
          !event.shiftKey &&
          (activeElement === lastElement || !mobileNavRef.current?.contains(activeElement))
        ) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const isCurrent = (section: string) => {
    if (section === 'label') return location.pathname === '/label' || location.pathname === '/news';
    if (section === 'academy') {
      return location.pathname.startsWith('/academy') || location.pathname === '/apply';
    }
    if (section === 'store') return location.pathname === '/store';
    if (section === 'account') {
      return location.pathname === '/account' || location.pathname.startsWith('/student');
    }
    return false;
  };

  return (
    <nav className="site-nav" aria-label="Primary navigation">
      <div className="nav-inner">
        <Link to="/" className="brand-lockup" aria-label="Lukulu Recordings home">
          <img src="/Lukulu_Logo.png" alt="" />
          <span>
            <strong>LUKULU RECORDINGS</strong>
            <small>Music. Education. Technology.</small>
          </span>
        </Link>

        <div className="desktop-nav" aria-label="Main destinations">
          {NAV_LINKS.map((link) => {
            const current = isCurrent(link.section);
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={
                  link.section === 'account'
                    ? `nav-cta${current ? ' is-current' : ''}`
                    : current
                      ? 'is-current'
                      : undefined
                }
                aria-current={current ? 'page' : undefined}
              >
                {Icon && <Icon aria-hidden="true" />}
                {link.label}
              </Link>
            );
          })}
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className="menu-toggle"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
        >
          {isOpen ? <XIcon aria-hidden="true" /> : <MenuIcon aria-hidden="true" />}
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={mobileNavRef}
            id="mobile-navigation"
            className="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
          >
            <div className="mobile-nav__signal" aria-hidden="true">
              <span>LUKULU RECORDINGS / DIVISIONS</span>
              <i />
            </div>
            {NAV_LINKS.map((link, index) => {
              const current = isCurrent(link.section);
              return (
                <Link
                  key={link.to}
                  ref={index === 0 ? firstMobileLinkRef : undefined}
                  to={link.to}
                  className={current ? 'is-current' : undefined}
                  aria-current={current ? 'page' : undefined}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {link.label}
                </Link>
              );
            })}
            <Link className="button button-primary" to="/enquire">
              Structured enquiry
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { IMAGES } from '../config';
import SafeImg from './SafeImg';
import { BRAND } from '../config';
import { CLOSE_SVG, INSTAGRAM_SVG } from './icons';

const navLinks = [
  { to: '/menu', label: 'Menu' },
  { to: '/about', label: 'About Us' },
  { to: '/events', label: 'Events' },
  { to: '/visit', label: 'Visit' },
  { to: '/track', label: 'Track order' },
];

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function HamburgerDrawer({ open, onClose }) {
  const drawerRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!open) return undefined;

    const drawer = drawerRef.current;
    const trigger = document.activeElement;
    const first = drawer?.querySelector(FOCUSABLE);
    if (first) first.focus();

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = drawer?.querySelectorAll(FOCUSABLE);
      if (!focusable || focusable.length === 0) return;
      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        firstEl.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div className="sf-drawer-overlay" onClick={onClose} />
      <div className="sf-hamburger-drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-label="Site menu">
        <header className="sf-drawer-header">
          <Link to="/" className="sf-drawer-logo" aria-label="Pistachio Caf&eacute; home">
            <SafeImg
              src={IMAGES.logo}
              label="Pistachio Caf&eacute;"
              alt="Pistachio Caf&eacute;"
              className="site-brand-logo"
            />
          </Link>
          <button type="button" className="sf-drawer-close" onClick={onClose} aria-label="Close menu">
            {CLOSE_SVG}
          </button>
        </header>

        <nav className="sf-drawer-nav" aria-label="Main">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `sf-drawer-link${isActive ? ' sf-drawer-link--active' : ''}`}
              onClick={onClose}
              end={link.to === '/'}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="sf-drawer-bottom">
          <Link to="/menu" className="sf-drawer-order" onClick={onClose}>
            Order now
          </Link>
          {BRAND.instagramUrl && (
            <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer" className="sf-drawer-instagram">
              {INSTAGRAM_SVG} Instagram
            </a>
          )}
        </div>
      </div>
    </>
  );
}

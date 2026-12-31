import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { IMAGES } from '../config';
import SafeImg from './SafeImg';

const navLinks = [
  { to: '/menu', label: 'Menu' },
  { to: '/about', label: 'About Us' },
  { to: '/events', label: 'Events' },
  { to: '/visit', label: 'Visit' },
  { to: '/track', label: 'Track order' },
];

const HAMBURGER_SVG = (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="4" y1="7" x2="18" y2="7" />
    <line x1="4" y1="11" x2="18" y2="11" />
    <line x1="4" y1="15" x2="18" y2="15" />
  </svg>
);

export default function SiteHeader({ menuOpen, onToggleMenu, onToggleCart, cartCount }) {
  const { pathname } = useLocation();
  const [atTop, setAtTop] = useState(true);

  // On the home page the header floats over the hero and turns solid once the
  // page scrolls, or while the mobile menu is open.
  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const over = pathname === '/' && atTop && !menuOpen;

  return (
    <header className={`site-header${over ? ' site-header--over' : ''}${menuOpen ? ' site-header--menu-open' : ''}`}>
      <div className="site-header-inner">
        <div className="site-header-start">
          <Link to="/" className="site-brand" aria-label="Pistachio Caf&eacute; home">
            <SafeImg
              src={IMAGES.logo}
              label="Pistachio Caf&eacute;"
              alt="Pistachio Caf&eacute;"
              className="site-brand-logo"
            />
          </Link>
        </div>

        <nav className="site-header-nav" aria-label="Main">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `site-nav-link${isActive ? ' site-nav-link--active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="site-header-actions">
          <Link to="/menu" className="site-order-btn">
            Order now
          </Link>

          <button
            type="button"
            className="site-icon-btn site-cart-btn"
            aria-label={`Open cart (${cartCount} ${cartCount === 1 ? 'item' : 'items'})`}
            onClick={onToggleCart}
          >
            <svg className="cart-glyph" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5.5 8.5h13l-1 11a1.5 1.5 0 0 1-1.5 1.4H8a1.5 1.5 0 0 1-1.5-1.4l-1-11Z" />
              <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
            </svg>
            {cartCount > 0 && <span key={cartCount} className="site-badge cart-badge-bump">{cartCount > 99 ? '99+' : cartCount}</span>}
          </button>

          <button
            type="button"
            className="site-menu-btn"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={onToggleMenu}
          >
            {HAMBURGER_SVG}
          </button>
        </div>
      </div>
    </header>
  );
}

import { hoursSummary } from '../config';
import { useHours } from '../hooks/useHours';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND, CONTACT, HAS_PHONE, HAS_WHATSAPP, IMAGES } from '../config';
import { subscribeNewsletter } from '../services/newsletter';
import { INSTAGRAM_SVG, WHATSAPP_SVG } from './icons';
import SafeImg from './SafeImg';
import './site-footer.css';

const exploreLinks = [
  { to: '/menu', label: 'Menu' },
  { to: '/about', label: 'About Us' },
  { to: '/events', label: 'Events' },
  { to: '/visit', label: 'Visit us' },
  { to: '/track', label: 'Track an order' },
];

const legalLinks = [
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
  { to: '/delivery-info', label: 'Delivery info' },
];

export default function SiteFooter() {
  useHours();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const year = new Date().getFullYear();

  async function handleSubscribe(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const result = await subscribeNewsletter(email);
      setMessage(result.alreadySubscribed ? 'You are already on the list.' : 'Thanks for subscribing.');
      setEmail('');
    } catch (error) {
      setMessage(error?.message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <footer className="site-footer" id="contact">
      <div className="container">
        <div className="pf-top">
          <div className="pf-brand">
            <SafeImg
              src={IMAGES.logo}
              label="Pistachio Caf&eacute;"
              alt="Pistachio Caf&eacute;"
              className="footer-brand-logo"
            />
            <div className="social-row">
              {BRAND.instagramUrl && (
                <a href={BRAND.instagramUrl} aria-label="Instagram" target="_blank" rel="noopener noreferrer">
                  {INSTAGRAM_SVG}
                </a>
              )}
              {HAS_WHATSAPP && CONTACT.whatsapp && (
                <a href={`https://wa.me/${CONTACT.whatsapp}`} aria-label="WhatsApp" target="_blank" rel="noopener noreferrer">
                  {WHATSAPP_SVG}
                </a>
              )}
            </div>
          </div>

          <nav className="pf-nav" aria-label="Footer">
            {exploreLinks.map((link) => (
              <Link key={link.to} to={link.to}>{link.label}</Link>
            ))}
          </nav>

          <div className="pf-join">
            <p>Get news and offers by email</p>
            <form className="newsletter-form" onSubmit={handleSubscribe}>
              <label className="sr-only" htmlFor="footer-email">
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@email.com"
                required
              />
              <button type="submit" disabled={busy}>
                {busy ? 'Joining\u2026' : 'Join'}
              </button>
            </form>
            {message && <p className="newsletter-note">{message}</p>}

          </div>
        </div>

        <div className="pf-info">
          <span>{CONTACT.address}</span>
          <span>{hoursSummary()}</span>
          {HAS_PHONE && CONTACT.phone && <a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a>}
        </div>

        <div className="pf-bottom">
          <span>&copy; {year} Pistachio Caf&eacute;</span>
          <div>
            {legalLinks.map((link) => (
              <Link key={link.to} to={link.to}>{link.label}</Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

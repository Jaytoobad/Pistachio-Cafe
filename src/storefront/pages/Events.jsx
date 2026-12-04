import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND } from '../config';
import { EVENTS_PAGE } from '../data/content';
import { fetchPublicEvents } from '../services/events';
import { formatAccra } from '../../lib/format';
import Seo from '../components/Seo';

const DATE_FORMAT = { weekday: 'long', day: 'numeric', month: 'long' };
const TIME_FORMAT = { hour: 'numeric', minute: '2-digit' };

const safeUrl = (url) => (/^https?:\/\//i.test(url || '') ? url : null);

function EventMeta({ event }) {
  return (
    <div className="ev-meta">
      <span>{formatAccra(event.starts_at, DATE_FORMAT)}</span>
      <span>{formatAccra(event.starts_at, TIME_FORMAT)}{event.ends_at ? ` to ${formatAccra(event.ends_at, TIME_FORMAT)}` : ''}</span>
      {event.venue && <span>{event.venue}</span>}
    </div>
  );
}

function BookLink({ event, className = 'btn btn-primary ev-cta' }) {
  const href = safeUrl(event.registration_url);
  if (!href || event.status !== 'published') return null;
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">Book your place</a>;
}

function EventCard({ event, past }) {
  const cancelled = event.status === 'cancelled';
  return (
    <article className="ev-card">
      <div className="ev-card-media">
        {event.cover_url && <img src={event.cover_url} alt="" loading="lazy" decoding="async" />}
        {(past || cancelled) && <span className="ev-tag ev-tag--done">{cancelled ? 'Cancelled' : 'Past event'}</span>}
      </div>
      <div className="ev-card-body">
        <EventMeta event={event} />
        <h3>{event.title}</h3>
        {event.description && <p>{event.description}</p>}
        {!past && !cancelled && <BookLink event={event} />}
      </div>
    </article>
  );
}

export default function Events() {
  const [events, setEvents] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchPublicEvents().then((rows) => { if (alive) setEvents(rows); }).catch(() => { if (alive) setEvents([]); });
    return () => { alive = false; };
  }, []);

  const { upcoming, past, featured } = useMemo(() => {
    const now = Date.now();
    const list = events || [];
    const isUpcoming = (e) => e.status === 'published' && new Date(e.ends_at || e.starts_at).getTime() >= now;
    const up = list.filter(isUpcoming);
    const feat = up.find((e) => e.is_featured) || null;
    return {
      upcoming: up.filter((e) => e !== feat),
      featured: feat,
      past: list.filter((e) => !isUpcoming(e)).sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at)),
    };
  }, [events]);

  const hasUpcoming = upcoming.length > 0 || featured;

  return (
    <div>
      <Seo title="Events | Pistachio Cafe" description="Discover upcoming gatherings and special evenings at Pistachio Cafe in Spintex, Accra." />

      <section className="section">
        <div className="container events-layout">
          <div className="events-intro">
            <p className="page-hero-eyebrow">{EVENTS_PAGE.eyebrow}</p>
            <h1 className="page-hero-title">{EVENTS_PAGE.heading}</h1>
            <p className="page-hero-desc">{EVENTS_PAGE.intro}</p>
          </div>

          {events === null && <p role="status" className="events-loading">Loading events...</p>}

          {featured && (
            <article className="ev-featured" aria-label="Featured event">
              <div className="ev-featured-media">{featured.cover_url && <img src={featured.cover_url} alt="" decoding="async" />}</div>
              <div className="ev-featured-body">
                <p className="events-empty-label" style={{ color: 'var(--color-pistachio)' }}>Featured event</p>
                <h2>{featured.title}</h2>
                <EventMeta event={featured} />
                {featured.description && <p>{featured.description}</p>}
                <BookLink event={featured} className="px-btn px-btn-solid" />
              </div>
            </article>
          )}

          {upcoming.length > 0 && (
            <>
              <h2 className="ev-section-title">Coming up</h2>
              <div className="ev-grid">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div>
            </>
          )}

          {events !== null && !hasUpcoming && (
            <section className="events-empty ev-empty" aria-labelledby="events-empty-title">
              <p className="events-empty-label">{BRAND.location}</p>
              <h2 id="events-empty-title">{EVENTS_PAGE.emptyHeading}</h2>
              <p>{EVENTS_PAGE.emptyBody}</p>
              <div className="events-actions">
                <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">{EVENTS_PAGE.instagramLabel}</a>
                <Link to="/visit" className="btn btn-outline">{EVENTS_PAGE.visitLabel}</Link>
              </div>
            </section>
          )}

          {past.length > 0 && (
            <>
              <h2 className="ev-section-title">Past events</h2>
              <div className="ev-grid">{past.map((e) => <EventCard key={e.id} event={e} past />)}</div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

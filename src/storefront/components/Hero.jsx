import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES, formatClock } from '../config';
import { HOME_HERO } from '../data/content';
import HeroCanvas from './HeroCanvas';
import { useMediaQuery } from '../../lib/hooks/useMediaQuery';

const HEADLINE_LINES = ['Elegance', 'you can taste'];

export default function Hero({ status, todayHours }) {
  const rootRef = useRef(null);
  const { matches: prefersReducedMotion } = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { matches: isMobile } = useMediaQuery('(max-width: 599px)');
  const { matches: isTablet } = useMediaQuery('(min-width: 600px) and (max-width: 899px)');

  return (
    <section ref={rootRef} className="px-hero" aria-labelledby="px-hero-title">
      <HeroCanvas
        reducedMotion={prefersReducedMotion}
        mobile={isMobile}
        tablet={isTablet}
      />
      <div className="px-hero-light" aria-hidden="true" />
      <div className="px-hero-vignette" aria-hidden="true" />
      <div className="px-hero-inner">
        <div className="px-arch" aria-hidden="true">
          <img
            className="px-arch-img"
            src={IMAGES.heroSecond}
            alt=""
            width="768"
            height="768"
            fetchPriority="high"
            loading="eager"
          />
        </div>

        <div className="px-hero-copy">
          <p className="px-hero-status">
            <span className={`px-dot${status.isOpen ? ' is-open' : ''}`} aria-hidden="true" />
            {status.isOpen ? 'Open now' : 'Closed'}, today {formatClock(todayHours.open)} to {formatClock(todayHours.close)}
          </p>

          <h1 id="px-hero-title" className="px-hero-title" aria-label={HEADLINE_LINES.join(' ')}>
            {HEADLINE_LINES.map((line) => (
              <span key={line} className="px-hero-line">{line}</span>
            ))}
          </h1>

          <div className="px-hero-foot">
            <p className="px-hero-sub">{HOME_HERO.subline}</p>
            <div className="px-hero-actions">
              <Link to="/menu" className="px-btn px-btn-solid">
                See the menu
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

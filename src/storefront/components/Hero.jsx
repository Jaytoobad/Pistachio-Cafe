import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { IMAGES, formatClock } from '../config';
import { HOME_HERO } from '../data/content';
import { prefersReducedMotion } from '../motion/prefs';
import SplitText from '../motion/SplitText';
import Magnetic from '../motion/Magnetic';
import PistachioSeeds from './PistachioSeeds';

gsap.registerPlugin(ScrollTrigger);

const HEADLINE_LINES = ['Elegance', 'you can taste'];

export default function Hero({ status, todayHours }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      // Entrance: the arch opens, then the copy settles in beneath the headline.
      gsap.from('.px-arch', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 28px 28px)', duration: 1.4, ease: 'expo.out', delay: 0.1 });
      gsap.from('.px-arch-img', { scale: 1.25, duration: 1.8, ease: 'expo.out', delay: 0.1 });
      gsap.from('.px-hero-rise', { y: 28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, delay: 0.85 });

      // Scrolling away: the arch drifts slower than the page, the headline lifts.
      const scrub = { trigger: root, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.px-arch', { yPercent: 8, ease: 'none', scrollTrigger: scrub });
      gsap.to('.px-arch-img', { scale: 1.12, ease: 'none', scrollTrigger: scrub });
      gsap.to('.px-hero-title', { yPercent: -6, ease: 'none', scrollTrigger: scrub });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={rootRef} className="px-hero" aria-labelledby="px-hero-title">
      <div className="px-hero-glow" aria-hidden="true" />

      <PistachioSeeds />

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
          <p className="px-hero-status px-hero-rise">
            <span className={`px-dot${status.isOpen ? ' is-open' : ''}`} aria-hidden="true" />
            {status.isOpen ? 'Open now' : 'Closed'}, today {formatClock(todayHours.open)} to {formatClock(todayHours.close)}
          </p>

          <h1 id="px-hero-title" className="px-hero-title" aria-label={HEADLINE_LINES.join(' ')}>
            {HEADLINE_LINES.map((line, index) => (
              <SplitText
                key={line}
                as="span"
                decorative
                className="px-hero-line"
                text={line}
                delay={0.35 + index * 0.28}
              />
            ))}
          </h1>

          <div className="px-hero-foot">
            <p className="px-hero-sub px-hero-rise">{HOME_HERO.subline}</p>
            <div className="px-hero-actions px-hero-rise">
              <Magnetic>
                <Link to="/menu" className="px-btn px-btn-solid" data-cursor>
                  Order now
                </Link>
              </Magnetic>
              <Link to="/menu" className="px-btn px-btn-ghost" data-cursor>
                See the menu
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="px-scroll-hint px-hero-rise" aria-hidden="true">
        <span>Scroll</span>
        <i />
      </div>
    </section>
  );
}

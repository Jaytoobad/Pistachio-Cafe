import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap } from 'gsap';
import { prefersReducedMotion } from './prefs';

// A pistachio-green curtain that lifts off the new page whenever the route
// changes. It covers the page in the same frame the route swaps, so there is
// never a flash of the old content.
export default function PageWipe() {
  const { pathname } = useLocation();
  const panelRef = useRef(null);
  const first = useRef(true);

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    const panel = panelRef.current;
    if (!panel || prefersReducedMotion()) return undefined;

    gsap.killTweensOf(panel);
    gsap.set(panel, { yPercent: 0, display: 'block' });
    const tween = gsap.to(panel, {
      yPercent: -100,
      duration: 0.85,
      delay: 0.12,
      ease: 'expo.inOut',
      onComplete: () => gsap.set(panel, { display: 'none' }),
    });
    return () => tween.kill();
  }, [pathname]);

  return (
    <div ref={panelRef} className="px-wipe" aria-hidden="true" style={{ display: 'none' }}>
      <svg className="px-wipe-seed" viewBox="0 0 40 64" width="40" height="64">
        <path d="M20 2C8 12 4 30 8 46c3 10 8 16 12 16s9-6 12-16c4-16 0-34-12-44Z" fill="currentColor" />
      </svg>
    </div>
  );
}

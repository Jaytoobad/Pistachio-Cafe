import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { hasFinePointer, prefersReducedMotion } from './prefs';

const INTERACTIVE = 'a, button, [role="button"], input, select, textarea, label, [data-cursor]';

// A soft green ring that trails the pointer and swells over anything
// clickable. The normal cursor stays visible; this only accompanies it.
export default function Cursor() {
  const ringRef = useRef(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || !hasFinePointer() || prefersReducedMotion()) return undefined;

    gsap.set(ring, { xPercent: -50, yPercent: -50 });
    const moveX = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3.out' });
    const moveY = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3.out' });

    const onMove = (event) => {
      ring.classList.add('is-visible');
      moveX(event.clientX);
      moveY(event.clientY);
      ring.classList.toggle('is-active', Boolean(event.target.closest?.(INTERACTIVE)));
    };
    const onLeave = () => ring.classList.remove('is-visible');

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return <div ref={ringRef} className="px-cursor" aria-hidden="true" />;
}

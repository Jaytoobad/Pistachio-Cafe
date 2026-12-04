import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from './prefs';

// Splits a headline into words and letters and rises each letter into place.
// The full sentence stays available to screen readers through aria-label.
export default function SplitText({
  text,
  as: Tag = 'span',
  className = '',
  delay = 0,
  stagger = 0.032,
  start = true,
  decorative = false,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const letters = el.querySelectorAll('.px-letter');

    if (prefersReducedMotion() || !start) {
      gsap.set(letters, { yPercent: start ? 0 : 115 });
      return undefined;
    }

    const tween = gsap.fromTo(
      letters,
      { yPercent: 115, rotate: 7 },
      { yPercent: 0, rotate: 0, duration: 1.05, ease: 'expo.out', stagger, delay },
    );
    return () => tween.kill();
  }, [start, delay, stagger, text]);

  const words = String(text).split(' ');

  return (
    <Tag ref={ref} className={className} {...(decorative ? { 'aria-hidden': 'true' } : { 'aria-label': text })}>
      {words.map((word, wi) => (
        <span className="px-word" key={`${word}-${wi}`} aria-hidden="true">
          {Array.from(word).map((char, ci) => (
            <span className="px-letter-mask" key={ci}>
              <span className="px-letter">{char}</span>
            </span>
          ))}
          {wi < words.length - 1 ? '\u00a0' : null}
        </span>
      ))}
    </Tag>
  );
}

/* global performance, requestAnimationFrame, cancelAnimationFrame */
import { useEffect, useRef, useState } from 'react';

// Counts a number up to its target so the dashboard feels alive.
export function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const end = Number(target) || 0;
    if (reduce) { setValue(end); return undefined; }
    const start = performance.now();
    const begin = from.current;
    let raf = 0;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setValue(begin + (end - begin) * eased);
      if (t < 1) raf = requestAnimationFrame(step);
      else from.current = end;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

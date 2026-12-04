import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './prefs';

gsap.registerPlugin(ScrollTrigger);

// Anything that scrolls on its own (drawers, dialogs) must not be hijacked by
// the page's smooth scroll.
const isOwnScroller = (node) =>
  Boolean(node.closest('[role="dialog"], [aria-modal="true"], [data-lenis-prevent], [class*="drawer"], [class*="modal"]'));

let instance = null;

export function scrollToTop() {
  if (instance) instance.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
}

export default function SmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      smoothWheel: true,
      prevent: isOwnScroller,
    });
    instance = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      instance = null;
    };
  }, []);

  // Every new page starts at the top.
  useEffect(() => {
    scrollToTop();
  }, [pathname]);

  return null;
}

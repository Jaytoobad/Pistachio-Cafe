import { useEffect, useRef } from 'react';
import './hero-stage.css';

const DIR = '/images/hero/stage/';
/* d = [x, y, width] in pixels of the 1672x941 reference.
   m = [left, top, width] in % of the hero on phones (no m: hidden on phones). */
const NUTS = [
  { d: [831, 121, 133], m: [66, 9, 17] },
  { d: [1561, 11, 111] },
  { d: [1446, 201, 112], m: [83, 27, 15] },
  { d: [1478, 462, 154], m: [78, 47, 22], front: true },
  { d: [1318, 726, 158], front: true },
  { d: [898, 354, 123], m: [2, 20, 17] },
  { d: [691, 258, 96], m: [30, 11, 11] },
  { d: [749, 518, 98] },
  { d: [13, 426, 105], m: [-4, 42, 18] },
  { d: [26, 251, 80], m: [8, 8, 12] },
];

export default function HeroStage() {
  const backRef = useRef(null);
  const frontRef = useRef(null);

  useEffect(() => {
    const hero = backRef.current.parentElement;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const items = [backRef.current, frontRef.current]
      .flatMap((root) => [...root.querySelectorAll('.px-nut')])
      .map((el, i) => ({ el, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, phase: i * 1.7 }));
    let raf = 0, last = 0, visible = true, prev = null;

    const push = (px, py) => {
      const speed = prev ? Math.min(60, Math.hypot(px - prev.x, py - prev.y)) : 0;
      prev = { x: px, y: py };
      for (const n of items) {
        const b = n.el.getBoundingClientRect();
        if (!b.width) continue;
        const dx = b.left + b.width / 2 - px, dy = b.top + b.height / 2 - py;
        const dist = Math.hypot(dx, dy) || 1, reach = b.width / 2 + 70;
        if (dist > reach) continue;
        const force = (1 - dist / reach) * (230 + speed * 9);
        n.vx += (dx / dist) * force;
        n.vy += (dy / dist) * force;
        n.vr += (dx > 0 ? 1 : -1) * force * 0.6;
      }
    };
    const onPointer = (e) => { if (e.pointerType !== 'touch') push(e.clientX, e.clientY); };
    // Touch events keep firing while the page scrolls; pointer events are cancelled.
    const onTouch = (e) => { const t = e.touches[0]; if (t) push(t.clientX, t.clientY); };
    const onEnd = () => { prev = null; };

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000 || 0, 1 / 30);
      last = now;
      if (!visible) return;
      const t = now / 1000;
      for (const n of items) {
        n.vx = (n.vx - n.x * 14 * dt) * Math.exp(-2.6 * dt);
        n.vy = (n.vy - n.y * 14 * dt) * Math.exp(-2.6 * dt);
        n.vr = (n.vr - n.r * 10 * dt) * Math.exp(-2.2 * dt);
        n.x += n.vx * dt; n.y += n.vy * dt; n.r += n.vr * dt;
        const bx = Math.cos(t * 0.7 + n.phase) * 16;
        const by = Math.sin(t * 1.15 + n.phase) * 28;
        const br = Math.sin(t * 0.6 + n.phase * 2) * 18;
        n.el.style.transform = `translate3d(${n.x + bx}px, ${n.y + by}px, 0) rotate(${n.r + br}deg)`;
      }
    };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(hero);
    hero.addEventListener('pointermove', onPointer, { passive: true });
    hero.addEventListener('pointerdown', onPointer, { passive: true });
    hero.addEventListener('touchstart', onTouch, { passive: true });
    hero.addEventListener('touchmove', onTouch, { passive: true });
    hero.addEventListener('touchend', onEnd, { passive: true });
    hero.addEventListener('pointerleave', onEnd, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      hero.removeEventListener('pointermove', onPointer);
      hero.removeEventListener('pointerdown', onPointer);
      hero.removeEventListener('touchstart', onTouch);
      hero.removeEventListener('touchmove', onTouch);
      hero.removeEventListener('touchend', onEnd);
      hero.removeEventListener('pointerleave', onEnd);
    };
  }, []);

  const nuts = (front) => NUTS.map((nut, i) => (Boolean(nut.front) === front && (
    <img
      key={i}
      className={`px-nut${nut.m ? '' : ' px-nut-wide'}`}
      src={`${DIR}nut-${i}.webp`}
      alt=""
      draggable="false"
      style={{
        '--x': `${(nut.d[0] / 1672) * 100}%`,
        '--y': `${(nut.d[1] / 941) * 100}%`,
        '--w': `${(nut.d[2] / 1672) * 100}%`,
        ...(nut.m && { '--mx': `${nut.m[0]}%`, '--my': `${nut.m[1]}%`, '--mw': `${nut.m[2]}%` }),
      }}
    />
  )));
  return (
    <>
      <div ref={backRef} className="px-stage" aria-hidden="true">
        <picture>
          <source media="(max-width: 899px)" srcSet={`${DIR}plate-mobile.webp`} />
          <img className="px-stage-plate" src={`${DIR}plate.webp`} alt="" fetchPriority="high" />
        </picture>
        <div className="px-stage-fit">{nuts(false)}</div>
      </div>
      <div ref={frontRef} className="px-stage px-stage-front" aria-hidden="true">
        <div className="px-stage-fit">{nuts(true)}</div>
      </div>
    </>
  );
}

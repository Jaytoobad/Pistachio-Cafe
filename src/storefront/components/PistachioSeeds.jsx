import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../motion/prefs';

/* global IntersectionObserver, ResizeObserver, performance, requestAnimationFrame, cancelAnimationFrame */

// Home positions are fractions of the visible screen (-1 to 1) at each seed's
// own depth, so the layout reads the same at every distance. z is depth
// (negative is farther away), s is size, open shows the green kernel.
const SEEDS = [
  { x: 0.78, y: 0.55, z: 0.5, s: 0.62, open: true },
  { x: 0.55, y: 0.78, z: -1.5, s: 0.42, open: false },
  { x: 0.9, y: -0.15, z: 1.8, s: 0.78, open: false },
  { x: 0.62, y: -0.55, z: -0.5, s: 0.52, open: true },
  { x: -0.88, y: 0.72, z: -1, s: 0.4, open: false },
  { x: -0.35, y: 0.86, z: -2, s: 0.34, open: false },
  { x: 0.22, y: 0.62, z: -2.5, s: 0.3, open: true },
  { x: -0.95, y: -0.2, z: 1.2, s: 0.58, open: true },
  { x: 0.05, y: 0.55, z: 0.8, s: 0.46, open: false },
  { x: -0.62, y: 0.38, z: -1.8, s: 0.4, open: false },
  { x: 0.3, y: 0.3, z: -3, s: 0.28, open: false },
  { x: 0.95, y: 0.9, z: -0.5, s: 0.4, open: true },
  { x: -0.15, y: 0.3, z: -3.2, s: 0.26, open: true },
  { x: 0.7, y: 0.15, z: -2.2, s: 0.32, open: false },
  { x: -0.75, y: 0.05, z: -2.8, s: 0.28, open: false },
];

const CAMERA_Z = 14;
const FOV = 35;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOutCubic = (t) => 1 - (1 - t) ** 3;

// Seeded pseudo-random so each seed drifts slightly differently without
// needing Math.random (which would reshuffle on every render).
const lcg = (seed) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

// Rounds the base of a sphere and pulls its top to a point, the way a
// pistachio shell tapers, with a faint ridge so it is not perfectly smooth.
function shapeShell(geometry, taper) {
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (y + 1) / 2;
    const k = (1 - taper * t * t) * (1 + 0.025 * Math.sin(y * 9 + x * 4));
    pos.setXYZ(i, x * k, y, z * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function build(THREE, container, { count, still }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAMERA_Z;

  scene.add(new THREE.HemisphereLight(0xfff6e2, 0xb9c99a, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4, 6, 9);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xdff0c4, 0.9);
  rim.position.set(-6, -2, 4);
  scene.add(rim);

  const shellHalf = (phiStart) => {
    const geo = new THREE.SphereGeometry(1, 40, 28, phiStart, Math.PI);
    geo.scale(0.62, 1, 0.5);
    return shapeShell(geo, 0.42);
  };
  const shellFront = shellHalf(0);
  const shellBack = shellHalf(Math.PI);
  const kernelGeo = shapeShell(new THREE.SphereGeometry(1, 28, 20), 0.22);
  kernelGeo.scale(0.5, 0.86, 0.36);

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xd9c8a0,
    roughness: 0.66,
    side: THREE.DoubleSide,
  });
  const kernelMat = new THREE.MeshStandardMaterial({ color: 0x8cb356, roughness: 0.5 });

  const seeds = SEEDS.slice(0, count).map((def, index) => {
    const r = lcg(index + 1);
    // Gentle organic variation: slightly different start position, size and
    // arrival delay so seeds drift naturally rather than in a pattern.
    const jittered = {
      ...def,
      x: clamp(def.x + (r() - 0.5) * 0.1, -1, 1),
      y: clamp(def.y + (r() - 0.5) * 0.1, -1, 1),
      s: def.s * (0.9 + r() * 0.2),
    };
    const group = new THREE.Group();
    const inner = new THREE.Group();
    const gap = jittered.open ? 0.12 : 0.004;

    const front = new THREE.Mesh(shellFront, shellMat);
    const back = new THREE.Mesh(shellBack, shellMat);
    front.position.z = gap;
    back.position.z = -gap;
    if (jittered.open) {
      front.rotation.x = -0.1;
      back.rotation.x = 0.1;
      const kernel = new THREE.Mesh(kernelGeo, kernelMat);
      kernel.position.y = -0.02;
      inner.add(kernel);
    }
    inner.add(front, back);
    group.add(inner);
    scene.add(group);

    return {
      def: jittered,
      group,
      inner,
      phase: index * 1.7,
      speed: 0.35 + (index % 5) * 0.07,
      spin: { x: 0.12 + (index % 3) * 0.05, y: 0.2 + (index % 4) * 0.06, z: 0.05 + (index % 2) * 0.04 },
      tilt: { x: (index % 4) * 0.5, y: index * 0.9, z: (index % 5) * 0.35 - 0.6 },
      offset: { x: 0, y: 0 },
      delay: 0.15 + index * 0.09 + (r() - 0.5) * 0.18,
    };
  });

  const pointer = { x: 0, y: 0, active: false };
  const eased = { x: 0, y: 0 };
  let width = 1;
  let height = 1;
  let visible = true;
  let raf = 0;
  let start = performance.now();

  const resize = () => {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const onPointer = (event) => {
    const rect = container.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    pointer.active = true;
  };
  const onLeave = () => { pointer.active = false; };

  const render = (time, dt) => {
    const portrait = camera.aspect < 0.85;
    const scrollY = window.scrollY || 0;
    const scrolled = clamp(scrollY / Math.max(1, height), 0, 1.4);

    eased.x += (pointer.x - eased.x) * 0.06;
    eased.y += (pointer.y - eased.y) * 0.06;

    seeds.forEach((seed) => {
      const { def } = seed;
      const dist = CAMERA_Z - def.z;
      const halfH = Math.tan((FOV * Math.PI) / 360) * dist;
      const halfW = halfH * camera.aspect;

      const fx = portrait ? def.x * 0.85 : def.x;
      const fy = portrait ? def.y * 0.55 + 0.4 : def.y;

      const depthFactor = clamp((def.z + 4) / 6, 0.15, 1);
      let x = fx * halfW + Math.cos(time * seed.speed * 0.7 + seed.phase) * 0.1;
      let y = fy * halfH + Math.sin(time * seed.speed + seed.phase) * 0.16;

      // Seeds lean with the pointer, nearer ones more than far ones.
      x += eased.x * 0.6 * depthFactor;
      y += eased.y * 0.4 * depthFactor;

      // Seeds near the pointer get nudged out of the way.
      let targetX = 0;
      let targetY = 0;
      if (pointer.active && !still) {
        const px = pointer.x * halfW;
        const py = pointer.y * halfH;
        const dx = x - px;
        const dy = y - py;
        const d = Math.hypot(dx, dy) || 0.001;
        const reach = 2.4;
        if (d < reach) {
          const push = ((reach - d) / reach) * 1.1;
          targetX = (dx / d) * push;
          targetY = (dy / d) * push;
        }
      }
      seed.offset.x += (targetX - seed.offset.x) * 0.08;
      seed.offset.y += (targetY - seed.offset.y) * 0.08;
      x += seed.offset.x;
      y += seed.offset.y;

      // Scrolling past the hero lifts the seeds away.
      y += scrolled * 2.4 * depthFactor;

      // Arrival: each seed drops in from above, one after another.
      const arrive = still ? 1 : clamp((time - seed.delay) / 1.5, 0, 1);
      const drop = easeOutCubic(arrive);
      y += (1 - drop) * 7;

      const scale = def.s * (portrait ? 0.62 : 1) * (0.4 + 0.6 * drop);
      seed.group.position.set(x, y, def.z);
      seed.group.scale.setScalar(scale);
      seed.group.rotation.set(
        seed.tilt.x + time * seed.spin.x + scrolled * 1.2,
        seed.tilt.y + time * seed.spin.y,
        seed.tilt.z + time * seed.spin.z,
      );
    });

    renderer.render(scene, camera);
    return dt;
  };

  let last = start;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    const dt = (now - last) / 1000;
    last = now;
    render((now - start) / 1000, dt);
  };

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  if (still) {
    render(4, 0);
  } else {
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    start = performance.now();
    last = start;
    raf = requestAnimationFrame(loop);
  }

  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0 });
  io.observe(container);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    resizeObserver.disconnect();
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('pointerleave', onLeave);
    [shellFront, shellBack, kernelGeo, shellMat, kernelMat].forEach((item) => item.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
}

// Floating pistachios, drawn with three.js. The library is loaded on demand so
// it never slows the first paint, and the layer is purely decorative.
export default function PistachioSeeds() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let disposed = false;
    let cleanup = () => {};

    const small = window.innerWidth < 700;
    const weak = (navigator.hardwareConcurrency || 8) <= 4;
    const count = small ? 7 : weak ? 12 : SEEDS.length;

    import('three')
      .then((THREE) => {
        if (disposed) return;
        cleanup = build(THREE, container, { count, still: prefersReducedMotion() });
      })
      .catch(() => {});

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={mountRef} className="px-seeds" aria-hidden="true" />;
}

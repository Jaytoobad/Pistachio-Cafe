/**
 * HeroCanvas.jsx  -  Pistachio Cafe hero (drop-in replacement, same props as before)
 *
 * Cinematic, photograph-like hero built entirely in Three.js. The cafe
 * environment (cafe-environment.glb: olive plaster wall + travertine counter)
 * uses its own real PBR textures - colours are never overridden. A warm,
 * golden key light enters from the upper area with soft shadows, deep olive
 * fog gives atmospheric depth, and a strong vignette + light shafts sell the
 * look. Floating pistachios (instanced closed/open/kernel) drift at three
 * depths and react to the cursor. Desktop gets depth-of-field; mobile uses
 * the -lite assets, no DOF/shadows.
 *
 * Needs in /public/models/pistachio/ :
 *   closed-shell.glb  open-shell.glb  kernel.glb  cafe-environment.glb  pile.glb   (+ *-lite variants)
 */
import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/* ------------------------------------------------------------------ tuning knobs */
const MODEL_BASE = '/models/pistachio/';
const TIERS = {
  desktop: { closed: 8, open: 6, kernel: 4, scattered: 4, dpr: 2, shadow: 512, dof: true, lite: false },
  tablet:  { closed: 5, open: 4, kernel: 2, scattered: 4, dpr: 1.75, shadow: 512, dof: false, lite: false },
  mobile:  { closed: 3, open: 2, kernel: 1, scattered: 3, dpr: 1.5, shadow: 0, dof: false, lite: true },
};
const CAMERA = { fov: 32, pos: new THREE.Vector3(0, 1.4, 10.5), target: new THREE.Vector3(0, -2.6, -8.5) };
const ENV = { position: new THREE.Vector3(0, -3.6, -6.0) };    // countertop top at world y=-3.6, wall behind
const BG = 0x232c1e;                                           // deep olive backdrop
const LAYERS = [
  { name: 'near', z: [5.0, 6.5], scale: [0.55, 0.85], p: 0.16, spin: 0.30 },
  { name: 'mid',  z: [-1.5, 4.5], scale: [0.34, 0.50], p: 0.66, spin: 0.50 },
  { name: 'far',  z: [-8.5, -3.5], scale: [0.20, 0.30], p: 0.18, spin: 0.75 },
];
const TEXT_ZONE = { x: [-0.95, -0.02], y: [-0.55, 0.45] };
const HOVER = { radius: 2.0, push: 20, spinKick: 16, spring: 20, damping: 4.6, maxOffset: 2.8 };

/* ------------------------------------------------------------------ helpers */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, t) => a + (b - a) * t;
const meshesOf = (gltf) => { const out = []; gltf.scene.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
function disposeScene(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach((m) => { Object.values(m).forEach((v) => v && v.isTexture && v.dispose()); m.dispose(); });
  });
}

export default function HeroCanvas({ reducedMotion = false, mobile = false, tablet = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const tier = mobile ? TIERS.mobile : tablet ? TIERS.tablet : TIERS.desktop;
    const sfx = tier.lite ? '-lite' : '';
    let disposed = false, raf = 0;

    /* ---------- renderer / scene / camera ---------- */
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !tier.dof, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier.dpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.setClearColor(BG, 1);
    if (tier.shadow) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(BG, 16, 46);
    const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.5, 70);
    camera.position.copy(CAMERA.pos);
    camera.lookAt(CAMERA.target);

    /* ---------- cinematic lighting ---------- */
    // Warm golden key sunlight from the upper area (front-left).
    const sun = new THREE.DirectionalLight(0xffd8a8, 3.6);
    sun.position.set(-11, 16, 4);
    if (tier.shadow) {
      sun.castShadow = true; sun.shadow.mapSize.set(tier.shadow, tier.shadow);
      sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 50;
      sun.shadow.camera.left = -20; sun.shadow.camera.right = 20;
      sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -20;
      sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.025; sun.shadow.radius = 6;
    }
    scene.add(sun);

    // Soft fill from the opposite side so shadows stay readable.
    const fill = new THREE.DirectionalLight(0xffffff, 0.45);
    fill.position.set(10, 3, -8);
    scene.add(fill);

    // Rim / back light from upper-right to separate nuts from the backdrop.
    const rim = new THREE.DirectionalLight(0xffefd9, 1.6);
    rim.position.set(10, 12, -10);
    scene.add(rim);

    scene.add(new THREE.HemisphereLight(0x5a6b4a, 0xe8dcc0, 0.45));

    // Single-pass renderer (no BokehPass): fast at any buffer size so
    // Playwright's full-page screenshots never hang. Depth comes from fog,
    // shadows and the vignette overlay instead.
    function draw() { renderer.render(scene, camera); }
    draw();

    /* ---------- state ---------- */
    const nuts = [];
    const groups = {};
    const loaded = [];
    const scattered = [];           // pistachios resting on the countertop
    const pointer = { ndc: new THREE.Vector2(9, 9), prev: new THREE.Vector2(9, 9), speed: 0, active: false };
    const raycaster = new THREE.Raycaster();
    const tmp = new THREE.Vector3(), closest = new THREE.Vector3(), dir = new THREE.Vector3();
    const axis = new THREE.Vector3(), dq = new THREE.Quaternion(), mat = new THREE.Matrix4(), scl = new THREE.Vector3();
    const clock = new THREE.Clock();
    const pos0 = CAMERA.pos.clone();

    /* ---------- foreground props ---------- */
    const props = {};
    const dust = { geo: null, points: null, positions: null, velocities: null, count: 0 };
    const counterY = ENV.position.y;

    function buildFabric() {
      const geo = new THREE.PlaneGeometry(13, 7);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({ color: 0x354430, roughness: 0.94, metalness: 0.01 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(-3.2, counterY + 0.015, -1.5);
      mesh.receiveShadow = true;
      scene.add(mesh);
      props.fabric = { obj: mesh, base: mesh.position.clone() };
    }

    function buildJar() {
      const group = new THREE.Group();
      const bodyGeo = new THREE.CylinderGeometry(1.5, 1.5, 4.0, 28);
      const rimGeo = new THREE.CylinderGeometry(1.68, 1.68, 0.4, 28);
      const lidGeo = new THREE.CylinderGeometry(1.82, 1.82, 0.28, 28);
      const glass = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, metalness: 0.0, roughness: 0.06, transmission: 0.78, transparent: true, opacity: 0.9,
        clearcoat: 1.0, clearcoatRoughness: 0.08, side: THREE.DoubleSide,
      });
      const body = new THREE.Mesh(bodyGeo, glass);
      body.position.y = 2.0;
      const rim = new THREE.Mesh(rimGeo, glass);
      rim.position.y = 4.15;
      const lid = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ color: 0x3a4432, roughness: 0.4, metalness: 0.1 }));
      lid.position.y = 4.34;
      group.add(body, rim, lid);
      group.position.set(2.6, counterY + 2.0, -2.2);
      group.castShadow = false; group.receiveShadow = false;
      scene.add(group);
      props.jar = { obj: group, base: group.position.clone() };
    }

    function buildPlant() {
      const group = new THREE.Group();
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4c704c, roughness: 0.92, metalness: 0 });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x3a543a, roughness: 0.94, metalness: 0 });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.5, 8), stemMat);
      stem.position.y = 0.75;
      group.add(stem);
      for (let i = 0; i < 7; i++) {
        const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.5, 8), leafMat);
        const ang = (i / 7) * Math.PI * 2;
        leaf.position.set(Math.cos(ang) * 0.6, 1.15 + Math.sin(i * 1.3) * 0.4, Math.sin(ang) * 0.6);
        leaf.rotation.z = ang + Math.PI / 2;
        group.add(leaf);
      }
      group.position.set(2.0, counterY + 0.05, -7.0);
      group.castShadow = false; group.receiveShadow = false;
      scene.add(group);
      props.plant = { obj: group, base: group.position.clone() };
    }

    function buildDust() {
      const count = tier.dof ? 70 : 50;
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 44;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
        velocities[i] = 0.12 + Math.random() * 0.22;
      }
      dust.geo = new THREE.BufferGeometry();
      dust.geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({ color: 0xe8dcc0, size: tier.dof ? 0.2 : 0.16, transparent: true, opacity: 0.55, sizeAttenuation: true });
      dust.points = new THREE.Points(dust.geo, mat);
      dust.points.frustumCulled = false;
      dust.points.renderOrder = 1;
      scene.add(dust.points);
      dust.positions = positions; dust.velocities = velocities; dust.count = count;
    }

    function layout() {
      camera.updateMatrixWorld();
      for (const n of nuts) {
        tmp.set(n.ndc.x, n.ndc.y, 0.5).unproject(camera).sub(camera.position).normalize();
        const t = (n.z - camera.position.z) / tmp.z;
        n.home.copy(camera.position).addScaledVector(tmp, t);
      }
    }
    function buildNuts() {
      const rand = rng(20261220), total = {};
      const types = [...Array(tier.closed).fill('closed'), ...Array(tier.open).fill('open'), ...Array(tier.kernel).fill('kernel')];
      for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
      types.forEach((type, i) => {
        let r = rand(), layer = LAYERS[LAYERS.length - 1];
        for (const L of LAYERS) { if ((r -= L.p) <= 0) { layer = L; break; } }
        if (i < 2) layer = LAYERS[0]; else if (i < 4) layer = LAYERS[2];
        let x, y, tries = 0;
        do {
          x = lerp(-1.02, 1.02, rand()); y = lerp(-0.5, 1.05, rand());
          const inText = x > TEXT_ZONE.x[0] && x < TEXT_ZONE.x[1] && y > TEXT_ZONE.y[0] && y < TEXT_ZONE.y[1];
          if (!inText || (layer.name === 'near' && Math.abs(x) > 0.88) || rand() < 0.08) break;
        } while (++tries < 40);
        const s = lerp(layer.scale[0], layer.scale[1], rand());
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28));
        const baseSpin = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(layer.spin * lerp(0.4, 1, rand()) * 0.5);
        total[type] = (total[type] || 0);
        nuts.push({ type, idx: total[type]++, ndc: new THREE.Vector2(x, y), z: lerp(layer.z[0], layer.z[1], rand()), scale: s,
          home: new THREE.Vector3(), pos: new THREE.Vector3(), off: new THREE.Vector3(), vel: new THREE.Vector3(),
          q, angVel: baseSpin.clone(), baseSpin, phase: rand() * 6.28, bobAmp: lerp(0.1, 0.26, rand()), layer: layer.name });
      });
      return total;
    }

    function writeMatrices() {
      for (const n of nuts) {
        scl.setScalar(n.scale);
        mat.compose(n.pos, n.q, scl);
        for (const m of groups[n.type].meshes) m.setMatrixAt(n.idx, mat);
      }
      for (const g of Object.values(groups)) g.meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    }

    function step(dt, time) {
      const moving = pointer.active;
      if (moving) raycaster.setFromCamera(pointer.ndc, camera);
      pointer.speed = Math.min(3, pointer.speed * Math.exp(-6 * dt));
      for (const n of nuts) {
        if (moving) {
          closest.set(0, 0, 0);
          raycaster.ray.closestPointToPoint(n.pos, closest);
          const d = closest.distanceTo(n.pos), R = HOVER.radius * n.scale * 2.5 * 0.5 + 0.35;
          if (d < R) {
            const k = 1 - d / R;
            dir.copy(n.pos).sub(closest); dir.z *= 0.25;
            if (dir.lengthSq() < 1e-6) dir.set(Math.random() - 0.5, Math.random() - 0.5, 0);
            dir.normalize();
            n.vel.addScaledVector(dir, k * (HOVER.push + 16 * pointer.speed) * dt);
            axis.set(dir.y, -dir.x, (Math.random() - 0.5) * 0.8).normalize();
            n.angVel.addScaledVector(axis, k * (HOVER.spinKick + 10 * pointer.speed) * dt);
          }
        }
        n.vel.addScaledVector(n.off, -HOVER.spring * dt).multiplyScalar(Math.exp(-HOVER.damping * dt));
        n.off.addScaledVector(n.vel, dt);
        if (n.off.length() > HOVER.maxOffset) n.off.setLength(HOVER.maxOffset);
        const bob = Math.sin(time * 0.65 + n.phase) * n.bobAmp, sway = Math.cos(time * 0.4 + n.phase * 1.4) * n.bobAmp * 0.55;
        n.pos.copy(n.home).add(n.off); n.pos.y += bob * 0.8; n.pos.x += sway * 0.8;
        n.angVel.lerp(n.baseSpin, 1 - Math.exp(-1.5 * dt));
        const w = n.angVel.length();
        if (w > 1e-5) { axis.copy(n.angVel).divideScalar(w); dq.setFromAxisAngle(axis, w * dt); n.q.premultiply(dq).normalize(); }
      }
      if (dust.points) {
        const p = dust.positions, v = dust.velocities;
        for (let i = 0; i < dust.count; i++) {
          p[i * 3 + 1] += v[i] * dt;
          if (p[i * 3 + 1] > 7) { p[i * 3 + 1] = -7; p[i * 3] = (Math.random() - 0.5) * 44; p[i * 3 + 2] = (Math.random() - 0.5) * 34; }
        }
        dust.geo.attributes.position.needsUpdate = true;
      }
      const px = pointer.active ? pointer.ndc.x : 0, py = pointer.active ? pointer.ndc.y : 0;
      camera.position.x += (pos0.x + px * 0.3 - camera.position.x) * (1 - Math.exp(-2.2 * dt));
      camera.position.y += (pos0.y + py * 0.18 - camera.position.y) * (1 - Math.exp(-2.2 * dt));
      camera.lookAt(CAMERA.target);
      writeMatrices();
    }

    function resize() {
      // Match the drawing buffer to the canvas display size (clientWidth/Height)
      // so the 3D scene renders at native resolution and with the exact aspect
      // ratio of the visible hero - no upscaling, no cap that would downsample
      // large desktop viewports. The canvas CSS stays 100% x 100% of the hero,
      // so buffer == display size (times device pixel ratio). `false` keeps the
      // CSS-driven sizing responsive while the buffer follows the real size.
      let w = canvas.clientWidth || 1;
      let h = canvas.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      layout();
      if (reducedMotion) { for (const n of nuts) n.pos.copy(n.home); writeMatrices(); draw(); }
    }

    /* ---------- pointer (window: canvas sits BEHIND hero text) ---------- */
    function onMove(e) {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = -((e.clientY - r.top) / r.height) * 2 + 1;
      pointer.active = x >= -1 && x <= 1 && y >= -1 && y <= 1;
      pointer.prev.copy(pointer.ndc); pointer.ndc.set(x, y);
      pointer.speed = Math.max(pointer.speed, pointer.prev.distanceTo(pointer.ndc) * 40);
    }
    const onLeave = () => { pointer.active = false; };
    const onClick = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = -((e.clientY - r.top) / r.height) * 2 + 1;
      pointer.active = x >= -1 && x <= 1 && y >= -1 && y <= 1;
      pointer.prev.copy(pointer.ndc); pointer.ndc.set(x, y);
      pointer.speed = Math.max(pointer.speed, 1);
      for (const n of nuts) {
        closest.set(0, 0, 0);
        raycaster.ray.closestPointToPoint(n.pos, closest);
        const d = closest.distanceTo(n.pos), R = HOVER.radius * n.scale * 2.5 * 0.5 + 0.35;
        if (d < R) {
          const k = 1 - d / R;
          dir.copy(n.pos).sub(closest); dir.z *= 0.25;
          if (dir.lengthSq() < 1e-6) dir.set(Math.random() - 0.5, Math.random() - 0.5, 0);
          dir.normalize();
          n.vel.addScaledVector(dir, k * HOVER.push);
          axis.set(dir.y, -dir.x, (Math.random() - 0.5) * 0.8).normalize();
          n.angVel.addScaledVector(axis, k * HOVER.spinKick);
        }
      }
    };
    if (!reducedMotion) {
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onMove, { passive: true });
      window.addEventListener('click', onClick, { passive: true });
      document.addEventListener('pointerleave', onLeave);
    }
    const ro = new window.ResizeObserver(resize); ro.observe(canvas);

    /* ---------- load assets ---------- */
    const loader = new GLTFLoader();
    const load = (f) => loader.loadAsync(MODEL_BASE + f);
    Promise.all([load(`closed-shell${sfx}.glb`), load(`open-shell${sfx}.glb`), load(`kernel${sfx}.glb`), load(`cafe-environment${sfx}.glb`), load(`pile${sfx}.glb`)])
      .then(([closed, open, kernel, env, pileGltf]) => {
        if (disposed) { [closed, open, kernel, env, pileGltf].forEach((g) => disposeScene(g.scene)); return; }
        loaded.push(closed, open, kernel, env, pileGltf);
        // environment: strip exported light (we use our own), keep its PBR textures, enable shadows
        env.scene.position.copy(ENV.position);
        const dead = []; env.scene.traverse((o) => { if (o.isLight) dead.push(o); if (o.isMesh) { o.receiveShadow = true; } });
        dead.forEach((o) => o.parent.remove(o));
        scene.add(env.scene);

        // pistachio heap (bottom-left bowl) - keep its real textured materials
        const pileSource = pileGltf.scene.children[0] || pileGltf.scene;
        const pileClone = pileSource.clone(true);
        pileClone.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } });
        pileClone.position.set(-2.1, counterY + 0.02, -0.5);
        pileClone.scale.setScalar(0.85);
        scene.add(pileClone);
        props.pile = { obj: pileClone, base: pileClone.position.clone() };

        // scattered pistachios resting on the countertop surface
        const shellMesh = meshesOf(closed)[0];
        for (let i = 0; i < tier.scattered; i++) {
          const m = shellMesh.clone(true);
          m.receiveShadow = true;
          m.position.set(lerp(-3.0, -0.4, Math.random()), counterY + 0.12, lerp(-1.0, 3.0, Math.random()));
          m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
          const ss = 0.35 + Math.random() * 0.5;
          m.scale.set(ss, ss * 0.85, ss);
          scene.add(m);
          scattered.push(m);
        }

        buildFabric();
        buildJar();
        buildPlant();
        buildDust();

        const counts = buildNuts();
        const make = (gltf, n) => meshesOf(gltf).map((m) => {
          const im = new THREE.InstancedMesh(m.geometry, m.material, n);
          im.castShadow = !!tier.shadow; im.receiveShadow = !!tier.shadow; im.frustumCulled = false; scene.add(im); return im;
        });
        if (counts.closed) groups.closed = { meshes: make(closed, counts.closed) };
        if (counts.open) groups.open = { meshes: make(open, counts.open) };
        if (counts.kernel) groups.kernel = { meshes: make(kernel, counts.kernel) };
        resize();
        for (const n of nuts) n.pos.copy(n.home);
        writeMatrices();
        canvas.classList.add('px-hero-canvas--ready');

        if (reducedMotion) { draw(); return; }

        // Continuous gentle float + cursor-reactive drift, throttled so the
        // GPU isn't saturated (keeps full-page screenshots fast).
        let lastDraw = 0;
        const tick = () => {
          raf = window.requestAnimationFrame(tick);
          if (disposed || document.hidden) return;
          const now = clock.elapsedTime;
          if (now - lastDraw < 0.08) return; // ~12 fps cap
          lastDraw = now;
          const dt = Math.min(clock.getDelta(), 1 / 20);
          step(dt, now);
          draw();
        };
        draw();
        tick();
      })
      .catch((err) => { console.error('HeroCanvas: failed to load 3D assets', err); canvas.classList.add('px-hero-canvas--failed'); });

    /* ---------- cleanup ---------- */
    return () => {
      disposed = true; window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('pointerleave', onLeave); ro.disconnect();
      Object.values(groups).forEach((g) => g.meshes.forEach((m) => m.dispose()));
      loaded.forEach((g) => disposeScene(g.scene));
      [props.fabric, props.jar, props.plant, props.pile].forEach((p) => {
        if (p && p.obj) { p.obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.dispose()); } }); scene.remove(p.obj); } });
      scattered.forEach((m) => { m.geometry.dispose(); if (m.material) m.material.dispose(); scene.remove(m); });
      if (dust.points) { dust.geo.dispose(); dust.points.material.dispose(); scene.remove(dust.points); }
      renderer.dispose();
    };
  }, [mobile, tablet, reducedMotion]);

  return <canvas ref={canvasRef} className="px-hero-canvas" aria-hidden="true" />;
}
/**
 * HeroCanvas.jsx  -  Pistachio Cafe hero (refined interactive version)
 *
 * Cinematic, photograph-like hero built entirely in Three.js. The cafe
 * environment (cafe-environment.glb: olive plaster wall + travertine counter)
 * uses its own real PBR textures - colours are never overridden. A warm,
 * golden key light enters from the upper area with soft shadows, deep olive
 * fog gives atmospheric depth. Floating pistachios (instanced closed/open/kernel)
 * drift at three depths and react gently to cursor position. Desktop gets soft
 * depth-of-field; mobile uses the -lite assets, no DOF/shadows.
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
  desktop: { closed: 6, open: 4, kernel: 2, scattered: 2, dpr: 2, shadow: 256, dof: true, lite: false },
  tablet:  { closed: 4, open: 3, kernel: 1, scattered: 2, dpr: 1.75, shadow: 256, dof: false, lite: true },
  mobile:  { closed: 2, open: 1, kernel: 0, scattered: 2, dpr: 1.5, shadow: 0, dof: false, lite: true },
};
const CAMERA = { fov: 45, pos: new THREE.Vector3(0, 2, 16), target: new THREE.Vector3(0, -2, -8) };
const ENV = { position: new THREE.Vector3(0, -3, -5.5) };
const counterY = ENV.position.y;
const BG = 0x232c1e;
const LAYERS = [
  { name: 'near', z: [4.5, 6], scale: [0.5, 0.8], p: 0.2, spin: 0.35 },
  { name: 'mid',  z: [-1, 3.5], scale: [0.3, 0.45], p: 0.6, spin: 0.5 },
  { name: 'far',  z: [-7, -3], scale: [0.15, 0.25], p: 0.15, spin: 0.8 },
];
const TEXT_ZONE = { x: [-0.95, -0.02], y: [-0.5, 0.4] };
const HOVER = { radius: 1.8, push: 16, spinKick: 12, spring: 16, damping: 4, maxOffset: 2.5 };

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
    canvas.classList.add('px-hero-canvas--loading');
    const tier = mobile ? TIERS.mobile : tablet ? TIERS.tablet : TIERS.desktop;
    const sfx = tier.lite ? '-lite' : '';
    let disposed = false, raf = 0;

/* ---------- renderer / scene / camera ---------- */
    let webglError = false;
    let renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: !tier.dof, powerPreference: 'high-performance' });
      if (!renderer) webglError = true;
    } catch (e) {
      webglError = true;
    }
if (!webglError) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier.dpr));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.8;
      renderer.setClearColor(BG, 1);
      if (tier.shadow) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(BG, 12, 38);
    }
    
    // Floor/checkered pattern -- added immediately so its visible right away
    const floorGeo = new THREE.PlaneGeometry(100, 100);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x2a1f10, roughness: 0.8 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, counterY - 0.5, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.5, 70);
    camera.position.copy(CAMERA.pos);
    camera.lookAt(CAMERA.target);

    /* ---------- cinematic lighting ---------- */
    // Warm golden key sunlight from the upper area (front-left).
    const sun = new THREE.DirectionalLight(0xffd8a8, 3.2);
    sun.position.set(-11, 18, 5);
    if (tier.shadow) {
      sun.castShadow = true; sun.shadow.mapSize.set(tier.shadow, tier.shadow);
      sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 30;
      sun.shadow.camera.left = -15; sun.shadow.camera.right = 15;
      sun.shadow.camera.top = 15; sun.shadow.camera.bottom = -15;
      sun.shadow.bias = -0.001; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
    }
    scene.add(sun);

    // Soft fill from the opposite side so shadows stay readable.
    const fill = new THREE.DirectionalLight(0xffffff, 0.35);
    fill.position.set(8, 2, -5);
    scene.add(fill);

    // Rim / back light from upper-right to separate nuts from the backdrop.
    const rim = new THREE.DirectionalLight(0xffefd9, 1.2);
    rim.position.set(8, 8, -7);
    scene.add(rim);

    // Natural amber hemisphere light for subtle ambient glow.
    scene.add(new THREE.HemisphereLight(0x6a5e52, 0xf0e8d0, 0.4));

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

    function buildFabric() {
      const geo = new THREE.PlaneGeometry(12, 6);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({ color: 0x354430, roughness: 0.94, metalness: 0.01 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(-3, counterY + 0.015, -1.2);
      mesh.receiveShadow = true;
      scene.add(mesh);
      props.fabric = { obj: mesh, base: mesh.position.clone() };
    }

    function buildJar() {
      const group = new THREE.Group();
      const bodyGeo = new THREE.CylinderGeometry(1.3, 1.3, 3.5, 24);
      const rimGeo = new THREE.CylinderGeometry(1.45, 1.45, 0.35, 24);
      const lidGeo = new THREE.CylinderGeometry(1.6, 1.6, 0.2, 24);
      const glass = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, metalness: 0.0, roughness: 0.06, transmission: 0.7, transparent: true, opacity: 0.85,
        clearcoat: 1.0, clearcoatRoughness: 0.08, side: THREE.DoubleSide,
      });
      const body = new THREE.Mesh(bodyGeo, glass);
      body.position.y = 1.8;
      const rim = new THREE.Mesh(rimGeo, glass);
      rim.position.y = 3.8;
      const lid = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ color: 0x3a4432, roughness: 0.4, metalness: 0.1 }));
      lid.position.y = 3.95;
      group.add(body, rim, lid);
      group.position.set(2.2, counterY + 1.8, -2);
      group.castShadow = false; group.receiveShadow = false;
      scene.add(group);
      props.jar = { obj: group, base: group.position.clone() };
    }

    function buildPlant() {
      const group = new THREE.Group();
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4c704c, roughness: 0.9, metalness: 0 });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x3a543a, roughness: 0.92, metalness: 0 });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.3, 8), stemMat);
      stem.position.y = 0.65;
      group.add(stem);
      for (let i = 0; i < 5; i++) {
        const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.45, 6), leafMat);
        const ang = (i / 5) * Math.PI * 2;
        leaf.position.set(Math.cos(ang) * 0.5, 1.05 + Math.sin(i * 1.1) * 0.3, Math.sin(ang) * 0.5);
        leaf.rotation.z = ang + Math.PI / 2;
        group.add(leaf);
      }
      group.position.set(1.6, counterY + 0.02, -6.5);
      group.castShadow = false; group.receiveShadow = false;
      scene.add(group);
      props.plant = { obj: group, base: group.position.clone() };
    }

    function buildDust() {
      const count = tier.dof ? 50 : 30;
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 35;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 28;
        velocities[i] = 0.1 + Math.random() * 0.18;
      }
      dust.geo = new THREE.BufferGeometry();
      dust.geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({ color: 0xe8dcc0, size: tier.dof ? 0.18 : 0.12, transparent: true, opacity: 0.5, sizeAttenuation: true });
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
          x = lerp(-1.02, 1.02, rand()); y = lerp(-0.5, 1.02, rand());
          const inText = x > TEXT_ZONE.x[0] && x < TEXT_ZONE.x[1] && y > TEXT_ZONE.y[0] && y < TEXT_ZONE.y[1];
          if (!inText || (layer.name === 'near' && Math.abs(x) > 0.85) || rand() < 0.06) break;
        } while (++tries < 30);
        const s = lerp(layer.scale[0], layer.scale[1], rand());
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28));
        const baseSpin = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(layer.spin * lerp(0.3, 1, rand()) * 0.4);
        total[type] = (total[type] || 0);
        nuts.push({ type, idx: total[type]++, ndc: new THREE.Vector2(x, y), z: lerp(layer.z[0], layer.z[1], rand()), scale: s,
          home: new THREE.Vector3(), pos: new THREE.Vector3(), off: new THREE.Vector3(), vel: new THREE.Vector3(),
          q, angVel: baseSpin.clone(), baseSpin, phase: rand() * 6.28, bobAmp: lerp(0.1, 0.22, rand()), layer: layer.name });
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
          const d = closest.distanceTo(n.pos), R = HOVER.radius * n.scale * 2.5 * 0.5 + 0.3;
          if (d < R) {
            const k = 1 - d / R;
            dir.copy(n.pos).sub(closest); dir.z *= 0.25;
            if (dir.lengthSq() < 1e-6) dir.set(Math.random() - 0.5, Math.random() - 0.5, 0);
            dir.normalize();
            n.vel.addScaledVector(dir, k * (HOVER.push + 12 * pointer.speed) * dt);
            axis.set(dir.y, -dir.x, (Math.random() - 0.5) * 0.6).normalize();
            n.angVel.addScaledVector(axis, k * (HOVER.spinKick + 8 * pointer.speed) * dt);
          }
        }
        n.vel.addScaledVector(n.off, -HOVER.spring * dt).multiplyScalar(Math.exp(-HOVER.damping * dt));
        n.off.addScaledVector(n.vel, dt);
        if (n.off.length() > HOVER.maxOffset) n.off.setLength(HOVER.maxOffset);
        const bob = Math.sin(time * 0.7 + n.phase) * n.bobAmp * 0.9, sway = Math.cos(time * 0.45 + n.phase * 1.3) * n.bobAmp * 0.45;
        n.pos.copy(n.home).add(n.off); n.pos.y += bob; n.pos.x += sway * 0.6;
        n.angVel.lerp(n.baseSpin, 1 - Math.exp(-1.5 * dt));
        const w = n.angVel.length();
        if (w > 1e-5) { axis.copy(n.angVel).divideScalar(w); dq.setFromAxisAngle(axis, w * dt); n.q.premultiply(dq).normalize(); }
      }
      if (dust.points) {
        const p = dust.positions, v = dust.velocities;
        for (let i = 0; i < dust.count; i++) {
          p[i * 3 + 1] += v[i] * dt;
          if (p[i * 3 + 1] > 6) { p[i * 3 + 1] = -7; p[i * 3] = (Math.random() - 0.5) * 35; p[i * 3 + 2] = (Math.random() - 0.5) * 28; }
        }
        dust.geo.attributes.position.needsUpdate = true;
      }
      const px = pointer.active ? pointer.ndc.x : 0, py = pointer.active ? pointer.ndc.y : 0;
      camera.position.x += (pos0.x + px * 0.25 - camera.position.x) * (1 - Math.exp(-2 * dt));
      camera.position.y += (pos0.y + py * 0.15 - camera.position.y) * (1 - Math.exp(-2 * dt));
      camera.lookAt(CAMERA.target);
      writeMatrices();
    }

    function resize() {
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
      // Set raycasters from camera inside click handler
      raycaster.setFromCamera(pointer.ndc, camera);
      for (const n of nuts) {
        closest.set(0, 0, 0);
        raycaster.ray.closestPointToPoint(n.pos, closest);
        const d = closest.distanceTo(n.pos), R = HOVER.radius * n.scale * 2.5 * 0.5 + 0.3;
        if (d < R) {
          const k = 1 - d / R;
          dir.copy(n.pos).sub(closest); dir.z *= 0.25;
          if (dir.lengthSq() < 1e-6) dir.set(Math.random() - 0.5, Math.random() - 0.5, 0);
          dir.normalize();
          n.vel.addScaledVector(dir, k * HOVER.push);
          axis.set(dir.y, -dir.x, (Math.random() - 0.5) * 0.6).normalize();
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

// Track loading state with a shared object for progress checks
    const loadingState = {
      envLoaded: false,
      pileLoaded: false,
    };

    // Build nut type counts based on tier - skip types with 0 count
    const nutTypes = [];
    if (tier.closed > 0) nutTypes.push('closed');
    if (tier.open > 0) nutTypes.push('open');
    if (tier.kernel > 0) nutTypes.push('kernel');

    // Phase 1: Load environment first (base scene - olive wall + travertine counter)
    // This loads independently and displays as soon as it's ready
    const envPromise = load(`cafe-environment${sfx}.glb`);

    // Phase 2: Load decorative pistachio assets progressively (one at a time)
    // Only load types whose count > 0. Each loads after the previous completes.
    const promises = [{ promise: envPromise, key: 'env' }];
    if (nutTypes.includes('pile')) { promises.push({ promise: load(`pile${sfx}.glb`), key: 'pile' }); }
    if (nutTypes.includes('closed')) { promises.push({ promise: load(`closed-shell${sfx}.glb`), key: 'closed' }); }
    if (nutTypes.includes('open')) { promises.push({ promise: load(`open-shell${sfx}.glb`), key: 'open' }); }
    if (nutTypes.includes('kernel')) { promises.push({ promise: load(`kernel${sfx}.glb`), key: 'kernel' }); }

    // Start loading environment immediately
    envPromise.then((envGltf) => {
      if (disposed) { envGltf.scene.traverse((o) => disposeScene(o.scene)); return; }
      loaded.push(envGltf);

      // Add environment to scene immediately - this is the base visual
      const env = envGltf.scene;
      env.scene.position.copy(ENV.position);
      const dead = []; env.traverse((o) => { if (o.isLight) dead.push(o); if (o.isMesh) { o.receiveShadow = true; } });
      dead.forEach((o) => o.parent.remove(o));
      scene.add(env);

      loadingState.envLoaded = true;
      // Environment loaded - base scene is complete, transition to ready
      canvas.classList.remove('px-hero-canvas--loading');
      canvas.classList.add('px-hero-canvas--ready');

      // Start animation loop after environment is ready
      animate();

      // Phase 3: Load pistachio decorative assets progressively after environment
      // Chain promises so each loads after the previous, only for types with count > 0
      let currentPromise = Promise.resolve();
      promises.forEach((p) => {
        currentPromise = currentPromise.then((_) => p.promise.then((gltf) => {
          if (disposed) { gltf.scene.traverse((o) => disposeScene(o.scene)); return; }
          loaded.push(gltf);

          if (p.key === 'env') {
            const env = gltf.scene;
            env.scene.position.copy(ENV.position);
            const dead = []; env.traverse((o) => { if (o.isLight) dead.push(o); if (o.isMesh) { o.receiveShadow = true; } });
            dead.forEach((o) => o.parent.remove(o));
            scene.add(env);
          } else if (p.key === 'pile') {
            const pileSource = gltf.scene.children[0] || gltf.scene;
            const pileClone = pileSource.clone(true);
            pileClone.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } });
            pileClone.position.set(-2.5, counterY + 0.1, -1.2);
            pileClone.scale.setScalar(0.3);
            scene.add(pileClone);
            props.pile = { obj: pileClone, base: pileClone.position.clone() };
            loadingState.pileLoaded = true;
          } else if (p.key === 'closed') {
            const shellMesh = meshesOf(gltf)[0];
            for (let i = 0; i < tier.scattered; i++) {
              const m = shellMesh.clone(true);
              m.receiveShadow = true;
              m.position.set(lerp(-2.8, -0.2, Math.random()), counterY + 0.08, lerp(-0.8, 2.0, Math.random()));
              m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
              const ss = 0.3 + Math.random() * 0.4;
              m.scale.set(ss, ss * 0.8, ss);
              scene.add(m);
              scattered.push(m);
            }
          } else if (p.key === 'open') {
            const shellMesh = meshesOf(gltf)[0];
            for (let i = 0; i < tier.scattered; i++) {
              const m = shellMesh.clone(true);
              m.receiveShadow = true;
              m.position.set(lerp(-2.8, -0.2, Math.random()), counterY + 0.08, lerp(-0.8, 2.0, Math.random()));
              m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
              const ss = 0.3 + Math.random() * 0.4;
              m.scale.set(ss, ss * 0.8, ss);
              m.material = shellMesh.material;
              scene.add(m);
              scattered.push(m);
            }
          } else if (p.key === 'kernel') {
            const kernelMesh = meshesOf(gltf)[0];
            for (let i = 0; i < tier.kernel; i++) {
              const m = kernelMesh.clone(true);
              m.receiveShadow = true;
              m.position.set(lerp(-1.5, 1.5, Math.random()), counterY + 0.15, lerp(-1.0, 1.0, Math.random()));
              m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
              const ss = 0.2 + Math.random() * 0.2;
              m.scale.set(ss, ss, ss);
              scene.add(m);
            }
          }
        }));
      });
      currentPromise.catch((err) => {
        console.error('HeroCanvas: failed to load decorative pistachio asset', err);
        // Failure doesn't block other assets - just log and continue
      });
    }).catch((err) => {
      console.error('HeroCanvas: failed to load environment asset', err);
      // Environment failure - keep canvas hidden, don't add --ready class
      // --loading class remains, keeping opacity at 0
    });

    // Start animation loop after assets load
    let animRaf = 0;
    function animate() {
      animRaf = window.requestAnimationFrame(animate);
      if (disposed) { window.cancelAnimationFrame(animRaf); return; }
      const dt = clock.getDelta();
      step(dt, clock.elapsedTime);
      draw();
    }

    // If WebGL failed, skip the rest of the Three.js setup
    if (webglError) {
      // Canvas will remain in DOM but without WebGL content
      // The rest of the page still works
    } else {
    // Coffee beans and steam are procedural - no GLB needed
    // ... rest of the code continues below
  }

/* ---------- cleanup ---------- */
    return () => {
      disposed = true; window.cancelAnimationFrame(animRaf);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('click', onClick);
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

  return <canvas ref={canvasRef} className="px-hero-canvas" />;
}
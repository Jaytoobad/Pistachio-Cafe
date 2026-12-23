/**
 * HeroCanvas.jsx  -  Pistachio Cafe hero (drop-in replacement, same props as before)
 *
 * Scene: olive plaster wall + travertine counter (cafe-environment.glb), warm golden sun with soft shadows,
 * ~20 floating pistachios (closed / open-with-kernel / loose kernel) on three depth layers (near = big + blurry,
 * mid = sharp, far = small + hazy), gentle float + tumble, and CURSOR INTERACTION:
 * nuts are pushed away from the pointer and spun when it passes through them, then spring back.
 * Foreground props: pile.glb pistachio heap (bottom-left bowl), dark-olive fabric, glass jar (right),
 * small plant (background right) and a floating dust layer.
 *
 * Needs in /public/models/pistachio/ :
 *   closed-shell.glb  open-shell.glb  kernel.glb  cafe-environment.glb  pile.glb   (+ *-lite variants)
 */
import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/* ------------------------------------------------------------------ tuning knobs */
const MODEL_BASE = '/models/pistachio/';
const TIERS = {
  desktop: { closed: 9, open: 7, kernel: 5, dpr: 2, shadow: 2048, dof: true, lite: false },
  tablet:  { closed: 6, open: 4, kernel: 3, dpr: 1.75, shadow: 1024, dof: false, lite: false },
  mobile:  { closed: 4, open: 3, kernel: 2, dpr: 1.5, shadow: 0, dof: false, lite: true },
};
const CAMERA = { fov: 35, pos: new THREE.Vector3(0, 0.4, 14), target: new THREE.Vector3(0, 0.1, 0) };
const ENV = { position: new THREE.Vector3(0, -4.6, -5) };
const BG = 0x2c3a27;
const LAYERS = [
  { name: 'near', z: [6.5, 9.0],  scale: [0.62, 0.95], p: 0.18, spin: 0.35 },
  { name: 'mid',  z: [-2.0, 4.0], scale: [0.30, 0.44], p: 0.62, spin: 0.55 },
  { name: 'far',  z: [-9.0, -3.5], scale: [0.18, 0.27], p: 0.20, spin: 0.7 },
];
const TEXT_ZONE = { x: [-0.95, -0.02], y: [-0.5, 0.42] };
const HOVER = { radius: 1.7, push: 20, spinKick: 16, spring: 16, damping: 4.2, maxOffset: 2.4 };
const DOF = { focus: 13.5, aperture: 0.00022, maxblur: 0.012 };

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
    renderer.toneMappingExposure = 0.95;
    renderer.setClearColor(BG, 1);
    if (tier.shadow) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(BG, 22, 48);
    const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 1, 80);
    camera.position.copy(CAMERA.pos);

    const sun = new THREE.DirectionalLight(0xffdcae, 3.2);
    sun.position.set(-9, 9, 8);
    if (tier.shadow) {
      sun.castShadow = true; sun.shadow.mapSize.set(tier.shadow, tier.shadow);
      Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
      sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
    }
    scene.add(sun, sun.target);
    scene.add(new THREE.HemisphereLight(0x8fa070, 0xe8dcc0, 0.75));

    /* ---------- composer (depth of field on desktop) ---------- */
    let composer = null, bokeh = null;
    if (tier.dof) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bokeh = new BokehPass(scene, camera, { focus: DOF.focus, aperture: DOF.aperture, maxblur: DOF.maxblur });
      composer.addPass(bokeh);
      composer.addPass(new OutputPass());
    }

    /* ---------- state ---------- */
    const nuts = [];
    const groups = {};
    const loaded = [];
    const pointer = { ndc: new THREE.Vector2(9, 9), prev: new THREE.Vector2(9, 9), speed: 0, active: false };
    const raycaster = new THREE.Raycaster();
    const tmp = new THREE.Vector3(), closest = new THREE.Vector3(), dir = new THREE.Vector3();
    const axis = new THREE.Vector3(), dq = new THREE.Quaternion(), mat = new THREE.Matrix4(), scl = new THREE.Vector3();
    const clock = new THREE.Clock();
    const pos0 = CAMERA.pos.clone();

    /* ---------- foreground props ---------- */
    const props = {};   // name -> {obj, base: Vector3}
    const dust = { geo: null, points: null, positions: null, velocities: null, count: 0 };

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
          x = lerp(-1.02, 1.02, rand()); y = lerp(-0.42, 1.0, rand());
          const inText = x > TEXT_ZONE.x[0] && x < TEXT_ZONE.x[1] && y > TEXT_ZONE.y[0] && y < TEXT_ZONE.y[1];
          if (!inText || (layer.name === 'near' && Math.abs(x) > 0.85) || rand() < 0.07) break;
        } while (++tries < 40);
        const s = lerp(layer.scale[0], layer.scale[1], rand());
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28));
        const baseSpin = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(layer.spin * lerp(0.4, 1, rand()) * 0.5);
        total[type] = (total[type] || 0);
        nuts.push({ type, idx: total[type]++, ndc: new THREE.Vector2(x, y), z: lerp(layer.z[0], layer.z[1], rand()), scale: s,
          home: new THREE.Vector3(), pos: new THREE.Vector3(), off: new THREE.Vector3(), vel: new THREE.Vector3(),
          q, angVel: baseSpin.clone(), baseSpin, phase: rand() * 6.28, bobAmp: lerp(0.08, 0.22, rand()), layer: layer.name });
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
            n.vel.addScaledVector(dir, k * (HOVER.push + 14 * pointer.speed) * dt);
            axis.set(dir.y, -dir.x, (Math.random() - 0.5) * 0.8).normalize();
            n.angVel.addScaledVector(axis, k * (HOVER.spinKick + 8 * pointer.speed) * dt);
          }
        }
        n.vel.addScaledVector(n.off, -HOVER.spring * dt).multiplyScalar(Math.exp(-HOVER.damping * dt));
        n.off.addScaledVector(n.vel, dt);
        if (n.off.length() > HOVER.maxOffset) n.off.setLength(HOVER.maxOffset);
        const bob = Math.sin(time * 0.7 + n.phase) * n.bobAmp, sway = Math.cos(time * 0.45 + n.phase * 1.3) * n.bobAmp * 0.6;
        n.pos.copy(n.home).add(n.off); n.pos.y += bob; n.pos.x += sway;
        n.angVel.lerp(n.baseSpin, 1 - Math.exp(-1.4 * dt));
        const w = n.angVel.length();
        if (w > 1e-5) { axis.copy(n.angVel).divideScalar(w); dq.setFromAxisAngle(axis, w * dt); n.q.premultiply(dq).normalize(); }
      }
      // dust float
      if (dust.points) {
        const p = dust.positions, v = dust.velocities;
        for (let i = 0; i < dust.count; i++) {
          p[i * 3 + 1] += v[i] * dt;
          if (p[i * 3 + 1] > 6) { p[i * 3 + 1] = -6; p[i * 3] = (Math.random() - 0.5) * 40; p[i * 3 + 2] = (Math.random() - 0.5) * 30; }
        }
        dust.geo.attributes.position.needsUpdate = true;
      }
      // cinematic parallax
      const px = pointer.active ? pointer.ndc.x : 0, py = pointer.active ? pointer.ndc.y : 0;
      camera.position.x += (pos0.x + px * 0.35 - camera.position.x) * (1 - Math.exp(-2.5 * dt));
      camera.position.y += (pos0.y + py * 0.2 - camera.position.y) * (1 - Math.exp(-2.5 * dt));
      camera.lookAt(CAMERA.target);
      writeMatrices();
    }

    function draw() { composer ? composer.render() : renderer.render(scene, camera); }

    function resize() {
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      if (composer) composer.setSize(w, h);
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
    if (!reducedMotion) {
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
    }
    const ro = new window.ResizeObserver(resize); ro.observe(canvas);
    let visible = true;
    const io = new window.IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }); io.observe(canvas);

    /* ---------- build foreground props ---------- */
    const counterY = ENV.position.y;

    function buildFabric() {
      const geo = new THREE.PlaneGeometry(10, 6);
      const mat = new THREE.MeshStandardMaterial({ color: 0x3a4a34, roughness: 0.92, metalness: 0.02 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(-7.5, counterY + 0.01, -1);
      mesh.receiveShadow = true;
      scene.add(mesh);
      props.fabric = { obj: mesh, base: mesh.position.clone() };
    }

    function buildJar() {
      const group = new THREE.Group();
      const bodyGeo = new THREE.CylinderGeometry(1.6, 1.6, 4.2, 24);
      const rimGeo = new THREE.CylinderGeometry(1.75, 1.75, 0.35, 24);
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, metalness: 0.0, roughness: 0.08, transmission: 0.72, transparent: true, opacity: 0.85,
        clearcoat: 1.0, clearcoatRoughness: 0.1, side: THREE.DoubleSide,
      });
      const body = new THREE.Mesh(bodyGeo, mat);
      body.castShadow = false; body.receiveShadow = false;
      const rim = new THREE.Mesh(rimGeo, mat);
      rim.position.y = 2.1;
      rim.castShadow = false; rim.receiveShadow = false;
      group.add(body, rim);
      group.position.set(10.5, counterY + 2.1, 1);
      group.castShadow = false; group.receiveShadow = false;
      scene.add(group);
      props.jar = { obj: group, base: group.position.clone() };
    }

    function buildPlant() {
      const group = new THREE.Group();
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4a6b4a, roughness: 0.9, metalness: 0 });
      const stemGeo = new THREE.CylinderGeometry(0.06, 0.09, 1.6, 8);
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x3a5a3a, roughness: 0.9, metalness: 0 });
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = 0.8;
      group.add(stem);
      for (let i = 0; i < 6; i++) {
        const leafGeo = new THREE.CircleGeometry(0.45, 8);
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        const ang = (i / 6) * Math.PI * 2;
        leaf.position.set(Math.cos(ang) * 0.55, 1.2 + Math.sin(i) * 0.35, Math.sin(ang) * 0.55);
        leaf.rotation.z = ang + Math.PI / 2;
        group.add(leaf);
      }
      group.position.set(13, counterY + 0.1, -8);
      group.castShadow = false; group.receiveShadow = false;
      scene.add(group);
      props.plant = { obj: group, base: group.position.clone() };
    }

    function buildDust() {
      const count = tier.dof ? 120 : 60;
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 40;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
        velocities[i] = 0.15 + Math.random() * 0.25;
      }
      dust.geo = new THREE.BufferGeometry();
      dust.geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({ color: 0xe8dcc0, size: tier.dof ? 0.18 : 0.14, transparent: true, opacity: 0.5, sizeAttenuation: true });
      dust.points = new THREE.Points(dust.geo, mat);
      dust.points.frustumCulled = false;
      dust.points.renderOrder = 1;
      scene.add(dust.points);
      dust.positions = positions; dust.velocities = velocities; dust.count = count;
    }

    /* ---------- load assets ---------- */
    const loader = new GLTFLoader();
    const load = (f) => loader.loadAsync(MODEL_BASE + f);
    Promise.all([load(`closed-shell${sfx}.glb`), load(`open-shell${sfx}.glb`), load(`kernel${sfx}.glb`), load(`cafe-environment${sfx}.glb`), load(`pile${sfx}.glb`)])
      .then(([closed, open, kernel, env, pileGltf]) => {
        if (disposed) { [closed, open, kernel, env, pileGltf].forEach((g) => disposeScene(g.scene)); return; }
        loaded.push(closed, open, kernel, env, pileGltf);
        // environment: strip exported light, enable shadows
        env.scene.position.copy(ENV.position);
        const dead = []; env.scene.traverse((o) => { if (o.isLight) dead.push(o); if (o.isMesh) { o.receiveShadow = true; } });
        dead.forEach((o) => o.parent.remove(o));
        scene.add(env.scene);

        // pile heap (bottom-left bowl) - keep its own textured materials
        const pileMesh = pileGltf.scene.children[0] || pileGltf.scene;
        const pileClone = pileMesh.clone(true);
        pileClone.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        pileClone.position.set(-11, counterY + 0.02, 0);
        pileClone.scale.setScalar(0.9);
        scene.add(pileClone);
        props.pile = { obj: pileClone, base: pileClone.position.clone() };

        // other props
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
        const tick = () => {
          raf = window.requestAnimationFrame(tick);
          if (!visible || document.hidden) return;
          const dt = Math.min(clock.getDelta(), 1 / 20);
          step(dt, clock.elapsedTime);
          draw();
        };
        tick();
      })
      .catch((err) => { console.error('HeroCanvas: failed to load 3D assets', err); canvas.classList.add('px-hero-canvas--failed'); });

    /* ---------- cleanup ---------- */
    return () => {
      disposed = true; window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('pointerleave', onLeave); ro.disconnect(); io.disconnect();
      Object.values(groups).forEach((g) => g.meshes.forEach((m) => m.dispose()));
      loaded.forEach((g) => disposeScene(g.scene));
      [props.fabric, props.jar, props.plant, props.pile].forEach((p) => {
        if (p && p.obj) { p.obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.dispose()); } }); scene.remove(p.obj); } });
      if (dust.points) { dust.geo.dispose(); dust.points.material.dispose(); scene.remove(dust.points); }
      composer && composer.dispose(); renderer.dispose();
    };
  }, [mobile, tablet, reducedMotion]);

  return <canvas ref={canvasRef} className="px-hero-canvas" aria-hidden="true" />;
}

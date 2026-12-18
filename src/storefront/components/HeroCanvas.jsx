import { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';

const PISTACHIO_COUNT = {
  mobile: 8,
  tablet: 14,
  desktop: 24,
};

const COLOURS = {
  shell: 0x8fa356,
  kernel: 0x7fb069,
  bg: 0x4a5b42,
  bgLight: 0x5b7052,
};

export default function HeroCanvas({
  reducedMotion = false,
  mobile = false,
  tablet = false,
}) {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const clockRef = useRef(new THREE.Clock());
  const pointerRef = useRef({ x: 0, y: 0 });

  const init = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    const count = mobile ? PISTACHIO_COUNT.mobile : tablet ? PISTACHIO_COUNT.tablet : PISTACHIO_COUNT.desktop;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = false;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(COLOURS.bg);
    scene.fog = new THREE.FogExp2(COLOURS.bg, 0.0015);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(0, 0, 12);

    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
    fillLight.position.set(-5, 2, -5);
    scene.add(fillLight);

    const hemiLight = new THREE.HemisphereLight(0x4a5b42, 0xefe8d6, 0.4);
    scene.add(hemiLight);

    const shellGeo = new THREE.SphereGeometry(1, 16, 16);
    const shellMat = new THREE.MeshStandardMaterial({
      color: COLOURS.shell,
      roughness: 0.8,
      metalness: 0.1,
      flatShading: true,
    });

    const kernelGeo = new THREE.SphereGeometry(0.35, 12, 12);
    const kernelMat = new THREE.MeshStandardMaterial({
      color: COLOURS.kernel,
      roughness: 0.6,
      metalness: 0.05,
    });

    const instancedShell = new THREE.InstancedMesh(shellGeo, shellMat, count);
    const dummy = new THREE.Object3D();
    const instancedKernel = new THREE.InstancedMesh(kernelGeo, kernelMat, count);

    const shells = [];
    const kernels = [];
    const phases = [];
    const speeds = [];
    const drifts = [];
    const axes = [];

    const area = mobile ? 10 : tablet ? 16 : 22;
    const heightRange = mobile ? 6 : tablet ? 9 : 14;

    for (let i = 0; i < count; i++) {
      const s = 0.4 + Math.random() * 1.1;
      const x = (Math.random() - 0.5) * area;
      const y = (Math.random() - 0.5) * heightRange;
      const z = -Math.random() * 18;

      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      dummy.scale.set(s, s * 0.55 + 0.2, s);
      dummy.updateMatrix();
      instancedShell.setMatrixAt(i, dummy.matrix);

      const hasKernel = Math.random() > 0.35;
      if (hasKernel) {
        dummy.position.set(x, y, z - 0.1);
        dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        dummy.scale.set(s * 0.4, s * 0.4, s * 0.4);
        dummy.updateMatrix();
        instancedKernel.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(0, -999, 0);
        dummy.updateMatrix();
        instancedKernel.setMatrixAt(i, dummy.matrix);
      }

      shells.push({ x, y, z });
      kernels.push({ x, y: y - 0.1, z });
      phases.push(Math.random() * Math.PI * 2);
      speeds.push(0.5 + Math.random() * 1.5);
      drifts.push(0.001 + Math.random() * 0.003);
      axes.push({ x: Math.random() - 0.5, y: Math.random() - 0.5, z: Math.random() - 0.5 });
    }

    instancedShell.instanceMatrix.needsUpdate = true;
    instancedKernel.instanceMatrix.needsUpdate = true;
    scene.add(instancedShell);
    scene.add(instancedKernel);

    const counterGeo = new THREE.PlaneGeometry(60, 60);
    const counterMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf8,
      roughness: 0.9,
      metalness: 0.0,
    });
    const counter = new THREE.Mesh(counterGeo, counterMat);
    counter.rotation.x = -Math.PI / 2;
    counter.position.y = mobile ? -4 : tablet ? -6 : -9;
    counter.position.z = -5;
    scene.add(counter);

    const pointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerRef.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    canvas.addEventListener('pointermove', pointerMove);

    const animate = () => {
      rafRef.current = window.requestAnimationFrame(animate);
      const elapsed = clockRef.current.getElapsedTime();
      const time = reducedMotion ? 0 : elapsed;

      for (let i = 0; i < count; i++) {
        const phase = phases[i];
        const speed = speeds[i];
        const drift = drifts[i];
        const axis = axes[i];

        const float = Math.sin(time * speed + phase) * 0.15;
        const sway = Math.cos(time * speed * 0.7 + phase) * 0.08;

        dummy.position.x = shells[i].x + sway;
        dummy.position.y = shells[i].y + float;
        dummy.position.z = shells[i].z + Math.sin(time * drift + phase) * 0.5;

        if (!reducedMotion) {
          dummy.rotation.x = time * speed * axis.x * 0.3 + phase;
          dummy.rotation.y = time * speed * axis.y * 0.3 + phase;
          dummy.rotation.z = time * speed * axis.z * 0.3 + phase;
        }

        dummy.updateMatrix();
        instancedShell.setMatrixAt(i, dummy.matrix);

        const kx = kernels[i].x + sway;
        const ky = kernels[i].y + float;
        const kz = shells[i].z - 0.1 + Math.sin(time * drift + phase) * 0.5;

        if (ky < -900) {
          dummy.position.set(0, -999, 0);
        } else {
          dummy.position.set(kx, ky, kz);
          dummy.scale.setScalar(1);
        }
        dummy.updateMatrix();
        instancedKernel.setMatrixAt(i, dummy.matrix);
      }

      instancedShell.instanceMatrix.needsUpdate = true;
      instancedKernel.instanceMatrix.needsUpdate = true;

      if (!reducedMotion && (pointerRef.x !== 0 || pointerRef.y !== 0)) {
        const influence = 0.15;
        for (let i = 0; i < count; i++) {
          const shellPos = shells[i];
          const dx = pointerRef.x - (shellPos.x / area) * 1.4;
          const dy = pointerRef.y - (shellPos.y / heightRange) * 1.4;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const force = Math.max(0, 1 - dist) * influence;

          dummy.position.x = shellPos.x + dx * force * 0.5;
          dummy.position.y = shellPos.y + dy * force * 0.5;
          dummy.position.z = shellPos.z;
          dummy.updateMatrix();
          instancedShell.setMatrixAt(i, dummy.matrix);
        }
        instancedShell.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      canvas.removeEventListener('pointermove', pointerMove);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      renderer.dispose();
    };
  }, [mobile, tablet, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cleanup;
    try {
      canvas.classList.add('px-hero-canvas--ready');
      cleanup = init();
    } catch {
      canvas.style.display = 'none';
      return;
    }

    return () => {
      canvas.classList.remove('px-hero-canvas--ready');
      if (cleanup) cleanup();
    };
  }, [init]);

  return (
    <canvas
      ref={canvasRef}
      className="px-hero-canvas"
      aria-hidden="true"
    />
  );
}

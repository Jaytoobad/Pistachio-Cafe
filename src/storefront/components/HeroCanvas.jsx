import { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';

const PISTACHIO_COUNT = {
  mobile: 6,
  tablet: 10,
  desktop: 16,
};

const COLOURS = {
  bg: 0x4a5b42,
  shell: 0x8fa356,
  shellDark: 0x6b7d40,
  kernel: 0x7fb069,
  counter: 0xe8e2d6,
  counterDark: 0xc9c1b4,
};

function createPistachioShell(radius = 1, detail = 16) {
  const geometry = new THREE.SphereGeometry(radius, detail, detail);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    normal.fromBufferAttribute(geometry.attributes.normal, i);

    // Pistachio shell: wider than tall, oval almond shape
    vertex.x *= 1.25;
    vertex.y *= 0.55;
    vertex.z *= 1.1;

    // Natural split/groove down one side of the shell
    if (Math.abs(vertex.z) < 0.25 && vertex.x > 0.15) {
      vertex.addScaledVector(normal, -0.10);
    }

    // Irregular shell surface texture
    const roughness = 0.05 * (Math.sin(vertex.x * 6) * Math.cos(vertex.y * 6) + Math.sin(vertex.z * 6));
    vertex.addScaledVector(normal, roughness);

    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function createPistachioKernel(radius = 0.42, detail = 12) {
  const geometry = new THREE.SphereGeometry(radius, detail, detail);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    normal.fromBufferAttribute(geometry.attributes.normal, i);

    // Kernel: smaller, oval, slightly irregular nut shape
    vertex.x *= 0.95;
    vertex.y *= 0.9;
    vertex.z *= 1.0;

    const roughness = 0.025 * Math.sin(vertex.x * 9) * Math.cos(vertex.y * 9);
    vertex.addScaledVector(normal, roughness);

    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function createStoneCounter(width = 40, depth = 24, detail = 20) {
  const geometry = new THREE.PlaneGeometry(width, depth, detail, detail);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    normal.fromBufferAttribute(geometry.attributes.normal, i);

    // Subtle stone surface variation
    const noise = 0.15 * (Math.sin(vertex.x * 0.8) * Math.cos(vertex.z * 0.8) + Math.sin(vertex.x * 2.5));
    vertex.addScaledVector(normal, noise);

    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(COLOURS.bg);
    scene.fog = new THREE.FogExp2(COLOURS.bg, 0.0018);

    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 100);
    camera.position.set(0, 2, 14);
    camera.lookAt(0, -1, -6);

    // Warm directional light from upper-right
    const dirLight = new THREE.DirectionalLight(0xffe3c1, 0.95);
    dirLight.position.set(7, 11, 7);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    dirLight.shadow.camera.left = -16;
    dirLight.shadow.camera.right = 16;
    dirLight.shadow.camera.top = 16;
    dirLight.shadow.camera.bottom = -16;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    // Soft fill from opposite side
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.2);
    fillLight.position.set(-7, 2, -7);
    scene.add(fillLight);

    // Hemisphere for ambient sky/ground bounce
    const hemiLight = new THREE.HemisphereLight(0x4a5b42, 0xf5f1e8, 0.45);
    scene.add(hemiLight);

    // Geometries
    const shellGeo = createPistachioShell(1, 16);
    const shellMat = new THREE.MeshStandardMaterial({
      color: COLOURS.shell,
      roughness: 0.85,
      metalness: 0.05,
      flatShading: true,
    });

    const kernelGeo = createPistachioKernel(0.42, 12);
    const kernelMat = new THREE.MeshStandardMaterial({
      color: COLOURS.kernel,
      roughness: 0.72,
      metalness: 0.02,
    });

    const counterGeo = createStoneCounter(40, 24, 20);
    const counterMat = new THREE.MeshStandardMaterial({
      color: COLOURS.counter,
      roughness: 0.88,
      metalness: 0.08,
    });
    const counter = new THREE.Mesh(counterGeo, counterMat);
    counter.rotation.x = -Math.PI / 2;
    counter.position.y = mobile ? -2.4 : tablet ? -2.8 : -3.2;
    counter.position.z = -9;
    counter.receiveShadow = true;
    scene.add(counter);

    // Instanced shells
    const instancedShell = new THREE.InstancedMesh(shellGeo, shellMat, count);
    instancedShell.castShadow = true;
    instancedShell.receiveShadow = true;

    const instancedKernel = new THREE.InstancedMesh(kernelGeo, kernelMat, count);
    instancedKernel.castShadow = false;
    instancedKernel.receiveShadow = false;

    const dummy = new THREE.Object3D();
    const shells = [];
    const kernels = [];
    const phases = [];
    const speeds = [];
    const drifts = [];
    const axes = [];

    const area = mobile ? 9 : tablet ? 14 : 20;
    const heightRange = mobile ? 5 : tablet ? 8 : 12;

    for (let i = 0; i < count; i++) {
      const s = 0.55 + Math.random() * 0.9;
      const x = (Math.random() - 0.5) * area;
      const y = (Math.random() - 0.5) * heightRange;
      const z = -Math.random() * 22 - 3;

      const open = Math.random() > 0.55;

      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      dummy.scale.set(s, s * 0.58 + 0.18, s);
      dummy.updateMatrix();
      instancedShell.setMatrixAt(i, dummy.matrix);

      if (open) {
        dummy.position.set(x, y + 0.06, z - 0.18);
        dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        dummy.scale.set(s * 0.48, s * 0.48, s * 0.48);
        dummy.updateMatrix();
        instancedKernel.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(0, -999, 0);
        dummy.updateMatrix();
        instancedKernel.setMatrixAt(i, dummy.matrix);
      }

      shells.push({ x, y, z, s });
      kernels.push({ x, y: y + 0.06, z: z - 0.18, s: s * 0.48 });
      phases.push(Math.random() * Math.PI * 2);
      speeds.push(0.35 + Math.random() * 0.9);
      drifts.push(0.0007 + Math.random() * 0.0018);
      axes.push(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize());
    }

    instancedShell.instanceMatrix.needsUpdate = true;
    instancedKernel.instanceMatrix.needsUpdate = true;
    scene.add(instancedShell);
    scene.add(instancedKernel);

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
        const shell = shells[i];
        const kernel = kernels[i];

        const float = Math.sin(time * speed + phase) * 0.11;
        const sway = Math.cos(time * speed * 0.6 + phase) * 0.05;

        dummy.position.set(shell.x + sway, shell.y + float, shell.z + Math.sin(time * drift + phase) * 0.35);
        if (!reducedMotion) {
          dummy.rotation.x = time * speed * axis.x * 0.22 + phase;
          dummy.rotation.y = time * speed * axis.y * 0.22 + phase;
          dummy.rotation.z = time * speed * axis.z * 0.22 + phase;
        }
        dummy.scale.set(shell.s, shell.s * 0.58 + 0.18, shell.s);
        dummy.updateMatrix();
        instancedShell.setMatrixAt(i, dummy.matrix);

        const kx = kernel.x + sway;
        const ky = kernel.y + float;
        const kz = kernel.z + Math.sin(time * drift + phase) * 0.35;

        if (ky < -900) {
          dummy.position.set(0, -999, 0);
        } else {
          dummy.position.set(kx, ky, kz);
          if (!reducedMotion) {
            dummy.rotation.x = time * speed * axis.x * 0.22 + phase;
            dummy.rotation.y = time * speed * axis.y * 0.22 + phase;
            dummy.rotation.z = time * speed * axis.z * 0.22 + phase;
          }
          dummy.scale.set(kernel.s, kernel.s, kernel.s);
        }
        dummy.updateMatrix();
        instancedKernel.setMatrixAt(i, dummy.matrix);
      }

      instancedShell.instanceMatrix.needsUpdate = true;
      instancedKernel.instanceMatrix.needsUpdate = true;

      if (!reducedMotion && (pointerRef.x !== 0 || pointerRef.y !== 0)) {
        const influence = 0.09;
        for (let i = 0; i < count; i++) {
          const shellPos = shells[i];
          const dx = pointerRef.x - (shellPos.x / area) * 1.6;
          const dy = pointerRef.y - (shellPos.y / heightRange) * 1.6;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const force = Math.max(0, 1 - dist) * influence;

          dummy.position.set(shellPos.x + dx * force * 0.35, shellPos.y + dy * force * 0.35, shellPos.z);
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

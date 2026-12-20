import { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const PISTACHIO_COUNT = {
  mobile: 6,
  tablet: 10,
  desktop: 16,
};

const COLOURS = {
  bg: 0x3a4a34,
  shell: 0x8fa356,
  shellDark: 0x6b7d40,
  kernel: 0x7fb069,
  counter: 0xc9bda3,
  counterDark: 0xa89a84,
};

function createStoneCounter(width = 44, depth = 26, detail = 24) {
  const geometry = new THREE.PlaneGeometry(width, depth, detail, detail);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    normal.fromBufferAttribute(geometry.attributes.normal, i);

    const noise =
      0.12 *
      (Math.sin(vertex.x * 0.9) * Math.cos(vertex.z * 0.9) +
        Math.sin(vertex.x * 2.2) * 0.5 +
        Math.cos(vertex.z * 1.7) * 0.4);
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
  const scrollRef = useRef(0);
  const cleanupRef = useRef(null);

  const startScene = useCallback(
    (
      canvas,
      scene,
      camera,
      renderer,
      count,
      mobile,
      tablet,
      reducedMotion,
      instancedShell,
      instancedClosed,
      instancedKernel,
    ) => {
      const dummy = new THREE.Object3D();
      const area = mobile ? 10 : tablet ? 16 : 24;
      const heightRange = mobile ? 6 : tablet ? 10 : 14;

      const shells = [];
      const closeds = [];
      const kernels = [];
      const phases = [];
      const speeds = [];
      const drifts = [];
      const axes = [];

      for (let i = 0; i < count; i++) {
        const s = mobile ? 0.45 + Math.random() * 0.5 : 0.55 + Math.random() * 0.9;
        const x = (Math.random() - 0.5) * area;
        const y = (Math.random() - 0.5) * heightRange;
        const z = -Math.random() * 18 - 4;

        const isOpen = Math.random() > 0.5;

        dummy.position.set(x, y, z);
        dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        dummy.scale.set(s, s * 0.6 + 0.15, s);
        dummy.updateMatrix();
        instancedShell.setMatrixAt(i, dummy.matrix);
        shells.push({ x, y, z, s });

        if (isOpen) {
          const kx = x + (Math.random() - 0.5) * 0.15;
          const ky = y + 0.05;
          const kz = z - 0.12;
          const ks = s * 0.45;
          dummy.position.set(kx, ky, kz);
          dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
          dummy.scale.set(ks, ks, ks);
          dummy.updateMatrix();
          instancedKernel.setMatrixAt(i, dummy.matrix);
          kernels.push({ x: kx, y: ky, z: kz, s: ks, baseX: x, baseY: y, baseZ: z });
        } else {
          dummy.position.set(0, -999, 0);
          dummy.updateMatrix();
          instancedKernel.setMatrixAt(i, dummy.matrix);
          kernels.push({ x: 0, y: -999, z: -999, s: 0, baseX: x, baseY: y, baseZ: z });
        }

        if (instancedClosed) {
          dummy.position.set(x, y, z);
          dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
          dummy.scale.set(s, s * 0.6 + 0.15, s);
          dummy.updateMatrix();
          instancedClosed.setMatrixAt(i, dummy.matrix);
          closeds.push({ x, y, z, s });
        } else {
          closeds.push({ x: 0, y: -999, z: -999, s: 0 });
        }

        phases.push(Math.random() * Math.PI * 2);
        speeds.push(0.3 + Math.random() * 0.8);
        drifts.push(0.0005 + Math.random() * 0.0015);
        axes.push(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize());
      }

      instancedShell.instanceMatrix.needsUpdate = true;
      instancedKernel.instanceMatrix.needsUpdate = true;
      if (instancedClosed) instancedClosed.instanceMatrix.needsUpdate = true;

      const pointerMove = (event) => {
        const rect = canvas.getBoundingClientRect();
        pointerRef.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointerRef.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onScroll = () => {
        scrollRef.y = window.scrollY || 0;
      };

      canvas.addEventListener('pointermove', pointerMove);
      window.addEventListener('scroll', onScroll, { passive: true });

      const animate = () => {
        rafRef.current = window.requestAnimationFrame(animate);
        const elapsed = clockRef.current.getElapsedTime();
        const time = reducedMotion ? 0 : elapsed;

        const scrollFactor = reducedMotion ? 0 : Math.sin(scrollRef.y * 0.001) * 0.15;

        for (let i = 0; i < count; i++) {
          const phase = phases[i];
          const speed = speeds[i];
          const drift = drifts[i];
          const axis = axes[i];
          const shell = shells[i];
          const kernel = kernels[i];
          const closed = closeds[i];

          const float = Math.sin(time * speed + phase) * 0.12;
          const sway = Math.cos(time * speed * 0.6 + phase) * 0.06;
          const scrollSway = scrollFactor * 0.4;

          dummy.position.set(
            shell.x + sway + scrollSway,
            shell.y + float,
            shell.z + Math.sin(time * drift + phase) * 0.4 + scrollSway * 0.5
          );
          if (!reducedMotion) {
            dummy.rotation.x = time * speed * axis.x * 0.18 + phase;
            dummy.rotation.y = time * speed * axis.y * 0.18 + phase;
            dummy.rotation.z = time * speed * axis.z * 0.18 + phase;
          }
          dummy.scale.set(shell.s, shell.s * 0.6 + 0.15, shell.s);
          dummy.updateMatrix();
          instancedShell.setMatrixAt(i, dummy.matrix);

          const kx = kernel.baseX + sway + scrollSway;
          const ky = kernel.baseY + float;
          const kz = kernel.baseZ + Math.sin(time * drift + phase) * 0.4 + scrollSway * 0.5;

          if (ky < -900) {
            dummy.position.set(0, -999, 0);
          } else {
            dummy.position.set(kx, ky, kz);
            if (!reducedMotion) {
              dummy.rotation.x = time * speed * axis.x * 0.18 + phase;
              dummy.rotation.y = time * speed * axis.y * 0.18 + phase;
              dummy.rotation.z = time * speed * axis.z * 0.18 + phase;
            }
            dummy.scale.set(kernel.s, kernel.s, kernel.s);
          }
          dummy.updateMatrix();
          instancedKernel.setMatrixAt(i, dummy.matrix);

          if (!reducedMotion && closed.y > -900) {
            dummy.position.set(
              closed.x + sway * 0.7 + scrollSway * 0.3,
              closed.y + float * 0.7,
              closed.z + Math.sin(time * drift + phase) * 0.3
            );
            dummy.rotation.x = time * speed * axis.x * 0.15 + phase;
            dummy.rotation.y = time * speed * axis.y * 0.15 + phase;
            dummy.rotation.z = time * speed * axis.z * 0.15 + phase;
            dummy.scale.set(closed.s, closed.s * 0.6 + 0.15, closed.s);
          } else if (closed.y < -900) {
            dummy.position.set(0, -999, 0);
          }
          if (instancedClosed) {
            dummy.updateMatrix();
            instancedClosed.setMatrixAt(i, dummy.matrix);
          }
        }

        instancedShell.instanceMatrix.needsUpdate = true;
        instancedKernel.instanceMatrix.needsUpdate = true;
        if (instancedClosed) instancedClosed.instanceMatrix.needsUpdate = true;

        if (!reducedMotion && (pointerRef.x !== 0 || pointerRef.y !== 0)) {
          const influence = 0.08;
          for (let i = 0; i < count; i++) {
            const shellPos = shells[i];
            const dx = pointerRef.x - (shellPos.x / area) * 1.4;
            const dy = pointerRef.y - (shellPos.y / heightRange) * 1.4;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const force = Math.max(0, 1 - dist) * influence;

            dummy.position.set(
              shellPos.x + dx * force * 0.3,
              shellPos.y + dy * force * 0.3,
              shellPos.z
            );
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
        window.removeEventListener('scroll', onScroll);
        if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      };
    },
    [reducedMotion]
  );

  useEffect(() => {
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

    canvas.classList.add('px-hero-canvas--ready');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(COLOURS.bg);
    scene.fog = new THREE.FogExp2(COLOURS.bg, 0.0022);

    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(42, aspect, 0.5, 80);
    camera.position.set(0, 3, 15);
    camera.lookAt(0, -1.5, -7);

    const dirLight = new THREE.DirectionalLight(0xffe8d6, 0.85);
    dirLight.position.set(6, 12, 6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 40;
    dirLight.shadow.camera.left = -18;
    dirLight.shadow.camera.right = 18;
    dirLight.shadow.camera.top = 18;
    dirLight.shadow.camera.bottom = -18;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.15);
    fillLight.position.set(-6, 2, -6);
    scene.add(fillLight);

    const hemiLight = new THREE.HemisphereLight(0x3a4a34, 0xf3efe0, 0.5);
    scene.add(hemiLight);

    const counterGeo = createStoneCounter(44, 26, 24);
    const counterMat = new THREE.MeshStandardMaterial({
      color: COLOURS.counter,
      roughness: 0.82,
      metalness: 0.06,
    });
    const counter = new THREE.Mesh(counterGeo, counterMat);
    counter.rotation.x = -Math.PI / 2;
    counter.position.y = mobile ? -2.6 : tablet ? -3.0 : -3.4;
    counter.position.z = -10;
    counter.receiveShadow = true;
    scene.add(counter);

    const loader = new GLTFLoader();
    const modelPaths = {
      open: '/models/pistachio/open-shell.glb',
      closed: '/models/pistachio/closed-shell.glb',
      kernel: '/models/pistachio/kernel.glb',
    };

    let glbLoaded = false;

    Promise.allSettled([
      loader.loadAsync(modelPaths.open),
      loader.loadAsync(modelPaths.closed),
      loader.loadAsync(modelPaths.kernel),
    ]).then((results) => {
      const openResult = results[0];
      const closedResult = results[1];
      const kernelResult = results[2];

      let instancedShell;
      let instancedClosed;
      let instancedKernel;

      if (
        openResult.status === 'fulfilled' &&
        closedResult.status === 'fulfilled' &&
        kernelResult.status === 'fulfilled'
      ) {
        glbLoaded = true;
        const openScene = openResult.value.scene;
        const closedScene = closedResult.value.scene;
        const kernelScene = kernelResult.value.scene;

        const shellMesh = openScene.children.find((c) => c.isMesh)
          || (openScene.children[0]?.children?.find((c) => c.isMesh) || openScene.children[0]);
        const closedMesh = closedScene.children.find((c) => c.isMesh) || closedScene.children[0];
        const kernelMesh = kernelScene.children.find((c) => c.isMesh) || kernelScene.children[0];

        instancedShell = new THREE.InstancedMesh(shellMesh.geometry, shellMesh.material, count);
        instancedShell.castShadow = true;
        instancedShell.receiveShadow = true;
        scene.add(instancedShell);

        instancedClosed = new THREE.InstancedMesh(closedMesh.geometry, closedMesh.material, count);
        instancedClosed.castShadow = true;
        instancedClosed.receiveShadow = true;
        scene.add(instancedClosed);

        instancedKernel = new THREE.InstancedMesh(kernelMesh.geometry, kernelMesh.material, count);
        instancedKernel.castShadow = false;
        instancedKernel.receiveShadow = false;
        scene.add(instancedKernel);
      } else {
        if (!glbLoaded) {
          console.warn('HeroCanvas: GLB assets not available, using procedural fallback');
        }
        const shellGeo = new THREE.SphereGeometry(1, 16, 16);
        const shellMat = new THREE.MeshStandardMaterial({
          color: COLOURS.shell,
          roughness: 0.85,
          metalness: 0.05,
          flatShading: true,
        });
        instancedShell = new THREE.InstancedMesh(shellGeo, shellMat, count);
        instancedShell.castShadow = true;
        instancedShell.receiveShadow = true;
        scene.add(instancedShell);

        const kernelGeo = new THREE.SphereGeometry(0.42, 12, 12);
        const kernelMat = new THREE.MeshStandardMaterial({
          color: COLOURS.kernel,
          roughness: 0.72,
          metalness: 0.02,
        });
        instancedKernel = new THREE.InstancedMesh(kernelGeo, kernelMat, count);
        instancedKernel.castShadow = false;
        instancedKernel.receiveShadow = false;
        scene.add(instancedKernel);

        instancedClosed = new THREE.InstancedMesh(shellGeo, shellMat, count);
        instancedClosed.castShadow = true;
        instancedClosed.receiveShadow = true;
        scene.add(instancedClosed);
      }

      const cleanup = startScene(
        canvas,
        scene,
        camera,
        renderer,
        count,
        mobile,
        tablet,
        reducedMotion,
        instancedShell,
        instancedClosed,
        instancedKernel
      );
      cleanupRef.current = () => {
        cleanup();
        renderer.dispose();
      };
    });

    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
      } else {
        renderer.dispose();
      }
    };
  }, [mobile, tablet, reducedMotion, startScene]);

  return (
    <canvas
      ref={canvasRef}
      className="px-hero-canvas"
      aria-hidden="true"
    />
  );
}

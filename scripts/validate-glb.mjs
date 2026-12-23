import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const models = ['open-shell.glb', 'closed-shell.glb', 'kernel.glb', 'pile.glb'];

async function main() {
  for (const model of models) {
    try {
      const gltf = await loader.loadAsync(`/models/pistachio/${model}`);
      let meshCount = 0;
      let matCount = 0;
      let triCount = 0;
      gltf.scene.traverse((child) => {
        if (child.isMesh) {
          meshCount++;
          matCount += child.material ? 1 : 0;
          if (child.geometry.attributes.position) {
            triCount += child.geometry.index ? child.geometry.index.count / 3 : child.geometry.attributes.position.count / 3;
          }
        }
      });
      console.log(`OK: ${model} - meshes=${meshCount}, materials=${matCount}, approxTris=${Math.round(triCount)}`);
    } catch (e) {
      console.log(`FAIL: ${model} - ${e.message}`);
    }
  }
}

main();

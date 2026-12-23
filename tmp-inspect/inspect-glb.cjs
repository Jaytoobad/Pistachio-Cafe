const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'pistachio-pile.glb');
const buf = fs.readFileSync(file);

// Parse GLB header
if (buf.subarray(0, 4).toString('ascii') !== 'glTF') {
  console.error('Not a GLB file');
  process.exit(1);
}
const version = buf.readUInt32LE(4);
const length = buf.readUInt32LE(8);
console.log('GLB version:', version);
console.log('GLB length:', length);

// Parse chunks
let offset = 12;
const chunks = [];
while (offset < length) {
  const chunkLen = buf.readUInt32LE(offset);
  const chunkType = buf.subarray(offset + 4, offset + 8).toString('ascii');
  chunks.push({ type: chunkType, len: chunkLen, offset: offset + 8 });
  offset += 12 + chunkLen;
}

for (const c of chunks) {
  console.log(`Chunk: ${c.type} (${c.len} bytes)`);
}

// Parse JSON
const jsonChunk = chunks.find(c => c.type === 'JSON');
if (!jsonChunk) {
  console.error('No JSON chunk found');
  process.exit(1);
}
const jsonStr = buf.subarray(jsonChunk.offset, jsonChunk.offset + jsonChunk.len).toString('utf-8');
const gltf = JSON.parse(jsonStr);

console.log('\n=== glTF Structure ===');
console.log('asset:', JSON.stringify(gltf.asset));
console.log('scenes:', gltf.scenes ? gltf.scenes.length : 0);
console.log('nodes:', gltf.nodes ? gltf.nodes.length : 0);
console.log('meshes:', gltf.meshes ? gltf.meshes.length : 0);
console.log('materials:', gltf.materials ? gltf.materials.length : 0);
console.log('textures:', gltf.textures ? gltf.textures.length : 0);
console.log('images:', gltf.images ? gltf.images.length : 0);
console.log('accessors:', gltf.accessors ? gltf.accessors.length : 0);
console.log('bufferViews:', gltf.bufferViews ? gltf.bufferViews.length : 0);
console.log('buffers:', gltf.buffers ? gltf.buffers.length : 0);

// Scene root nodes
if (gltf.scenes && gltf.scenes[0]) {
  console.log('\n=== Scene root nodes ===');
  gltf.scenes[0].nodes.forEach((nid, i) => {
    const node = gltf.nodes[nid];
    console.log(`  [${i}] node ${nid}: name="${node.name || ''}"`, 
      node.mesh !== undefined ? `mesh=${node.mesh}` : '',
      node.children ? `children=[${node.children}]` : '',
      node.matrix ? 'has-matrix' : 'no-matrix');
  });
}

// All nodes with mesh
console.log('\n=== Nodes with meshes ===');
gltf.nodes.forEach((node, i) => {
  if (node.mesh !== undefined) {
    const mesh = gltf.meshes[node.mesh];
    console.log(`  node ${i}: name="${node.name || ''}" -> mesh ${node.mesh}: name="${mesh.name || ''}"`);
    mesh.primitives.forEach((p, pi) => {
      console.log(`    primitive [${pi}]: material=${p.material}`, 
        p.indices !== undefined ? `indices=${p.indices}` : '',
        Object.keys(p.attributes).join(', '));
    });
  }
});

// Mesh details
console.log('\n=== Mesh details ===');
gltf.meshes.forEach((mesh, i) => {
  console.log(`  mesh ${i}: name="${mesh.name || ''}"`, `${mesh.primitives.length} primitive(s)`);
  mesh.primitives.forEach((p, pi) => {
    const attrs = Object.entries(p.attributes).map(([k, v]) => `${k}:${v}`).join(', ');
    console.log(`    primitive [${pi}]: material=${p.material || 'none'}`, attrs);
  });
});

// Material details
console.log('\n=== Materials ===');
gltf.materials.forEach((mat, i) => {
  console.log(`  material ${i}: name="${mat.name || ''}"`);
  if (mat.pbrMetallicRoughness) {
    console.log(`    baseColorTexture: ${mat.pbrMetallicRoughness.baseColorTexture ? mat.pbrMetallicRoughness.baseColorTexture.index : 'none'}`);
    console.log(`    metallicRoughnessTexture: ${mat.pbrMetallicRoughness.metallicRoughnessTexture ? mat.pbrMetallicRoughness.metallicRoughnessTexture.index : 'none'}`);
  }
  if (mat.normalTexture) console.log(`    normalTexture: ${mat.normalTexture.index}`);
  if (mat.occlusionTexture) console.log(`    occlusionTexture: ${mat.occlusionTexture.index}`);
});

// Texture info
console.log('\n=== Textures ===');
gltf.textures.forEach((tex, i) => {
  console.log(`  texture ${i}: source=${tex.source}`, tex.sampler !== undefined ? `sampler=${tex.sampler}` : '');
});

// Images
console.log('\n=== Images ===');
gltf.images.forEach((img, i) => {
  console.log(`  image ${i}: name="${img.name || ''}"`, img.uri ? `uri=${img.uri}` : `bufferView=${img.bufferView}`);
});

// Node hierarchy
console.log('\n=== Node tree ===');
function printNode(nid, indent) {
  const node = gltf.nodes[nid];
  let line = '  '.repeat(indent) + `node ${nid}: name="${node.name || ''}"`;
  if (node.mesh !== undefined) line += ` mesh=${node.mesh}`;
  if (node.children) line += ` children=[${node.children.join(', ')}]`;
  console.log(line);
  if (node.children) {
    node.children.forEach(c => printNode(c, indent + 1));
  }
}
if (gltf.scenes && gltf.scenes[0]) {
  gltf.scenes[0].nodes.forEach(n => printNode(n, 0));
}

// Triangle count
console.log('\n=== Triangle count ===');
let totalTris = 0;
gltf.meshes.forEach((mesh, i) => {
  mesh.primitives.forEach((p) => {
    if (p.indices !== undefined) {
      const acc = gltf.accessors[p.indices];
      const count = acc.count;
      totalTris += count / 3;
      console.log(`  mesh ${i} prim: ${count} indices = ${count / 3} triangles`);
    } else {
      const posAcc = gltf.accessors[p.attributes.POSITION];
      console.log(`  mesh ${i} prim: ${posAcc.count} vertices (no index)`);
    }
  });
});
console.log(`Total triangles: ${totalTris}`);

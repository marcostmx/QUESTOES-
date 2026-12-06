/** Monta a árvore de busca (MeshBVH) de uma camada fora da thread principal: são centenas de milhares de triângulos. */
import { BufferAttribute, BufferGeometry } from 'three';
import { MeshBVH } from 'three-mesh-bvh';

self.onmessage = ({ data }: MessageEvent<{ position: Float32Array; index: Uint32Array }>) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(data.position, 3));
  g.setIndex(new BufferAttribute(data.index, 1));
  const s = MeshBVH.serialize(new MeshBVH(g), { cloneBuffers: false });
  (self as unknown as Worker).postMessage(s, [...s.roots, s.index.buffer] as Transferable[]);
};

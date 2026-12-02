/*
 * Junta as peças estáticas de um cenário que usam o mesmo material numa malha só (centenas de desenhos por
 * quadro viram dezenas). Fica de fora o que tiver `userData.dinamico` (ou estiver dentro de algo marcado),
 * o que for transparente, com vários materiais, instanciado, com esqueleto ou invisível.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Marca objetos (e tudo dentro deles) para não serem juntados. */
export function manterSeparado(...objs: (THREE.Object3D | null | undefined)[]) {
  for (const o of objs) o?.traverse(x => (x.userData.dinamico = true));
}

export function consolidar(cena: THREE.Object3D) {
  cena.updateMatrixWorld(true);
  const grupos = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; sombra: boolean; recebe: boolean; malhas: THREE.Mesh[] }>();
  cena.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || o.userData.dinamico || Array.isArray(m.material)) return;
    if ((m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
    const mat = m.material as THREE.Material;
    if (mat.transparent || !mat.visible || Object.keys(m.geometry.morphAttributes).length) return;
    // invisível por algum ancestral: não mexe
    for (let p: THREE.Object3D | null = m; p; p = p.parent) if (!p.visible) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    // quem projeta sombra não se junta com quem não projeta (senão ripas e enfeites passam a fazer sombra)
    const chave = mat.uuid + '|' + (m.castShadow ? 's' : '-') + '|' + Object.keys(g.attributes).sort().join(',');
    const e = grupos.get(chave) ?? { mat, geos: [], sombra: false, recebe: false, malhas: [] };
    e.geos.push(g);
    e.sombra ||= m.castShadow;
    e.recebe ||= m.receiveShadow;
    e.malhas.push(m);
    grupos.set(chave, e);
  });
  let antes = 0, depois = 0;
  for (const e of grupos.values()) {
    antes += e.malhas.length;
    if (e.malhas.length < 2) {
      depois++;
      e.geos.forEach(g => g.dispose());
      continue;
    }
    const geo = mergeGeometries(e.geos, false);
    e.geos.forEach(g => g.dispose());
    if (!geo) {
      depois += e.malhas.length;
      continue;
    }
    for (const m of e.malhas) m.removeFromParent();
    const unica = new THREE.Mesh(geo, e.mat);
    unica.castShadow = e.sombra;
    unica.receiveShadow = e.recebe;
    cena.add(unica);
    depois++;
  }
  return { antes, depois };
}

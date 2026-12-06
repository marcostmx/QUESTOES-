/*
 * Prepara os modelos da Anatomia 3D (rode só quando for trocar a versão dos modelos):
 *   npx tsx scripts/anatomia-modelos.ts
 *
 * Origem: pacote npm abussola-med-models 1.2.0 (CC BY 4.0), que traz o BodyParts3D 4.0
 * (© DBCLS, CC BY 4.0) simplificado pelo human-atlas e os corpos do open-anatomy-3d 0.1.0
 * (masculino e feminino; órgãos femininos do Human Reference Atlas/HuBMAP, CC BY 4.0;
 * corpo feminino do MakeHuman, CC0). A versão e a impressão SHA-512 ficam fixas aqui.
 *
 * Saída:
 *   public/anatomia/v2/*.glb             os modelos por camada (meshopt com filtros, carregados sob demanda)
 *   src/data/anatomia/catalogo.json     as peças de cada camada, na ordem do atributo _PART
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Document, NodeIO, type Node as NoGltf } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const PACOTE = 'abussola-med-models';
const VERSAO = '1.2.0';
const INTEGRIDADE = 'sha512-2CW8CITPTN1cn+uJOhBUhKZgmPG3/jlytOfp9UXND1tNt8Tvfq70oKKDVYe2jxJXbuz3RVtVdrx+Uoi4/dkABA==';
const SAIDA = 'public/anatomia/v2';
/** pasta pública (troque a versão junto com SAIDA: o service worker guarda os modelos para sempre) */
const PASTA_WEB = '/anatomia/v2/';
const CATALOGO = 'src/data/anatomia/catalogo.json';

interface PecaOrigem { key: string; label: string; pt?: string; group: string; kind: string; center: number[]; color?: string }

async function baixar(): Promise<string> {
  const url = `https://registry.npmjs.org/${PACOTE}/-/${PACOTE}-${VERSAO}.tgz`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download falhou: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const sri = 'sha512-' + createHash('sha512').update(buf).digest('base64');
  if (sri !== INTEGRIDADE) throw new Error(`integridade não confere: ${sri}`);
  const dir = mkdtempSync(join(tmpdir(), 'anatomia-'));
  writeFileSync(join(dir, 'pacote.tgz'), buf);
  execFileSync('tar', ['xzf', join(dir, 'pacote.tgz'), '-C', dir]);
  return join(dir, 'package');
}

type Caixa = { min: number[]; max: number[] };

/** Caixas (em metros) das peças de um nó de malha única com _PART, opcionalmente só dos vértices que passam no filtro. */
function medir(no: NoGltf, partes: number[], filtro?: (v: number[]) => boolean): Caixa[] {
  const prim = no.getMesh()!.listPrimitives()[0];
  const pos = prim.getAttribute('POSITION')!;
  const par = prim.getAttribute('_PART')!;
  const t = no.getTranslation();
  const s = no.getScale();
  const out = partes.map(() => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }));
  const p: number[] = [];
  const q: number[] = [];
  for (let i = 0; i < pos.getCount(); i++) {
    const j = partes.indexOf(par.getElement(i, q)[0]);
    if (j < 0) continue;
    pos.getElement(i, p);
    const v = [t[0] + s[0] * p[0], t[1] + s[1] * p[1], t[2] + s[2] * p[2]];
    if (filtro && !filtro(v)) continue;
    for (let e = 0; e < 3; e++) {
      out[j].min[e] = Math.min(out[j].min[e], v[e]);
      out[j].max[e] = Math.max(out[j].max[e], v[e]);
    }
  }
  return out;
}

/** Elipsoide simples: [posições, normais, índices]. */
function elipsoide(c: number[], r: number[], seg = 18, aneis = 12): number[][] {
  const pos: number[] = [], nor: number[] = [], ind: number[] = [];
  for (let a = 0; a <= aneis; a++) {
    const th = (a / aneis) * Math.PI;
    for (let g = 0; g <= seg; g++) {
      const ph = (g / seg) * Math.PI * 2;
      const u = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
      pos.push(c[0] + r[0] * u[0], c[1] + r[1] * u[1], c[2] + r[2] * u[2]);
      const n = [u[0] / r[0], u[1] / r[1], u[2] / r[2]];
      const l = Math.hypot(n[0], n[1], n[2]);
      nor.push(n[0] / l, n[1] / l, n[2] / l);
    }
  }
  for (let a = 0; a < aneis; a++)
    for (let g = 0; g < seg; g++) {
      const i = a * (seg + 1) + g;
      ind.push(i, i + seg + 1, i + 1, i + 1, i + seg + 1, i + seg + 2);
    }
  return [pos, nor, ind];
}

async function main() {
  const pkg = await baixar();
  mkdirSync(SAIDA, { recursive: true });
  mkdirSync('src/data/anatomia', { recursive: true });
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

  /** meshopt com filtros (normais octaédricas): ~13% menos bytes que só quantizar, mesma geometria */
  const gravar = (doc: Document, destino: string) => {
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
    return io.write(join(SAIDA, destino), doc);
  };

  const camadas: Record<string, { arquivos: string[]; bytes: number; partes: object[] }> = {};
  const peca = (p: PecaOrigem) => ({ k: p.key, pt: p.pt ?? p.label, en: p.label, t: p.kind, g: p.group, cor: p.color });

  // Sistemas detalhados: cada .glb é uma malha só com _PART na ordem de extras.parts do nó.
  const detalhe: [string, string, string[]][] = [
    ['esqueleto', 'skeleton', ['skeleton-male', 'skeleton-extra-male']],
    ['musculos', 'muscles', ['muscles-male']],
    ['orgaos', 'organs', ['organs-male']],
    ['vasos', 'vessels', ['vessels-male']],
    ['nervos', 'nerves', ['nerves-male']],
    ['ligamentos', 'joints', ['joints-male']],
  ];
  for (const [nome, sis, arquivos] of detalhe) {
    const partes: object[] = [];
    let bytes = 0;
    const saida: string[] = [];
    for (const arq of arquivos) {
      const cat: PecaOrigem[] = JSON.parse(readFileSync(join(pkg, 'detail', arq.replace('-male', '-catalog') + '.json'), 'utf8'));
      const porChave = new Map(cat.map(p => [p.key, p]));
      const doc = await io.read(join(pkg, 'detail', arq + '.glb'));
      const nos = doc.getRoot().listNodes();
      // ordem das peças: extras.parts (malha única) ou um nó por peça (esqueleto)
      const ordem: string[] = nos.length === 1 ? ((nos[0].getExtras() as { parts?: string[] }).parts ?? []) : nos.filter(n => n.getMesh()).map(n => n.getName());
      for (const k of ordem) {
        const p = porChave.get(k);
        if (!p) throw new Error(`${arq}: peça sem catálogo ${k}`);
        partes.push(peca(p));
      }
      const destino = `${nome}${arq.includes('extra') ? '-extra' : ''}.glb`;
      await gravar(doc, destino);
      bytes += statSync(join(SAIDA, destino)).size;
      saida.push(destino);
    }
    camadas[nome] = { arquivos: saida, bytes, partes };
    console.log(`${nome.padEnd(11)} ${String(partes.length).padStart(4)} peças  ${(bytes / 1e6).toFixed(2)} MB  (${sis})`);
  }

  // Do corpo masculino de 147 estruturas: só a pele e os pulmões (o BodyParts3D não traz o parênquima pulmonar).
  const extrair = async (nos: string[], destino: string, corpo = 'anatomy-male') => {
    const doc = await io.read(join(pkg, `models/${corpo}.glb`));
    for (const n of doc.getRoot().listNodes()) {
      const m = n.getMesh();
      if (m && !nos.includes(n.getName()) && !nos.includes(m.getName())) n.setMesh(null);
    }
    await doc.transform(prune());
    await gravar(doc, destino);
    return statSync(join(SAIDA, destino)).size;
  };
  const bPele = await extrair(['skin'], 'pele.glb');
  camadas.pele = { arquivos: ['pele.glb'], bytes: bPele, partes: [{ k: 'skin', pt: 'Pele', en: 'Skin', t: 'skin', g: 'skin', cor: '#e0ac8a' }] };
  const bPulm = await extrair(['lung_l', 'lung_r'], 'pulmoes.glb');
  camadas.orgaos.arquivos.push('pulmoes.glb');
  camadas.orgaos.bytes += bPulm;
  camadas.orgaos.partes.push(
    { k: 'lung_l', pt: 'Pulmão esquerdo', en: 'Left lung', t: 'organ', g: 'lung_l', cor: '#e3a3a6' },
    { k: 'lung_r', pt: 'Pulmão direito', en: 'Right lung', t: 'organ', g: 'lung_r', cor: '#e3a3a6' },
  );
  console.log(`pele ${(bPele / 1e6).toFixed(2)} MB · pulmões ${(bPulm / 1e6).toFixed(2)} MB`);

  // Tireoide e paratireoides ESQUEMÁTICAS (o BodyParts3D não as tem), no lugar medido pela cartilagem cricóidea e pela traqueia.
  {
    const orgaos = camadas.orgaos.partes as { k: string; pt: string }[];
    const doc = await io.read(join(SAIDA, 'orgaos.glb'));
    const no = doc.getRoot().listNodes()[0];
    const ordem = (no.getExtras() as { parts: string[] }).parts;
    const idx = (pt: string) => ordem.indexOf(orgaos.find(p => p.pt === pt)!.k);
    const caixa = medir(no, [idx('Cartilagem cricóidea'), idx('Traqueia'), idx('Cartilagem tireóidea')]);
    const [cri, tra] = caixa;
    const cy = (cri.min[1] + cri.max[1]) / 2;
    // trecho da traqueia logo abaixo da cricoide: centro e raio
    const t = medir(no, [idx('Traqueia')], v => v[1] < cri.min[1] && v[1] > cri.min[1] - 0.05)[0];
    const tx = (t.min[0] + t.max[0]) / 2, tz = (t.min[2] + t.max[2]) / 2, rt = (t.max[0] - t.min[0]) / 2;
    if (!isFinite(tx) || rt <= 0 || !tra) throw new Error('não achei a traqueia para posicionar a tireoide');
    const lobo = (lado: 1 | -1) => elipsoide([tx + lado * (rt + 0.009), cy - 0.02, tz + 0.003], [0.011, 0.025, 0.009]);
    const pecas: [string, string, number[][]][] = [
      ['thyroid_r', 'Lobo direito da tireoide (esquemático)', [lobo(-1)]],
      ['thyroid_l', 'Lobo esquerdo da tireoide (esquemático)', [lobo(1)]],
      ['thyroid_isthmus', 'Istmo da tireoide (esquemático)', [elipsoide([tx, cri.min[1] - 0.013, tz + rt + 0.004], [0.012, 0.007, 0.0035])]],
      ['parathyroids', 'Glândulas paratireoides (esquemáticas)', [-1, 1].flatMap(l => [-1, 1].map(a => elipsoide([tx + l * (rt + 0.011), cy - 0.02 + a * 0.012, tz - 0.007], [0.003, 0.0035, 0.0025])))],
    ];
    const novo = new Document();
    const buf = novo.createBuffer();
    const cena = novo.createScene();
    for (const [k, , malhas] of pecas) {
      const posicoes: number[] = [];
      const normais: number[] = [];
      const indices: number[] = [];
      for (const m of malhas) {
        const base = posicoes.length / 3;
        const [pos, nor, ind] = m as unknown as [number[], number[], number[]];
        posicoes.push(...pos);
        normais.push(...nor);
        indices.push(...ind.map(i => i + base));
      }
      const prim = novo.createPrimitive()
        .setAttribute('POSITION', novo.createAccessor().setType('VEC3').setArray(new Float32Array(posicoes)).setBuffer(buf))
        .setAttribute('NORMAL', novo.createAccessor().setType('VEC3').setArray(new Float32Array(normais)).setBuffer(buf))
        .setIndices(novo.createAccessor().setType('SCALAR').setArray(new Uint16Array(indices)).setBuffer(buf));
      cena.addChild(novo.createNode(k).setMesh(novo.createMesh(k).addPrimitive(prim)));
    }
    await gravar(novo, 'tireoide.glb');
    const b = statSync(join(SAIDA, 'tireoide.glb')).size;
    camadas.orgaos.arquivos.push('tireoide.glb');
    camadas.orgaos.bytes += b;
    for (const [k, pt] of pecas)
      camadas.orgaos.partes.push({ k, pt, en: k === 'parathyroids' ? 'Parathyroid glands (schematic)' : 'Thyroid gland (schematic)', t: 'organ', g: k === 'parathyroids' ? 'parathyroid' : 'thyroid', cor: k === 'parathyroids' ? '#d9a441' : '#c8606a' });
    console.log(`tireoide esquemática ${(b / 1e3).toFixed(1)} kB · cricoide y=${cy.toFixed(3)} traqueia x=${tx.toFixed(3)} z=${tz.toFixed(3)} r=${rt.toFixed(3)}`);
  }

  // Corpo feminino (147 estruturas): é ele que traz útero, tubas, ovários, vagina e mamas. Uma camada por sistema.
  const base: { key: string; label: string; system: string; color?: string }[] = JSON.parse(readFileSync(join(pkg, 'catalog.json'), 'utf8'));
  const nomesFem = new Set((await io.read(join(pkg, 'models/anatomy-female.glb'))).getRoot().listNodes().filter(n => n.getMesh()).map(n => n.getName()));
  const SIS: Record<string, string> = { skin: 'pele', skeleton: 'esqueleto', muscles: 'musculos', organs: 'orgaos', vessels: 'vasos', nerves: 'nervos' };
  const feminino: Record<string, { arquivos: string[]; bytes: number; partes: object[] }> = {};
  for (const [sis, nome] of Object.entries(SIS)) {
    const chaves = base.filter(b => b.system === sis && nomesFem.has(b.key)).map(b => b.key);
    const arq = `fem-${nome}.glb`;
    const bytes = await extrair(chaves, arq, 'anatomy-female');
    feminino[nome] = { arquivos: [arq], bytes, partes: chaves.map(k => { const b = base.find(x => x.key === k)!; return { k, en: b.label, cor: b.color }; }) };
    console.log(`fem ${nome.padEnd(10)} ${String(chaves.length).padStart(3)} estruturas ${(bytes / 1e6).toFixed(2)} MB`);
  }

  for (const a of ['ATTRIBUTION.md', 'detail/ATTRIBUTION.md']) copyFileSync(join(pkg, a), join(SAIDA, a.replace('detail/', 'DETALHE-')));
  writeFileSync(CATALOGO, JSON.stringify({ origem: `${PACOTE}@${VERSAO}`, pasta: PASTA_WEB, camadas, feminino }) + '\n');
  console.log('ok →', SAIDA, CATALOGO);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});

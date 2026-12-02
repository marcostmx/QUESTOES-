/*
 * Otimiza os personagens realistas (gerados com o humanforge a partir do MakeHuman/MPFB2, CC0) para o app:
 *   npx tsx scripts/pessoas-otimizar.ts <pasta-com-glb-exportados> public/pessoas/v1
 *
 * - tira dentes e língua (não aparecem no jogo);
 * - mantém só as expressões usadas (piscar, abrir a boca, franzir a testa de dor, sorrir);
 * - texturas em WebP (no máximo 1024 px; cabelo 512 px);
 * - geometria comprimida com meshopt (EXT_meshopt_compression) sobre a quantização.
 */
import { readdirSync, mkdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, dedup, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const MANTER = ['eyeBlinkLeft', 'eyeBlinkRight', 'jawOpen', 'browDownLeft', 'browDownRight', 'browInnerUp', 'mouthSmileLeft', 'mouthSmileRight'];
const FORA = /^(teeth|tongue)-/;

function enxugarExpressoes(doc: Document) {
  for (const mesh of doc.getRoot().listMeshes()) {
    const nomes = ((mesh.getExtras() as { targetNames?: string[] }).targetNames ?? []);
    if (!nomes.length) continue;
    const ficar = nomes.map((n, i) => (MANTER.includes(n) ? i : -1)).filter(i => i >= 0);
    for (const prim of mesh.listPrimitives()) {
      const alvos = prim.listTargets();
      alvos.forEach((t, i) => {
        if (!ficar.includes(i)) {
          prim.removeTarget(t);
          t.dispose();
        }
      });
    }
    const w = mesh.getWeights();
    mesh.setWeights(ficar.map(i => w[i] ?? 0));
    mesh.setExtras({ ...mesh.getExtras(), targetNames: ficar.map(i => nomes[i]) });
  }
}

async function main() {
  const [entrada, saida] = process.argv.slice(2);
  mkdirSync(saida, { recursive: true });
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  for (const f of readdirSync(entrada).filter(x => x.endsWith('.glb'))) {
    const doc = await io.read(join(entrada, f));
    for (const n of doc.getRoot().listNodes()) if (FORA.test(n.getName())) n.dispose();
    enxugarExpressoes(doc);
    // cabelo e cílios: 512 px bastam; o resto, até 1024
    for (const t of doc.getRoot().listTextures()) {
      const usado = doc.getRoot().listMaterials().find(m => [m.getBaseColorTexture(), m.getNormalTexture()].includes(t));
      const no = doc.getRoot().listNodes().find(n => n.getMesh()?.listPrimitives().some(p => p.getMaterial() === usado));
      if (no && /^(hair|eyelashes|eyebrows)-/.test(no.getName())) t.setExtras({ max: 512 });
    }
    await doc.transform(prune(), dedup());
    await doc.transform(
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82, slots: /.*/ }),
    );
    for (const t of doc.getRoot().listTextures()) {
      if ((t.getExtras() as { max?: number }).max === 512) {
        const img = await sharp(Buffer.from(t.getImage()!)).resize(512, 512, { fit: 'inside' }).webp({ quality: 82 }).toBuffer();
        t.setImage(new Uint8Array(img));
      }
    }
    // olhos: o "brown" do MakeHuman é avermelhado; deixa a íris num castanho natural
    for (const n of doc.getRoot().listNodes()) {
      if (!/^eyes-/.test(n.getName())) continue;
      const t = n.getMesh()?.listPrimitives()[0]?.getMaterial()?.getBaseColorTexture();
      if (!t) continue;
      const img = await sharp(Buffer.from(t.getImage()!)).modulate({ saturation: 0.55, brightness: 0.82, hue: 14 }).webp({ quality: 85 }).toBuffer();
      t.setImage(new Uint8Array(img));
    }
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    const destino = join(saida, basename(f));
    await io.write(destino, doc);
    console.log(f.padEnd(18), (statSync(join(entrada, f)).size / 1e6).toFixed(2), '→', (statSync(destino).size / 1e6).toFixed(2), 'MB');
  }
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});

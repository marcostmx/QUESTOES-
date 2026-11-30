/**
 * Gera src/data/revisao.json: data da última revisão de cada banco de questões e das estações de OSCE,
 * a partir do histórico do git (último commit que mexeu no arquivo). Rode depois de alterar conteúdo:
 *   npm run datas-revisao
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..');
const data = (arq: string) => execFileSync('git', ['log', '-1', '--format=%cs', '--', arq], { cwd: raiz, encoding: 'utf8' }).trim();
const out: Record<string, Record<string, string>> = {};
for (const exam of readdirSync(join(raiz, 'src/data/questions'))) {
  out[exam] = {};
  for (const f of readdirSync(join(raiz, 'src/data/questions', exam)).filter(f => f.endsWith('.json')).sort()) {
    const d = data(`src/data/questions/${exam}/${f}`);
    if (d) out[exam][f.replace(/\.json$/, '')] = d;
  }
}
out.osce = { estacoes: data('src/data/osce/stations.json'), anamnese: data('src/data/osce/anamnese.json') };
writeFileSync(join(raiz, 'src/data/revisao.json'), JSON.stringify(out, null, 2) + '\n');
console.log(out);

/* Texto da questão para leitura em voz alta ("Ouvir questão"). */
import { optionLabel, type Question } from '../../data/schema';

/** tabela markdown → frases ("Expostos: Doentes 120, Sadios 880") */
function tabelaFalada(linhas: string[]): string {
  const cel = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const dados = linhas.filter(l => !/^\s*\|?\s*:?-{3,}/.test(l)).map(cel);
  const [cab, ...corpo] = dados;
  if (!cab) return '';
  return corpo.map(r => `${r[0] || ''}: ${r.slice(1).map((v, k) => `${cab[k + 1] ?? ''} ${v}`.trim()).join(', ')}`).join('. ');
}

/** texto da questão para leitura em voz alta (sem marcação) */
export function textoFalado(q: Question): string {
  const limpa = (t: string) => {
    const out: string[] = [];
    let tab: string[] = [];
    for (const l of t.split('\n')) {
      if (/^\s*\|/.test(l)) { tab.push(l); continue; }
      if (tab.length) { out.push(tabelaFalada(tab) + '.'); tab = []; }
      out.push(l);
    }
    if (tab.length) out.push(tabelaFalada(tab) + '.');
    return out
      .join(' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/[*_#>`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  };
  const partes = [limpa(q.stem)];
  if (q.options?.length) q.options.forEach((o, i) => partes.push(`Alternativa ${optionLabel(q, i)}: ${limpa(o)}`));
  if (q.statements?.length) q.statements.forEach((st, i) => partes.push(`Item ${i + 1}: ${limpa(st)}`));
  return partes.join('. ');
}

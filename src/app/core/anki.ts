/**
 * Exportação para o Anki: arquivo de texto (separado por tabulação, com HTML) que o Anki importa direto
 * em "Arquivo → Importar". Cabeçalho define separador, baralho, tipo de nota e a coluna de etiquetas.
 */
import type { Question } from '../../data/schema';
import { optionLabel } from '../../data/schema';
import { respostaCerta, type Cartao } from './flashcards';

export interface NotaAnki { frente: string; verso: string; etiquetas: string[] }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** texto do banco → HTML simples: escapa, negrito com **…**, quebras de linha */
const html = (s: string) =>
  esc(s.replace(/<[^>]+>/g, ' '))
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\r?\n/g, '<br>');
const etiqueta = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9:]+/g, '_').replace(/^_+|_+$/g, '');

export function notaDeQuestao(q: Question, materia: string, link: string): NotaAnki {
  const partes = [`<div style="font-size:12px;opacity:.6">${esc(materia)}${q.topic ? ' · ' + esc(q.topic) : ''}</div>`, `<p>${html(q.stem)}</p>`];
  if (q.image) partes.push(`<p><i>(questão com imagem: <a href="${link}">abrir no Estudo PR</a>)</i></p>`);
  if (q.format === 'tf' && q.statements) partes.push('<ol>' + q.statements.map(s => `<li>${html(s)}</li>`).join('') + '</ol>');
  else if (q.options?.length) partes.push(q.options.map((o, i) => `${esc(optionLabel(q, i))}) ${html(o)}`).join('<br>'));
  const certa = respostaCerta(q);
  const verso = [certa && `<p><b>${html(certa)}</b></p>`, q.explanation && `<p>${html(q.explanation)}</p>`].filter(Boolean).join('');
  return { frente: partes.join(''), verso: verso || '<p>(sem gabarito em texto)</p>', etiquetas: ['EstudoPR', 'questao', etiqueta(materia), q.topic ? etiqueta(q.topic) : ''].filter(Boolean) };
}

export function notaDeCartao(c: Cartao): NotaAnki {
  return {
    frente: `<div style="font-size:12px;opacity:.6">${esc(c.titulo)}</div><p>${html(c.frente)}</p>`,
    verso: `<p><b>${html(c.verso)}</b></p>${c.extra ? `<p>${html(c.extra)}</p>` : ''}`,
    etiquetas: ['EstudoPR', c.origem, etiqueta(c.titulo.split('·')[0].trim())].filter(Boolean),
  };
}

/** campo com tabulação, quebra de linha ou aspas vai entre aspas, com aspas dobradas */
const campo = (s: string) => {
  const t = s.replace(/\t/g, ' ');
  return /[\n\r"]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

export function arquivoAnki(notas: NotaAnki[], baralho = 'Estudo PR') {
  const cab = ['#separator:tab', '#html:true', '#notetype:Basic', `#deck:${baralho}`, '#tags column:3'];
  return cab.concat(notas.map(n => [campo(n.frente), campo(n.verso), n.etiquetas.join(' ')].join('\t'))).join('\n') + '\n';
}

export function baixarAnki(notas: NotaAnki[], nome: string, baralho?: string) {
  const blob = new Blob([arquivoAnki(notas, baralho)], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/**
 * Texto e voz do paciente (compartilhado entre o app e o servidor).
 * O app pede o áudio em /api/voz; o servidor só sintetiza textos que saem destas funções
 * (lista permitida), para a rota não virar um sintetizador aberto.
 */

export type Sexo = 'M' | 'F';

/** Frase do roteiro quando o caso não traz a informação (narração, não fala do paciente). */
export const NAO_SEI_ROTEIRO = 'Sem informação no caso — o paciente não sabe informar.';
export const NAO_SEI_FALADO = 'Isso eu não sei dizer, doutor.';

/** Falas fixas do simulador (além das do roteiro de cada caso). */
export const FALAS_FIXAS = ['Certo, vou ficar em pé.', 'Pronto, sentei.', 'Assim está bom?', 'Ai! Aí dói, doutor(a)!', 'Não sei dizer, doutor(a).'];

/**
 * Como o paciente diz o texto: concorda o gênero do próprio paciente ("obrigado(a)" → "obrigada"),
 * chama o aluno de "doutor", tira anotações entre parênteses e troca a narração de "sem informação".
 */
export function textoFalado(texto: string, sexo: Sexo): string {
  let t = (texto ?? '').trim();
  if (!t) return '';
  if (t === NAO_SEI_ROTEIRO) return NAO_SEI_FALADO;
  t = t
    .replace(/\bdoutor\(a\)/gi, m => (m[0] === 'D' ? 'Doutor' : 'doutor'))
    .replace(/\b([A-Za-zÀ-ÿ]+?)o\(a\)/g, (_, raiz: string) => raiz + (sexo === 'F' ? 'a' : 'o'))
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return t;
}

/** Vozes neurais (Google Chirp 3 HD, pt-BR) por sexo e faixa etária. */
const VOZES_POR_FAIXA: Record<Sexo, { idoso: string[]; adulto: string[]; jovem: string[] }> = {
  M: { idoso: ['Algenib', 'Charon'], adulto: ['Iapetus', 'Orus', 'Umbriel', 'Achird'], jovem: ['Puck', 'Achird'] },
  F: { idoso: ['Gacrux', 'Vindemiatrix'], adulto: ['Sulafat', 'Kore', 'Achernar', 'Aoede'], jovem: ['Leda', 'Zephyr'] },
};
export const VOZES = new Set(Object.values(VOZES_POR_FAIXA).flatMap(f => [...f.idoso, ...f.adulto, ...f.jovem]));
export const RITMOS = new Set(['1', '0.92']);

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** Voz e ritmo do paciente: fixos para o mesmo caso, variados entre casos. */
export function vozDoPaciente(chave: string, sexo: Sexo, idade: number): { voz: string; ritmo: string } {
  const f = VOZES_POR_FAIXA[sexo === 'F' ? 'F' : 'M'];
  const lista = idade >= 65 ? f.idoso : idade < 25 ? f.jovem : f.adulto;
  return { voz: lista[hash(chave) % lista.length], ritmo: idade >= 70 ? '0.92' : '1' };
}

export const urlVoz = (texto: string, voz: string, ritmo: string) =>
  `/api/voz?v=${encodeURIComponent(voz)}&r=${ritmo}&t=${encodeURIComponent(texto)}`;

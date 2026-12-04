/**
 * OSCE conduzido pela fala: transforma o que o aluno diz em ações da estação.
 * Uma frase pode ter várias ações ("Boa tarde, meu nome é Ana, vou examinar o seu abdome, tudo bem?"
 * → apresentar-se, explicar e pedir consentimento). Frases que descrevem achados ou hipóteses viram
 * resposta ao comando, e não repetem a manobra.
 */
import type { Abertura, Pergunta } from './engine';
import type { Manobra, Postura } from './maneuvers';

export type Intencao =
  | { tipo: 'higiene' }
  | { tipo: 'abertura'; k: Exclude<Abertura, 'higiene'> }
  | { tipo: 'agradecer' }
  | { tipo: 'postura'; p: Postura }
  | { tipo: 'manobra'; id: string }
  | { tipo: 'pergunta'; id: string }
  | { tipo: 'resposta'; comando: number | null; texto: string };

/** minúsculas, sem acentos e sem pontuação */
export const normalizar = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

const ABERTURA: [Exclude<Abertura, 'higiene'>, RegExp][] = [
  ['apresentar', /\b(meu nome e|me chamo|eu sou (o|a) |sou (o|a) (doutor|doutora|estudante|academic|interno|interna|medic)|sou estudante|sou academic|sou interno|sou interna)/],
  ['explicar', /\b(vou (te |lhe |o |a )?(examinar|fazer (o|um|seu) exame|avaliar|realizar (o|um) exame)|vou explicar|o exame (vai|consiste|e simples)|vou fazer o exame)/],
  ['consentimento', /\b(posso (te |lhe |o |a )?(examinar|comecar|fazer)|tudo bem (se eu|com o senhor|com a senhora|\?|$)|tudo bem$|o senhor permite|a senhora permite|voce permite|me autoriza|autoriza|tenho (a sua )?permissao|com sua permissao|posso\??$)/],
  ['privacidade', /\b(cortina|privacidade|fechar a porta|vou (te |lhe )?cobrir|lencol|expor (so|apenas)|so o necessario)/],
  ['dor', /\b((sente|esta sentindo|tem|esta com) (alguma |algum )?dor|algum lugar (que )?doi|doi (em )?algum|tem algum lugar|alguma dor|sente dor)/],
];
const HIGIENE = /\b((higieniz|lav)\w* (as |minhas )?maos|alcool (em )?gel|vou higienizar|higienizacao|lavar as maos)/;
const AGRADECER = /\b(obrigad[oa]|agrade[cs]|terminamos|acabamos|encerr\w* (o )?exame|finaliz\w* (o )?exame)/;

const POSTURA: [Postura, RegExp][] = [
  ['lat-e', /(lado esquerdo|decubito lateral esquerdo|lateral esquerd|vir\w* para (a )?esquerda)/],
  ['lat-d', /(lado direito|decubito lateral direito|lateral direit|vir\w* para (a )?direita)/],
  ['semi', /(cabeceira|semi ?sentad|recostad|reclinad|30 graus|45 graus|semi ?fowler)/],
  ['pe', /\b((fique|ficar|fica|levant\w*|ponha se|coloque se) (de |em )?pe|em pe\b)/],
  ['sentado', /\b(sent(e|a) se|sente|sentad|sentar|beira da maca)/],
  ['dorsal', /\b(deit(e|ar|a|ado|ada)|decubito dorsal|barriga para cima|de costas na maca|reto na maca)/],
];

/** frase que descreve achado/hipótese (é resposta, não pedido de manobra) */
const DECLARA = /\b(positivo|negativo|normal|alterad|presente|ausente|achado|hipotese|diagnostico|sugere|sugestivo|compativel|indica|significa|caracteriza|porque|pois|devido|conduta|eu pediria|solicitaria)/;
const VERBO = /\b(vou|irei|agora|faco|farei|realizo|realizar|pesquis|test|avali|examin|palp|percut|auscult|inspecion|fazer|verificar|procurar|medir|aferir|observar|olhar|demonstr)/;
const COMANDO = /\bcomando (\d|um|dois|tres|quatro|cinco|seis)\b/;
const NUM: Record<string, number> = { um: 1, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6 };
const PARADA = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'o', 'a', 'os', 'as', 'em', 'no', 'na', 'com', 'para', 'por', 'sinal', 'manobra', 'pesquisa', 'exame', 'avaliacao', 'teste', 'prova', 'fase', 'linha', 'lado']);
const tokens = (s: string) => normalizar(s).split(' ').filter(w => w.length >= 4 && !PARADA.has(w));

export interface Contexto { manobras: Manobra[]; perguntas: Pergunta[]; comandosVerbais: number[] }

/** manobras citadas: pelo padrão do motor (rx) ou pelas palavras distintivas do nome (peso inverso à frequência) */
export function manobrasCitadas(texto: string, manobras: Manobra[]): string[] {
  const n = normalizar(texto);
  const achou = new Set<string>();
  for (const m of manobras) if (m.rx && (m.rx.test(texto) || m.rx.test(n))) achou.add(m.id);
  const df = new Map<string, number>();
  const toks = new Map(manobras.map(m => [m.id, [...new Set(tokens(m.nome))]]));
  for (const ts of toks.values()) for (const t of ts) df.set(t, (df.get(t) ?? 0) + 1);
  // "foco mitral/tricúspide/aórtico/pulmonar" são focos de ausculta cardíaca: onde o roteiro não tem
  // manobras por foco (só "ausculta do precórdio"), "foco pulmonar" não pode virar ausculta dos pulmões
  const porFoco = [...toks.values()].some(ts => ts.includes('foco'));
  const falado = porFoco ? n : n.replace(/\bfocos? (mitral|tricuspide|aortico|pulmonar)\b/g, 'precordio');
  const palavras = new Set(falado.split(' '));
  const prefixo = (t: string) => [...palavras].some(p => p.length >= 4 && (p === t || (t.length >= 6 && p.startsWith(t.slice(0, 6)))));
  let melhor: { id: string; s: number; frac: number } | null = null;
  let segundo = 0;
  for (const m of manobras) {
    const ts = toks.get(m.id)!;
    if (!ts.length) continue;
    const hit = ts.filter(prefixo);
    const s = hit.reduce((a, t) => a + 1 / (df.get(t) ?? 1), 0);
    const frac = hit.length / ts.length;
    if (!melhor || s > melhor.s || (s === melhor.s && frac > melhor.frac)) {
      segundo = melhor?.s ?? 0;
      melhor = { id: m.id, s, frac };
    } else if (s > segundo) segundo = s;
  }
  if (melhor && melhor.s >= 0.5 && melhor.s > segundo) achou.add(melhor.id);
  return [...achou].slice(0, 3);
}

const PERGUNTAS: [RegExp, RegExp][] = [
  [/^queixa$/, /\b(o que (te |lhe |o |a )?traz|qual (e )?(a )?(sua )?queixa|o que (o senhor|a senhora|voce) (esta )?sent|o que aconteceu|em que posso ajudar)/],
  [/^historia$/, /\b(quando comecou|desde quando|me conte|me fale|como e (a|essa) dor|piora|melhora|como comecou)/],
  [/^nega$/, /\b(febre|vomit|trauma|outra coisa|mais algum sintoma)/],
  [/^antecedentes$/, /\b(doenca|cirurgia|operou|operado|pressao alta|diabet|problema de saude)/],
  [/^medicacoes$/, /\b(remedio|medicament|medicacao|toma algum)/],
  [/^habitos$/, /\b(fuma|bebe|alcool|cigarro|trabalh|drogas?)/],
];

export function perguntaCitada(texto: string, perguntas: Pergunta[]): string | null {
  const n = normalizar(texto);
  for (const [id, rx] of PERGUNTAS) {
    const p = perguntas.find(q => id.test(q.id));
    if (p && rx.test(n)) return p.id;
  }
  // perguntas por tema (falas do caso)
  let melhor: { id: string; s: number } | null = null;
  for (const p of perguntas) {
    const ts = tokens(p.pergunta.replace(/^Perguntar sobre /i, ''));
    const s = ts.filter(t => n.includes(t.slice(0, 6))).length;
    if (s && (!melhor || s > melhor.s)) melhor = { id: p.id, s };
  }
  return melhor?.id ?? null;
}

/** interpreta uma fala do aluno */
export function interpretar(texto: string, ctx: Contexto): Intencao[] {
  const n = normalizar(texto);
  if (!n) return [];
  const out: Intencao[] = [];
  const cmd = n.match(COMANDO);
  const declara = DECLARA.test(n) || !!cmd;
  if (HIGIENE.test(n)) out.push({ tipo: 'higiene' });
  for (const [k, rx] of ABERTURA) if (rx.test(n)) out.push({ tipo: 'abertura', k });
  if (AGRADECER.test(n)) out.push({ tipo: 'agradecer' });
  if (!declara) {
    const pedeAcao = VERBO.test(n) || n.split(' ').length <= 6;
    for (const [p, rx] of POSTURA) if (rx.test(n) && /\b(vou|pode|poderia|por favor|fique|fica|deit|sent|vir|levant|coloque|ponha|decubito)/.test(n)) {
      out.push({ tipo: 'postura', p });
      break;
    }
    if (pedeAcao) for (const id of manobrasCitadas(texto, ctx.manobras)) out.push({ tipo: 'manobra', id });
    const q = /\?|^(o |a )?(senhor|senhora|voce)|\b(tem|toma|usa|fuma|bebe|sente|teve|quando|como|qual|o que)\b/.test(n) ? perguntaCitada(texto, ctx.perguntas) : null;
    if (q && !out.some(i => i.tipo === 'abertura' && i.k === 'dor')) out.push({ tipo: 'pergunta', id: q });
  }
  // o que não virou ação (ou descreve achado) entra como resposta ao comando
  if (declara || !out.length) {
    const num = cmd ? (NUM[cmd[1]] ?? Number(cmd[1])) - 1 : null;
    const comando = num != null && num >= 0 ? num : (ctx.comandosVerbais[0] ?? null);
    if (comando != null) out.push({ tipo: 'resposta', comando, texto: texto.replace(/comando (\d|um|dois|tr[eê]s|quatro|cinco|seis)[:,]?\s*/i, '').trim() });
  }
  return out;
}

import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  casoDoNumero, dataDoNumero, jogar, MAX_PALPITES, numeroDoDia, ordemDoCiclo, pistasDe, placar, quadrados, sugerir, textoCompartilhar,
  type EstacaoBase, type GrupoDiag, type Partida,
} from './casoDoDia';

const raiz = path.join(__dirname, '../../data/osce');
const grupos = JSON.parse(fs.readFileSync(path.join(raiz, 'caso-do-dia.json'), 'utf8')) as GrupoDiag[];
const estacoes = new Map((JSON.parse(fs.readFileSync(path.join(raiz, 'stations.json'), 'utf8')) as EstacaoBase[]).map(e => [e.id, e]));

describe('caso do dia', () => {
  it('só usa estações existentes dos materiais (nunca JOGO-) e sem repetir estação', () => {
    const ids = grupos.flatMap(g => g.ids);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(estacoes.has(id), id).toBe(true);
      expect(id.startsWith('JOGO')).toBe(false);
    }
  });
  it('numera os dias a partir de 01/12/2026', () => {
    expect(numeroDoDia('2026-12-01')).toBe(1);
    expect(numeroDoDia('2027-01-01')).toBe(32);
    expect(dataDoNumero(32)).toBe('2027-01-01');
  });
  it('cada ciclo passa por todas as estações sem repetir diagnóstico em dias seguidos', () => {
    const total = grupos.reduce((s, g) => s + g.ids.length, 0);
    for (const ciclo of [0, 1, 2]) {
      const o = ordemDoCiclo(grupos, ciclo);
      expect(new Set(o.map(x => x.id)).size).toBe(total);
      for (let i = 1; i < o.length; i++) expect(o[i].diag).not.toBe(o[i - 1].diag);
    }
  });
  it('todo caso tem pistas, justificativa do gabarito e a resposta entre as opções', () => {
    const total = grupos.reduce((s, g) => s + g.ids.length, 0);
    for (let n = 1; n <= total; n++) {
      const c = casoDoNumero(n, grupos, estacoes)!;
      expect(c.pistas.length).toBeGreaterThanOrEqual(3);
      expect(c.pistas.length).toBeLessThanOrEqual(MAX_PALPITES);
      expect(c.justificativa, c.estacao).not.toBe('');
      // cada item do gabarito termina em ponto, sem frases emendadas ("...Adamkiewicz Flacidez...")
      expect(c.justificativa, c.estacao).toMatch(/[.!?]$/);
      expect(c.justificativa, c.estacao).not.toMatch(/[a-zà-ú0-9)] (?=[A-ZÁÉÍÓÚ][a-zà-ú])(?!Graham|Steell|Levine|Babinski|Romberg|Parkinson|Lasègue|Weber|Wallenberg|Brown|Adamkiewicz|Quincke|Argyll|Lewy|Broca)/);
      expect(c.opcoes.some(o => o.diag === c.resposta)).toBe(true);
      // as pistas não trazem instruções ao aluno
      for (const p of c.pistas) expect(p, c.estacao).not.toMatch(/\bvocê\b|sua tarefa|o objetivo|avaliador solicita|a estação (exige|busca)|equipe deseja|examinador propõe/i);
      // "Sr. Fulano" não vira uma pista só com "Sr."
      for (const p of c.pistas) expect(p, c.estacao).not.toMatch(/^(Sra?|Dra?)\.$/);
    }
  });
  it('as pistas não entregam a causa: o "contexto de possível deficiência de B12" da NEURO-35 fica fora, mas o achado fica', () => {
    const e = estacoes.get('NEURO-35')!;
    expect(e.achados).toMatch(/contexto de possível deficiência de vitamina B12/); // a estação do OSCE continua igual
    const pistas = pistasDe(e);
    for (const p of pistas) expect(p).not.toMatch(/B12|defici[eê]ncia|contexto/i);
    expect(pistas.join(' ')).toMatch(/Espasticidade, hiper-reflexia e Babinski/);
    for (const g of grupos) for (const id of g.ids) for (const p of pistasDe(estacoes.get(id)!)) expect(p, id).not.toMatch(/\bcontexto de\b/i);
  });
  it('a última pista é o sistema', () => {
    const e = estacoes.get('CV-03')!;
    expect(pistasDe(e).at(-1)).toBe('Sistema: Cardiovascular.');
  });
  it('sugere pelo início das palavras, sem acento e sem os já tentados', () => {
    const op = [{ diag: 'Estenose aórtica' }, { diag: 'Estenose mitral' }, { diag: 'Insuficiência aórtica' }];
    expect(sugerir('aort', op).map(o => o.diag)).toEqual(['Estenose aórtica', 'Insuficiência aórtica']);
    expect(sugerir('est mit', op).map(o => o.diag)).toEqual(['Estenose mitral']);
    expect(sugerir('aort', op, ['Estenose aórtica']).map(o => o.diag)).toEqual(['Insuficiência aórtica']);
    expect(sugerir('', op)).toEqual([]);
  });
  it('joga, colore os quadrados e monta o texto para compartilhar', () => {
    const caso = { numero: 7, resposta: 'Estenose aórtica', sistema: 'cardiovascular', opcoes: [
      { diag: 'Estenose aórtica', sistema: 'cardiovascular' }, { diag: 'Estenose mitral', sistema: 'cardiovascular' }, { diag: 'Pleurite', sistema: 'respiratorio' }] };
    let p: Partida = { palpites: [] };
    p = jogar(p, { diag: 'Pleurite' }, caso.resposta);
    p = jogar(p, { pulou: true }, caso.resposta);
    p = jogar(p, { diag: 'Estenose mitral' }, caso.resposta);
    expect(p.fim).toBeUndefined();
    p = jogar(p, { diag: 'Estenose aórtica' }, caso.resposta);
    expect(p.fim).toBe('ganhou');
    expect(jogar(p, { diag: 'Pleurite' }, caso.resposta)).toBe(p);
    expect(quadrados(p, caso)).toBe('🟥⬛🟨🟩');
    expect(textoCompartilhar(p, caso, 'https://x/#/caso-do-dia')).toBe('Caso do Dia #7 · Bulha\n🩺 🟥⬛🟨🟩 4/6\nhttps://x/#/caso-do-dia');
    let q: Partida = { palpites: [] };
    for (let i = 0; i < MAX_PALPITES; i++) q = jogar(q, { pulou: true }, caso.resposta);
    expect(q.fim).toBe('perdeu');
  });
  it('placar: sequência de dias seguidos, quebra com derrota ou dia perdido', () => {
    const g = (n: number): Partida => ({ palpites: Array(n).fill({ pulou: true }), fim: 'ganhou' });
    const perdeu: Partida = { palpites: [], fim: 'perdeu' };
    const ps = { '2026-12-01': g(2), '2026-12-02': g(3), '2026-12-03': perdeu, '2026-12-04': g(1), '2026-12-05': g(1) };
    const s = placar(ps, '2026-12-05');
    expect(s).toMatchObject({ jogos: 5, vitorias: 4, sequencia: 2, melhor: 2 });
    expect(s.distribuicao.slice(0, 3)).toEqual([2, 1, 1]);
    expect(placar(ps, '2026-12-06').sequencia).toBe(2); // ainda pode jogar hoje
    expect(placar(ps, '2026-12-07').sequencia).toBe(0); // pulou um dia
    expect(placar({ '2026-12-01': g(1), '2026-12-03': g(1) }, '2026-12-03').sequencia).toBe(1);
  });
});

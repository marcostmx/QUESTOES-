import { describe, expect, it } from 'vitest';
import type { Question } from '../../data/schema';
import { escolherQuestoes, golpe, maestria, missoesDoDia, NIVEIS, novaBatalha } from './rpg';

const q = (id: string, format = 'mcq') => ({ id, format, subject: 'farmacologia' }) as unknown as Question;

describe('Jornada do Residente', () => {
  it('maestria sobe com questões distintas acertadas', () => {
    const qs = Array.from({ length: 40 }, (_, i) => q(`q${i}`));
    expect(maestria(qs, {}).nivel).toBe(1);
    const est = Object.fromEntries(qs.slice(0, 16).map(x => [x.id, { attempts: 1, correctCount: 1, updatedAt: 0 }]));
    const m = maestria(qs, est);
    expect(m.nivel).toBe(3);
    expect(m.prox).toBe(30);
  });
  it('batalha: acertos tiram vida, 3º seguido é crítico, erros custam coração', () => {
    let b = novaBatalha(NIVEIS[0], 50);
    expect(b.vidaMax).toBe(60);
    b = golpe(b, 'correct');
    b = golpe(b, 'correct');
    b = golpe(b, 'correct');
    expect(b.ultimo?.critico).toBe(true);
    expect(b.vida).toBe(60 - 40);
    b = golpe(b, 'wrong');
    expect(b.coracoes).toBe(2);
    expect(b.combo).toBe(0);
    b = golpe(golpe(b, 'correct'), 'correct');
    expect(b.fim).toBe('vitoria');
  });
  it('derrota sem corações ou sem questões', () => {
    let b = novaBatalha(NIVEIS[0], 50);
    for (let i = 0; i < 3; i++) b = golpe(b, 'wrong');
    expect(b.fim).toBe('derrota');
    let c = novaBatalha(NIVEIS[0], 4);
    expect(c.total).toBe(4);
    for (let i = 0; i < 4; i++) c = golpe(c, 'partial');
    expect(c.fim).toBe('derrota'); // vida 40; 4 parciais tiram só 20
    expect(c.vida).toBe(20);
  });
  it('sorteio prioriza erradas e não feitas; ignora abertas', () => {
    const pool = [q('a'), q('b'), q('c'), q('d', 'open')];
    const est = { a: { attempts: 1, correctCount: 1, lastResult: 'correct' as const, updatedAt: 0 }, b: { attempts: 1, correctCount: 0, lastResult: 'wrong' as const, updatedAt: 0 } };
    const r = escolherQuestoes(pool, est, 2, () => 0);
    expect(r.map(x => x.id).sort()).toEqual(['b', 'c']);
  });
  it('missões do dia são fixas para a data', () => {
    const ms = [{ id: 'farmacologia' as const, nome: 'Farmacologia' }, { id: 'propedeutica' as const, nome: 'Propedêutica' }];
    expect(missoesDoDia('2026-11-29', ms)).toEqual(missoesDoDia('2026-11-29', ms));
    expect(missoesDoDia('2026-11-29', ms)).toHaveLength(3);
  });
});

import { creditos, inventario, mesclarRpg, normalizarRpg, vazioRpg } from './rpg';
describe('Jornada sincronizada', () => {
  it('mescla dois aparelhos sem perder nem duplicar', () => {
    const a = { ...vazioRpg(), ganhos: [{ motivo: 'm1', v: 40, data: 1 }], compras: [{ item: 'dica' as const, v: 30, data: 2 }], vitorias: [{ materia: 'farmacologia' as const, nivel: 1, data: 3, acertos: 6, total: 7 }], resgatadas: ['d:x'] };
    const b = { ...vazioRpg(), ganhos: [{ motivo: 'm1', v: 40, data: 1 }, { motivo: 'm2', v: 80, data: 5 }], usos: [{ item: 'cafe' as const, data: 6 }], resgatadas: ['d:y'], batalhas: 4 };
    const m = mesclarRpg(a, b);
    expect(creditos(m)).toBe(40 + 80 - 30);
    expect(inventario(m)).toEqual({ dica: 2, cafe: 0, escudo: 1 });
    expect(m.vitorias).toHaveLength(1);
    expect(m.resgatadas.sort()).toEqual(['d:x', 'd:y']);
    expect(m.batalhas).toBe(4);
    expect(mesclarRpg(m, m)).toEqual(m);
  });
  it('aceita o formato antigo', () => {
    const e = normalizarRpg({ ganhos: [{ motivo: 'x', v: 100, data: 1 }], gastos: 30, inventario: { dica: 2, cafe: 1 } });
    expect(creditos(e)).toBe(70);
    expect('gastos' in e).toBe(false);
  });
});

import { GUARDA_ROUPA } from './rpg';
describe('guarda-roupa', () => {
  it('itens liberados por conquistas', () => {
    const livres = (e: Parameters<(typeof GUARDA_ROUPA)[number]['libera']>[0]) => GUARDA_ROUPA.filter(i => i.libera(e)).map(i => i.id);
    const base = { ...vazioRpg() };
    expect(livres({ e: base, maxMaestria: 1 })).toEqual(['jaleco-branco', 'esteto-preto', 'extra-nenhum']);
    const comChoque = { ...vazioRpg(), vitorias: [{ materia: 'bases-cirurgicas' as const, nivel: 3, data: 1, acertos: 11, total: 13, tipo: 'chefe' as const }] };
    expect(livres({ e: comChoque, maxMaestria: 10 })).toEqual(expect.arrayContaining(['jaleco-azul', 'jaleco-verde', 'extra-touca', 'esteto-dourado']));
  });
  it('mescla do visual: o mais recente vence', () => {
    const a = { ...vazioRpg(), visual: { jaleco: 'jaleco-azul', esteto: 'esteto-preto', extra: 'extra-nenhum', data: 5 } };
    const b = { ...vazioRpg(), visual: { jaleco: 'jaleco-verde', esteto: 'esteto-preto', extra: 'extra-nenhum', data: 9 } };
    expect(mesclarRpg(a, b).visual?.jaleco).toBe('jaleco-verde');
  });
});

import { diasAtivosNaSemana, escolherEstacoes, estadoBatalhaOsce, premioBau, semanaDe } from './rpg';
import { carreira } from './career';
describe('escudo de plantão e baú da semana', () => {
  it('escudo cobre o dia e mantém a sequência', () => {
    const days = { '2026-11-27': { answered: 5, correct: 3 }, '2026-11-29': { answered: 4, correct: 2 } };
    const base = { days, osce: [], exams: [], today: '2026-11-29' };
    expect(carreira(base).totais.sequencia).toBe(1);
    expect(carreira({ ...base, cobertos: ['2026-11-28'] }).totais.sequencia).toBe(3);
  });
  it('baú: prêmio fixo por semana e contagem de dias ativos', () => {
    expect(premioBau('2026-11-23')).toEqual(premioBau('2026-11-23'));
    expect(premioBau('2026-11-23').creditos).toBeGreaterThanOrEqual(50);
    expect(semanaDe(new Date('2026-11-29T15:00:00').getTime())).toBe('2026-11-23');
    const ativos = new Set(['2026-11-23', '2026-11-24', '2026-11-26', '2026-11-29', '2026-11-30']);
    expect(diasAtivosNaSemana('2026-11-29', d => ativos.has(d))).toBe(4);
  });
  it('mescla de dias cobertos e baús', () => {
    const m = mesclarRpg({ ...vazioRpg(), cobertos: ['a'], baus: ['s1'] }, { ...vazioRpg(), cobertos: ['b', 'a'], baus: ['s2'] });
    expect(m.cobertos).toEqual(['a', 'b']);
    expect(m.baus).toEqual(['s1', 's2']);
  });
});

describe('chefe de OSCE', () => {
  const b = { sistema: 'abdome' as const, inicio: 1000, ids: ['A', 'B', 'C'] };
  it('soma a primeira tentativa de cada estação depois do início', () => {
    const h = [
      { id: 'A', date: 500, nota: 100, pendentes: 0 }, // antes do início: não conta
      { id: 'A', date: 1100, nota: 80, pendentes: 0 },
      { id: 'A', date: 1200, nota: 100, pendentes: 0 }, // refazer não conta
      { id: 'B', date: 1300, nota: 60, pendentes: 0 },
    ];
    const e = estadoBatalhaOsce(b, h);
    expect(e.dano).toBe(140);
    expect(e.vida).toBe(70);
    expect(e.fim).toBeNull();
  });
  it('vence com média ≥ 70 e perde abaixo', () => {
    const base = [{ id: 'A', date: 1100, nota: 80, pendentes: 0 }, { id: 'B', date: 1200, nota: 70, pendentes: 0 }];
    expect(estadoBatalhaOsce(b, [...base, { id: 'C', date: 1300, nota: 60, pendentes: 0 }]).fim).toBe('vitoria');
    expect(estadoBatalhaOsce(b, [...base, { id: 'C', date: 1300, nota: 50, pendentes: 0 }]).fim).toBe('derrota');
  });
  it('itens pendentes contam como não feitos', () => {
    const h = [{ id: 'A', date: 1100, nota: 80, pendentes: 0 }, { id: 'B', date: 1200, nota: 70, pendentes: 0 }, { id: 'C', date: 1300, nota: 40, pendentes: 2 }];
    const e = estadoBatalhaOsce(b, h);
    expect(e.fim).toBe('derrota');
    expect(e.golpes[2].pendente).toBe(true);
  });
  it('sorteio prefere estações ainda não feitas', () => {
    expect(escolherEstacoes(['A', 'B', 'C', 'D'], new Set(['A', 'B']), 2, () => 0.5).sort()).toEqual(['C', 'D']);
  });
});

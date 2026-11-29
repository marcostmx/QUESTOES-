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

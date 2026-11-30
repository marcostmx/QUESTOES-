import { describe, expect, it } from 'vitest';
import { pontosDaSemana, semanaRanking } from './ranking';
import { semanaAtual } from '../../../server/ranking';

describe('ranking no aparelho', () => {
  it('usa a mesma semana do servidor', () => {
    for (const t of ['2026-12-02T15:00:00Z', '2026-11-30T02:00:00Z', '2026-11-30T03:30:00Z', '2026-12-06T23:59:00Z']) expect(semanaRanking(Date.parse(t))).toBe(semanaAtual(Date.parse(t)));
  });
  it('soma acertos da semana e 10 por estação de OSCE', () => {
    const agora = Date.parse('2026-12-02T15:00:00Z');
    const days = { '2026-11-29': { correct: 50 }, '2026-11-30': { correct: 12 }, '2026-12-02': { correct: 8 } };
    const osce = [{ date: Date.parse('2026-12-01T12:00:00Z') }, { date: Date.parse('2026-11-28T12:00:00Z') }];
    expect(pontosDaSemana(days, osce, agora)).toBe(12 + 8 + 10);
  });
});

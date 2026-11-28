import { describe, expect, it } from 'vitest';
import { incrementos, medias } from './medias';

describe('médias anônimas do OSCE', () => {
  it('soma no geral e no sistema; rejeita valores inválidos', () => {
    expect(incrementos({ sistema: 'abdome', comp: { exame: 80, comunicacao: 49.6 } })).toEqual({
      'geral.exame.s': 80, 'geral.exame.n': 1, 'abdome.exame.s': 80, 'abdome.exame.n': 1,
      'geral.comunicacao.s': 50, 'geral.comunicacao.n': 1, 'abdome.comunicacao.s': 50, 'abdome.comunicacao.n': 1,
    });
    expect(incrementos({ sistema: 'abdome-agudo', comp: { exame: 10 } })).toHaveProperty(['abdome_agudo.exame.s'], 10);
    expect(incrementos({ sistema: 'abdome', comp: { exame: 120 } })).toBeNull();
    expect(incrementos({ sistema: '../x', comp: { exame: 50 } })).toBeNull();
    expect(incrementos({ sistema: 'abdome', comp: {} })).toBeNull();
  });
  it('esconde grupos com poucas tentativas', () => {
    const m = medias({ geral: { exame: { s: 1500, n: 20 }, tecnica: { s: 300, n: 5 } } });
    expect(m.geral?.exame).toEqual({ media: 75, n: 20 });
    expect(m.geral?.tecnica).toBeUndefined();
    expect(medias({ abdome_agudo: { exame: { s: 2000, n: 25 } } })['abdome-agudo']?.exame?.media).toBe(80);
  });
});

import { describe, expect, it } from 'vitest';
import { CORPO } from '../catalogo';
import { estrelas, FASES, liberada, montarRodada, opcoesDaFase, PERGUNTAS, resolverFase, TRILHAS } from '../desafios';

describe('fases do desafio de anatomia', () => {
  it('cada estrutura existe no corpo masculino e não divide peça com outra da mesma fase', () => {
    for (const f of FASES) {
      const vistas = new Map<string, string>();
      for (const i of resolverFase(f, CORPO.M)) {
        expect(i.alvos.length, `${f.id}: ${i.rotulo}`).toBeGreaterThan(0);
        for (const a of i.alvos) {
          const k = a.camada + ':' + a.indice;
          expect(vistas.get(k), `${f.id}: ${i.rotulo}`).toBeUndefined();
          vistas.set(k, i.rotulo);
        }
      }
    }
  });

  it('fases bem formadas: ids únicos, ≥10 estruturas, níveis em sequência em cada trilha', () => {
    expect(new Set(FASES.map(f => f.id)).size).toBe(FASES.length);
    for (const f of FASES) {
      expect(f.itens.length, f.id).toBeGreaterThanOrEqual(PERGUNTAS);
      expect(new Set(f.itens.map(e => e.rotulo)).size, f.id).toBe(f.itens.length);
    }
    for (const t of TRILHAS) {
      const niveis = FASES.filter(f => f.trilha === t.id).map(f => f.nivel);
      expect(niveis, t.id).toEqual(niveis.map((_, i) => i + 1));
    }
  });

  it('rodada: 10 perguntas sem repetir; opções com a certa e 3 outras da fase', () => {
    const itens = resolverFase(FASES[0], CORPO.M);
    const r = montarRodada(itens, {});
    expect(r).toHaveLength(PERGUNTAS);
    expect(new Set(r.map(i => i.id)).size).toBe(PERGUNTAS);
    const o = opcoesDaFase(r[0], itens);
    expect(o).toHaveLength(4);
    expect(new Set(o).size).toBe(4);
    expect(o).toContain(r[0].rotulo);
  });

  it('o que ainda não foi dominado sai antes', () => {
    const itens = resolverFase(FASES[0], CORPO.M);
    const dominio = Object.fromEntries(itens.slice(0, 10).map(i => [i.id, 2]));
    const r = montarRodada(itens, dominio, () => 0, 3);
    expect(r.map(i => i.id)).toEqual(itens.slice(10, 13).map(i => i.id));
  });

  it('estrelas e liberação', () => {
    expect([10, 9, 8.5, 7, 6.5, 5, 4.5].map(estrelas)).toEqual([3, 3, 2, 2, 1, 1, 0]);
    const f2 = FASES.find(f => f.id === 'ossos-2')!;
    expect(liberada(FASES[0], {})).toBe(true);
    expect(liberada(f2, { 'ossos-1': 6.5 })).toBe(false);
    expect(liberada(f2, { 'ossos-1': 7 })).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { distribuicao, validarLote } from './respostas';
import { idsQuestoes } from './conteudo';

describe('validarLote', () => {
  it('aceita lote válido e ignora repetidas', () => {
    expect(validarLote({ r: [{ id: 'pro-1', o: 2 }, { id: 'pro-1', o: 3 }, { id: 'far-2', o: 0 }] })).toEqual([{ id: 'pro-1', o: 2 }, { id: 'far-2', o: 0 }]);
  });
  it('recusa formatos errados', () => {
    expect(validarLote({ r: [] })).toBeNull();
    expect(validarLote({ r: [{ id: 'a/b', o: 1 }] })).toBeNull();
    expect(validarLote({ r: [{ id: 'a', o: 10 }] })).toBeNull();
    expect(validarLote({ r: [{ id: 'a', o: 1.5 }] })).toBeNull();
    expect(validarLote({ r: Array.from({ length: 61 }, (_, i) => ({ id: `q${i}`, o: 0 })) })).toBeNull();
    expect(validarLote(null)).toBeNull();
  });
});

describe('validarLote: só questões do banco', () => {
  it('descarta ids inventados e mantém os reais', () => {
    const existe = (id: string) => idsQuestoes().has(id);
    const real = [...idsQuestoes()][0];
    expect(real).toBeTruthy();
    expect(validarLote({ r: [{ id: real, o: 1 }, { id: 'x', o: 1 }, { id: 'inventada-123', o: 0 }] }, existe)).toEqual([{ id: real, o: 1 }]);
    expect(validarLote({ r: [{ id: 'x', o: 1 }] }, existe)).toEqual([]);
  });
});

describe('distribuicao', () => {
  it('esconde com poucas respostas', () => {
    expect(distribuicao({ n: 9, o0: 9 })).toBeNull();
    expect(distribuicao(undefined)).toBeNull();
  });
  it('calcula as porcentagens até a última alternativa marcada', () => {
    expect(distribuicao({ n: 20, o0: 10, o1: 5, o3: 5 })).toEqual({ n: 20, pct: [50, 25, 0, 25] });
  });
});

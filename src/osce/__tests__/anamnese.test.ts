import { describe, expect, it } from 'vitest';
import casos from '../../data/osce/anamnese.json';
import indice from '../../data/osce/anamnese-indice.json';
import { BANCO, corrigirAnamnese, indiceAnamnese, pergunta, pontuarEscolha, responder, type CasoAnamnese } from '../anamnese';

const C = casos as unknown as CasoAnamnese[];

describe('estações de anamnese', () => {
  it('banco sem ids repetidos', () => {
    expect(new Set(BANCO.map(p => p.id)).size).toBe(BANCO.length);
  });
  it('casos consistentes com o banco e o índice em dia', () => {
    expect(indice).toEqual(JSON.parse(JSON.stringify(indiceAnamnese(C))));
    for (const c of C) {
      for (const id of Object.keys(c.respostas)) expect(pergunta(id), `${c.id}: ${id}`).toBeTruthy();
      for (const it of c.itens) {
        for (const id of it.qualquer) expect(pergunta(id), `${c.id}: ${id}`).toBeTruthy();
        if (it.antesDe) expect(pergunta(it.antesDe)).toBeTruthy();
      }
      for (const e of [c.hipotese, c.diferenciais, c.conduta]) for (const k of e.certas) expect(e.opcoes[k]).toBeTruthy();
      // toda pergunta pontuada da história tem resposta própria do caso
      for (const it of c.itens.filter(i => i.bloco !== 'comunicacao')) expect(it.qualquer.some(id => c.respostas[id]), `${c.id}: ${it.texto}`).toBe(true);
    }
  });
  it('perfeito = 100; vazio = 0', () => {
    for (const c of C) {
      const tudo = ['c-apresentar', 'c-nome', 'c-aberta', ...BANCO.map(p => p.id).filter(id => id !== 'c-apresentar' && id !== 'c-aberta' && id !== 'c-nome')];
      const r = corrigirAnamnese(c, tudo, { hipotese: c.hipotese.certas, diferenciais: c.diferenciais.certas, conduta: c.conduta.certas });
      expect(r.nota, c.id).toBe(100);
      expect(corrigirAnamnese(c, [], { hipotese: [], diferenciais: [], conduta: [] }).nota).toBe(0);
    }
  });
  it('ordem: pergunta fechada antes da aberta não pontua a abertura', () => {
    const c = C[0];
    const r = corrigirAnamnese(c, ['h-inicio', 'c-aberta'], { hipotese: [], diferenciais: [], conduta: [] });
    const ab = r.itens.find(i => i.texto.startsWith('Começou com pergunta aberta'))!;
    expect(ab.feito).toBe(false);
    expect(ab.detalhe).toMatch(/fora de hora/);
  });
  it('escolhas: única é tudo ou nada; múltipla desconta erros', () => {
    const e = { pergunta: '', opcoes: ['a', 'b', 'c', 'd'], certas: [0, 1], explicacao: '' };
    expect(pontuarEscolha(e, [0, 1], 1)).toBe(1);
    expect(pontuarEscolha(e, [0, 2], 1)).toBe(0);
    expect(pontuarEscolha(e, [0], 1)).toBe(0.5);
    expect(pontuarEscolha({ ...e, certas: [2] }, [2, 3], 2)).toBe(0);
    expect(responder(C[0], 'a-drogas')).toMatch(/Não/);
    expect(responder(C[0], 'c-resumo')).toBe('Isso mesmo.');
  });
});

import { describe, expect, it } from 'vitest';
import casos from '../../data/osce/anamnese.json';
import indice from '../../data/osce/anamnese-indice.json';
import { BANCO, bancoDoCaso, corrigirAnamnese, indiceAnamnese, perguntaDoCaso, pontuarEscolha, responder, type CasoAnamnese } from '../anamnese';

const C = casos as unknown as CasoAnamnese[];

describe('estações de anamnese', () => {
  it('banco sem ids repetidos', () => {
    expect(new Set(BANCO.map(p => p.id)).size).toBe(BANCO.length);
  });
  it('casos consistentes com o banco e o índice em dia', () => {
    expect(indice).toEqual(JSON.parse(JSON.stringify(indiceAnamnese(C))));
    for (const c of C) {
      for (const id of Object.keys(c.respostas)) expect(perguntaDoCaso(c, id), `${c.id}: ${id}`).toBeTruthy();
      for (const it of c.itens) {
        for (const id of it.qualquer) expect(perguntaDoCaso(c, id), `${c.id}: ${id}`).toBeTruthy();
        if (it.antesDe) expect(perguntaDoCaso(c, it.antesDe)).toBeTruthy();
      }
      for (const e of [c.hipotese, c.diferenciais, c.conduta]) for (const k of e.certas) expect(e.opcoes[k]).toBeTruthy();
      // toda pergunta pontuada da história tem resposta própria do caso
      for (const it of c.itens.filter(i => i.bloco !== 'comunicacao')) expect(it.qualquer.some(id => c.respostas[id]), `${c.id}: ${it.texto}`).toBe(true);
    }
  });
  it('perfeito = 100; vazio só pontua o que era para evitar', () => {
    for (const c of C) {
      const evitar = new Set(c.itens.filter(i => i.evitar).flatMap(i => i.qualquer));
      const resto = bancoDoCaso(c).map(p => p.id).filter(id => !['c-apresentar', 'c-nome', 'c-aberta'].includes(id) && !evitar.has(id));
      const tudo = ['c-apresentar', 'c-nome', 'c-aberta', ...resto];
      const r = corrigirAnamnese(c, tudo, { hipotese: c.hipotese.certas, diferenciais: c.diferenciais.certas, conduta: c.conduta.certas });
      expect(r.nota, c.id).toBe(100);
      const vazio = corrigirAnamnese(c, [], { hipotese: [], diferenciais: [], conduta: [] });
      const total = c.itens.reduce((a, i) => a + i.pts, 0) + 4;
      const soEvitar = c.itens.filter(i => i.evitar).reduce((a, i) => a + i.pts, 0);
      expect(vazio.nota, c.id).toBe(Math.round((soEvitar / total) * 100));
    }
  });
  it('notícia difícil: falas próprias pela voz e itens a evitar', () => {
    const nd = C.find(c => c.id === 'ANAM-ND')!;
    const permit = new Set(bancoDoCaso(nd).map(p => p.id));
    expect(perguntasDaFala('Vamos nos sentar aqui numa sala reservada. A senhora quer que eu chame alguém?', [], nd.extras, permit)).toContain('n-ambiente');
    expect(perguntasDaFala('Infelizmente o resultado não foi o que esperávamos', [], nd.extras, permit)).toEqual(['n-aviso']);
    expect(perguntasDaFala('A biópsia mostrou um câncer de mama', [], nd.extras, permit)).toEqual(['n-noticia']);
    expect(perguntasDaFala('Fique tranquila, vai ficar tudo bem', [], nd.extras, permit)).toContain('n-falsa');
    expect(perguntasDaFala('Quando começou a dor?', [], nd.extras, permit)).toEqual([]); // fora do caso
    const r = corrigirAnamnese(nd, ['c-apresentar', 'n-noticia', 'n-falsa'], { hipotese: [], diferenciais: [], conduta: [] });
    expect(r.itens.find(i => i.texto.startsWith('Evitou falsas'))!.feito).toBe(false);
    expect(r.itens.find(i => i.texto.startsWith('S · Preparou'))!.feito).toBe(false);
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

import { perguntasDaFala } from '../anamnese';
describe('anamnese falada', () => {
  const p = (t: string) => perguntasDaFala(t);
  it('reconhece as perguntas mais comuns', () => {
    expect(p('Boa tarde, meu nome é Pedro, sou estudante de medicina')).toEqual(['c-apresentar']);
    expect(p('O que traz o senhor aqui hoje?')).toEqual(['c-aberta']);
    expect(p('Quando começou essa dor?')).toEqual(['h-inicio']);
    expect(p('Onde exatamente dói?')).toEqual(['h-local']);
    expect(p('A dor vai para algum outro lugar?')).toEqual(['h-irradia']);
    expect(p('De zero a dez, quanto dói?')).toEqual(['h-intensidade']);
    expect(p('O senhor toma algum remédio?')).toEqual(['a-meds']);
    expect(p('Tem alergia a algum medicamento?')).toContain('a-alergias');
    expect(p('Fuma ou já fumou?')).toEqual(['a-tabaco']);
    expect(p('Alguém da família tem doença do coração?')).toContain('a-familia');
    expect(p('Teve febre?')).toEqual(['s-febre']);
    expect(p('Consegue dormir deitado ou acorda à noite sem ar?')).toEqual(['s-ortopneia']);
    expect(p('O que o senhor estava fazendo quando desmaiou?')).toEqual(['h-sinc-circ']);
    expect(p('Quando acordou, ficou confuso ou mordeu a língua?')).toEqual(['h-sinc-recup']);
    expect(p('Está sentindo dormência entre as pernas, no bumbum?')).toEqual(['s-sela']);
    expect(p('Está conseguindo urinar?')).toEqual(['s-urina']);
  });
  it('várias perguntas numa fala, sem repetir as já feitas', () => {
    expect(p('Quando começou e onde dói?')).toEqual(['h-inicio', 'h-local']);
    expect(perguntasDaFala('Quando começou e onde dói?', ['h-inicio'])).toEqual(['h-local']);
    expect(p('Tomou algum remédio para a dor?')).toEqual(['h-melhora']);
  });
});

describe('orientação de alta falada', () => {
  const al = (C as CasoAnamnese[]).find(c => c.id === 'ANAM-AL')!;
  const permit = new Set(bancoDoCaso(al).map(p => p.id));
  const f = (t: string) => perguntasDaFala(t, [], al.extras, permit);
  it('reconhece as orientações', () => {
    expect(f('O que o senhor entendeu sobre o que aconteceu?')).toContain('o-entendimento');
    expect(f('Esses dois remédios protegem o stent, o senhor não pode parar sem falar com o cardiologista')).toContain('o-dupla');
    expect(f('Se a dor no peito não passar, ligue para o SAMU, 192')).toContain('o-alarme');
    expect(f('Me explica com suas palavras como o senhor vai tomar os remédios')).toContain('o-teach');
    expect(f('Vamos para a sala de espera')).not.toContain('o-estilo');
    expect(f('Vamos manter a dupla antiagregação')).toContain('o-jargao');
  });
});

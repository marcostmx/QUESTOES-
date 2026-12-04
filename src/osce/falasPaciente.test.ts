import fs from 'fs';
import { describe, expect, it } from 'vitest';
import { anamnese, anamneseDoCaso, fala, type Estacao } from './engine';

const estacoes = JSON.parse(fs.readFileSync('src/data/osce/stations.json', 'utf8')) as Estacao[];

describe('falas do paciente em 1ª pessoa', () => {
  it('só reescrevem perguntas que existem na estação', () => {
    for (const e of estacoes) {
      if (!e.falasPaciente) continue;
      const ids = new Set([...anamneseDoCaso(e).map(q => q.id), 'dor']);
      for (const k of Object.keys(e.falasPaciente)) expect(ids.has(k), `${e.id}: ${k}`).toBe(true);
    }
  });
  it('o paciente não fala como prontuário', () => {
    const prontuario = /^(Refere|Relata|Nega|Apresenta|Paciente|Procura atendimento)\b|\b(hipocôndrio|mesogástrio|epigástri|fossa ilíaca|disúria|dispneia|hematêmese|equimose)/i;
    for (const e of estacoes) {
      if (!e.paciente) continue;
      for (const q of anamnese(e)) if (!e.falas?.length || q.id === 'queixa') expect(q.resposta, e.id).not.toMatch(prontuario);
      expect(fala(e, 'dor'), e.id).not.toMatch(prontuario);
    }
  });
});

import { pedeAnamnese, perguntasDaEstacao } from './engine';
describe('anamnese só onde a estação pede', () => {
  it('estação de exame sem roteiro do paciente não oferece perguntas', () => {
    const so = estacoes.filter(e => e.paciente && !pedeAnamnese(e) && !e.falas?.length);
    expect(so.length).toBeGreaterThan(50);
    for (const e of so) expect(perguntasDaEstacao(e), e.id).toEqual([]);
  });
  it('com roteiro do paciente simulado, só as falas do roteiro', () => {
    const e = estacoes.find(x => x.id === 'SIM-PA-001')!;
    expect(perguntasDaEstacao(e).map(q => q.id)).toEqual(e.falas!.map((_, i) => `f${i}`));
  });
  it('estação que manda fazer anamnese mantém as perguntas', () => {
    const e = estacoes.find(x => x.id === 'CP-C1')!;
    expect(pedeAnamnese(e)).toBe(true);
    expect(perguntasDaEstacao(e).length).toBeGreaterThan(0);
  });
});

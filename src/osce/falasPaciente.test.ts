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

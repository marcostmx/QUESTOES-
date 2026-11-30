import { describe, expect, it } from 'vitest';
import { textoFalado } from '../textoFalado';
import type { Question } from '../../../data/schema';

describe('textoFalado', () => {
  it('lê tabela como frases e as alternativas com a letra', () => {
    const q = {
      id: 'gis-1', subject: 'gis2', exam: 'PR2', format: 'mcq', kind: 'multipla-escolha', explanation: '',
      stem: 'Uma **coorte**:\n\n| | Doentes | Sadios |\n| --- | --- | --- |\n| Expostos | 120 | 880 |\n| Não expostos | 40 | 1960 |\n\nAssinale:',
      options: ['RR = 6', 'OR = 6'], answerIndex: 0,
    } as unknown as Question;
    const t = textoFalado(q);
    expect(t).toContain('Uma coorte:');
    expect(t).toContain('Expostos: Doentes 120, Sadios 880.');
    expect(t).toContain('Não expostos: Doentes 40, Sadios 1960.');
    expect(t).toContain('Alternativa A: RR = 6');
    expect(t).not.toMatch(/\||\*\*|---/);
  });
});

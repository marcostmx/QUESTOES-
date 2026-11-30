import { describe, expect, it } from 'vitest';
import prope from '../../data/questions/pr2/propedeutica.json';
import indice from '../../data/osce/indice.json';
import { sistemaDoTema, TEMA_DO_SISTEMA } from '../teoria';

const qs = (Array.isArray(prope) ? prope : (prope as { questions: { topic?: string }[] }).questions) as { topic?: string }[];
const temas = new Set(qs.map(q => q.topic));

describe('ponte OSCE ↔ teoria', () => {
  it('todo sistema com estações aponta para um tema que existe em Propedêutica', () => {
    const sistemas = new Set((indice as { sistema: string }[]).map(e => e.sistema));
    for (const s of sistemas) {
      const t = TEMA_DO_SISTEMA[s as keyof typeof TEMA_DO_SISTEMA];
      expect(t, s).toBeTruthy();
      expect(temas.has(t), `${s} → ${t}`).toBe(true);
    }
  });
  it('o tema volta para o sistema', () => {
    expect(sistemaDoTema('Exame neurológico')).toBe('neurologico');
    expect(sistemaDoTema('Exame do abdome')).toBe('abdome');
    expect(sistemaDoTema('Farmacocinética')).toBeUndefined();
  });
});

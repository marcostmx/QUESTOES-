import { describe, expect, it } from 'vitest';
import { validarReporte } from './reportes';

describe('validarReporte', () => {
  it('aceita um reporte de questão', () => {
    expect(validarReporte({ tipo: 'questao', alvo: 'pr2-prope-012', motivo: 'gabarito', texto: '  A letra C também está certa. ', exame: 'pr2' })).toEqual({
      tipo: 'questao', alvo: 'pr2-prope-012', motivo: 'gabarito', texto: 'A letra C também está certa.', exame: 'pr2',
    });
  });
  it('recusa tipo, motivo ou alvo fora do formato', () => {
    expect(validarReporte({ tipo: 'x', alvo: 'a', motivo: 'gabarito' })).toBeNull();
    expect(validarReporte({ tipo: 'osce', alvo: 'a', motivo: 'spam' })).toBeNull();
    expect(validarReporte({ tipo: 'osce', alvo: '../../etc', motivo: 'gabarito' })).toBeNull();
    expect(validarReporte({ tipo: 'osce', alvo: 'a'.repeat(81), motivo: 'gabarito' })).toBeNull();
    expect(validarReporte(null)).toBeNull();
  });
  it('"outro" exige uma descrição', () => {
    expect(validarReporte({ tipo: 'osce', alvo: 'PA-1', motivo: 'outro', texto: '' })).toBeNull();
    expect(validarReporte({ tipo: 'osce', alvo: 'PA-1', motivo: 'outro', texto: 'Áudio não toca' })?.motivo).toBe('outro');
  });
  it('corta textos longos e ignora exame inválido', () => {
    const r = validarReporte({ tipo: 'anamnese', alvo: 'ANAM-DT', motivo: 'explicacao', texto: 'x'.repeat(5000), exame: 'a b' });
    expect(r?.texto).toHaveLength(1000);
    expect(r?.exame).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { semanaAtual, validarEnvio } from './ranking';

describe('ranking', () => {
  it('aceita apelido simples e pontos dentro do teto', () => {
    expect(validarEnvio({ apelido: '  Dra  Ana_4 ', pontos: 120, semana: '2026-11-30' })).toEqual({ apelido: 'Dra Ana_4', pontos: 120, semana: '2026-11-30' });
  });
  it('recusa e-mail, apelido curto, palavrão, pontos fora do limite e semana inválida', () => {
    expect(validarEnvio({ apelido: 'ana@x.com', pontos: 1, semana: '2026-11-30' })).toBeNull();
    expect(validarEnvio({ apelido: 'ab', pontos: 1, semana: '2026-11-30' })).toBeNull();
    expect(validarEnvio({ apelido: 'Admin', pontos: 1, semana: '2026-11-30' })).toBeNull();
    expect(validarEnvio({ apelido: 'Ana', pontos: 999999, semana: '2026-11-30' })).toBeNull();
    expect(validarEnvio({ apelido: 'Ana', pontos: 1.5, semana: '2026-11-30' })).toBeNull();
    expect(validarEnvio({ apelido: 'Ana', pontos: 1, semana: 'ontem' })).toBeNull();
  });
  it('semana começa na segunda-feira (horário de Brasília)', () => {
    expect(semanaAtual(Date.parse('2026-12-02T15:00:00Z'))).toBe('2026-11-30'); // quarta
    expect(semanaAtual(Date.parse('2026-11-30T02:00:00Z'))).toBe('2026-11-23'); // domingo 23h em Brasília
  });
});

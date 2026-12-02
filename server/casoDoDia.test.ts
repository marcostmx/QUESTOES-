import { describe, expect, it } from 'vitest';
import { dataValida } from './casoDoDia';

describe('caso do dia: data pedida', () => {
  const agora = Date.parse('2026-12-10T15:00:00Z'); // 12h em Brasília
  it('aceita hoje, dias passados e amanhã', () => {
    expect(dataValida('2026-12-10', agora)).toBe('2026-12-10');
    expect(dataValida('2026-12-02', agora)).toBe('2026-12-02');
    expect(dataValida('2026-12-11', agora)).toBe('2026-12-11');
  });
  it('troca datas futuras, anteriores ao início ou inválidas pelo dia de hoje em Brasília', () => {
    expect(dataValida('2026-12-12', agora)).toBe('2026-12-10');
    expect(dataValida('2026-11-30', agora)).toBe('2026-12-10');
    expect(dataValida('ontem', agora)).toBe('2026-12-10');
    expect(dataValida(undefined, Date.parse('2026-12-11T02:00:00Z'))).toBe('2026-12-10');
  });
});

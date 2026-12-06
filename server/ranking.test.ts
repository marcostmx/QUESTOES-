import { describe, expect, it } from 'vitest';
import { pontosPermitidos, RITMO, semanaAtual, TETO_PONTOS, validarEnvio } from './ranking';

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
  it('limita o ritmo de subida dos pontos (número inflado no aparelho sobe aos poucos)', () => {
    const seg = '2026-11-30';
    const t = (iso: string) => Date.parse(iso);
    // primeiro envio na segunda 00:10 de Brasília: no máximo 10 min × RITMO
    expect(pontosPermitidos(4000, seg, undefined, t('2026-11-30T03:10:00Z'))).toBe(10 * RITMO);
    // primeiro envio na quarta: a semana inteira até ali cabe no teto
    expect(pontosPermitidos(350, seg, undefined, t('2026-12-02T15:00:00Z'))).toBe(350);
    // envio 1 min depois do anterior: sobe só RITMO, mesmo pedindo o teto
    const atual = { pontos: 300, em: '2026-12-02T15:00:00.000Z' };
    expect(pontosPermitidos(TETO_PONTOS, seg, atual, t('2026-12-02T15:01:00Z'))).toBe(300 + RITMO);
    // aluno real com 320 pontos alcança o total depois de alguns minutos
    expect(pontosPermitidos(320, seg, atual, t('2026-12-02T15:10:00Z'))).toBe(320);
    // nunca desce nem passa do teto
    expect(pontosPermitidos(10, seg, atual, t('2026-12-02T15:10:00Z'))).toBe(300);
    expect(pontosPermitidos(TETO_PONTOS, seg, { pontos: 3990, em: '2026-12-01T00:00:00Z' }, t('2026-12-05T00:00:00Z'))).toBe(TETO_PONTOS);
    // relógio errado / data inválida no documento: usa o início da semana
    expect(pontosPermitidos(50, seg, { pontos: 0, em: 'lixo' }, t('2026-11-30T03:05:00Z'))).toBe(5 * RITMO);
  });
});

import { describe, expect, it } from 'vitest';
import { calendarioIcs } from './lembrete';

describe('lembrete no calendário', () => {
  it('gera um evento diário no horário local, com alarme e link', () => {
    const ics = calendarioIcs(7, 'https://exemplo.app/#/revisao', new Date(2026, 11, 3, 10, 0, 0));
    const linhas = ics.split('\r\n');
    expect(linhas[0]).toBe('BEGIN:VCALENDAR');
    expect(linhas).toContain('DTSTART:20261203T070000');
    expect(linhas).toContain('DTEND:20261203T072000');
    expect(linhas).toContain('RRULE:FREQ=DAILY');
    expect(linhas).toContain('TRIGGER:PT0M');
    expect(linhas).toContain('URL:https://exemplo.app/#/revisao');
    expect(ics).not.toMatch(/DTSTART;TZID|Z\r\nDTEND/); // horário flutuante: segue o fuso do aparelho
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { AVC as A } from '../avc';
import { avancar, debriefing, executar, novoEstado } from '../motor';

describe('caso vivo: AVC isquêmico', () => {
  it('conduta ideal: TC rápida, PA controlada, trombólise e trombectomia, nota 100', () => {
    const e = novoEstado(A);
    for (const id of ['hora', 'glicemia', 'abc', 'monitor', 'acesso', 'tc', 'nihss', 'labetalol']) expect(executar(A, e, id), id).toBe(true);
    avancar(A, e, 10 * 60);
    expect(e.v.pas).toBeLessThan(185);
    executar(A, e, 'trombolise');
    executar(A, e, 'angiotc');
    executar(A, e, 'trombectomia');
    const d = debriefing(A, e);
    expect(e.fx.hemorragia).toBeUndefined();
    expect(d.penal).toEqual([]);
    expect(d.nota).toBe(100);
    expect(e.fim?.motivo).toBe('transferido');
  });

  it('trombolisar com PA alta e sem TC causa sangramento; AAS e nitroprussiato são penalizados', () => {
    const e = novoEstado(A);
    executar(A, e, 'acesso');
    executar(A, e, 'trombolise');
    expect(e.fx.hemorragia).toBeDefined();
    expect(debriefing(A, e).penal.length).toBeGreaterThanOrEqual(2);
    const f = novoEstado(A);
    executar(A, f, 'acesso');
    executar(A, f, 'nitro');
    executar(A, f, 'aas');
    expect(debriefing(A, f).penal.length).toBe(2);
  });

  it('sem reperfusão o déficit piora com o tempo', () => {
    const e = novoEstado(A);
    avancar(A, e, 2 * 3600);
    expect(e.fx.nihss as number).toBeGreaterThan(14);
  });
});

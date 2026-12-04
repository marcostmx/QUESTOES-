import { describe, expect, it } from 'vitest';
import fs from 'fs';
import { MANOBRAS } from './maneuvers';
import { achado, type Estacao } from './engine';

const est = JSON.parse(fs.readFileSync('src/data/osce/stations.json', 'utf8')) as Estacao[];
const palpSup = MANOBRAS.find(m => m.id === 'abd-palp-sup')!;
const de = (id: string) => est.find(e => e.id === id)!;

describe('palpação superficial coerente com o caso', () => {
  it('no caso com dor, não responde "flácido e indolor"', () => {
    for (const e of est.filter(e => /abdome/.test(e.sistema) && e.paciente?.dor)) {
      expect(achado(e, palpSup).texto, e.id).not.toBe(palpSup.normal);
    }
  });
  it('usa a dor à palpação descrita no material (apendicite)', () => {
    expect(achado(de('SIM-AB-014'), palpSup).texto).toBe('Dor à palpação no ponto de McBurney.');
  });
  it('não traz achado de palpação profunda nem de sinal específico', () => {
    expect(achado(de('JOGO-AA-01'), palpSup).texto).toMatch(/não descreve/);
    expect(achado(de('JOGO-AA-02'), palpSup).texto).not.toMatch(/Murphy/);
  });
  it('na peritonite mantém o abdome em tábua', () => {
    expect(achado(de('AA-U1'), palpSup).texto).toMatch(/^Abdome rígido/);
  });
});

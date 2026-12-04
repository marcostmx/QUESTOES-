import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { estiloDe, ondeExaminar } from './exame3d';
import { Mao, rotacaoDe, tecnicaDe } from './maos3d';

const tec = (id: string, regiao: Parameters<typeof ondeExaminar>[1]) => {
  const { ancora, ferramenta } = ondeExaminar(id, regiao);
  return tecnicaDe(id, ferramenta, estiloDe(id, ferramenta), ancora);
};

describe('mãos do examinador', () => {
  it('escolhe a técnica de cada manobra', () => {
    expect(tec('resp-ftv', 'dorso')).toBe('espalmada');
    expect(tec('resp-perc', 'dorso')).toBe('percussao');
    expect(tec('resp-expans', 'dorso')).toBe('expansibilidade');
    expect(tec('abd-blumberg', 'abdome')).toBe('pontas');
    expect(tec('cv-radial', 'mmss')).toBe('pontas');
    expect(tec('abd-giordano', 'dorso')).toBe('punho');
    expect(tec('cv-focos', 'torax')).toBe('esteto');
    expect(tec('neu-patelar', 'mmii')).toBe('instrumento');
    expect(tec('neu-romberg', 'geral')).toBe('nenhuma');
  });

  it('a rotação leva os eixos locais às direções pedidas', () => {
    const q = rotacaoDe(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));
    expect(new THREE.Vector3(0, 0, 1).applyQuaternion(q).distanceTo(new THREE.Vector3(0, 1, 0))).toBeLessThan(1e-6);
    expect(new THREE.Vector3(0, 1, 0).applyQuaternion(q).distanceTo(new THREE.Vector3(1, 0, 0))).toBeLessThan(1e-6);
  });

  it('pontos de contato ficam na face palmar e a mão esquerda é espelhada', () => {
    const d = new Mao('D'), e = new Mao('E');
    expect(d.contato('palma').z).toBeLessThan(0);
    d.posar('plexor');
    expect(d.contato('medio-ponta').z).toBeLessThan(-0.02); // médio fletido para a pele
    // polegar de cada mão do seu lado: o médio fica em x < 0 na direita e x > 0 na esquerda
    expect(new Mao('D').contato('medio-meio').x).toBeLessThan(0);
    expect(e.contato('medio-meio').x).toBeGreaterThan(0);
  });
});

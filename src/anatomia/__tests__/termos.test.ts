import { describe, expect, it } from 'vitest';
import { CORPO } from '../catalogo';
import { caminhoAnatomia, destinoNoTexto, TODAS_AS_REGRAS } from '../termos';

describe('questões → Anatomia 3D', () => {
  it('todo destino aponta para peças que existem no corpo certo', () => {
    for (const d of TODAS_AS_REGRAS) {
      const partes = CORPO[d.sexo ?? 'M'].flatMap(c => c.partes);
      for (const n of d.nomes ?? []) expect(partes.some(p => p.pt === n), `${d.rotulo}: ${n}`).toBe(true);
      for (const g of d.grupos ?? []) expect(partes.some(p => p.g === g), `${d.rotulo}: grupo ${g}`).toBe(true);
    }
  });

  it('acha o órgão do enunciado, o mais específico primeiro', () => {
    expect(destinoNoTexto('A artéria mesentérica superior irriga o intestino médio')?.rotulo).toBe('Artéria mesentérica superior');
    expect(destinoNoTexto('Sobre a histologia do FÍGADO, assinale')?.rotulo).toBe('Fígado');
    expect(destinoNoTexto('O ducto pancreático une-se ao colédoco')?.rotulo).toBe('Vias biliares');
    expect(destinoNoTexto('Paciente com hipotireoidismo e tireoide aumentada')?.rotulo).toBe('Tireoide');
    expect(destinoNoTexto('Sobre o endométrio na fase secretora')?.sexo).toBe('F');
    expect(destinoNoTexto('A filtração glomerular depende da pressão')?.rotulo).toBe('Rins');
  });

  it('não confunde palavras parecidas', () => {
    expect(destinoNoTexto('A rima bucal separa os lábios')).toBeNull();
    expect(destinoNoTexto('Assinale a alternativa correta sobre o último critério')).toBeNull();
    expect(destinoNoTexto('Paciente com febre e tosse há três dias')).toBeNull();
  });

  it('monta o link da tela 3D', () => {
    expect(caminhoAnatomia({ rotulo: 'Fígado', grupos: ['liver'] })).toBe('anatomia?g=liver&r=F%C3%ADgado');
    expect(caminhoAnatomia({ rotulo: 'Útero', grupos: ['uterus'], sexo: 'F' })).toContain('s=F');
  });
});

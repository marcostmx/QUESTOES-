import { describe, expect, it } from 'vitest';
import { NAO_SEI_FALADO, NAO_SEI_ROTEIRO, RITMOS, textoFalado, VOZES, vozDoPaciente } from './vozTexto';

describe('textoFalado', () => {
  it('concorda com o sexo do paciente e chama o aluno de doutor', () => {
    expect(textoFalado('Eu que agradeço, obrigado(a)!', 'F')).toBe('Eu que agradeço, obrigada!');
    expect(textoFalado('Eu que agradeço, obrigado(a)!', 'M')).toBe('Eu que agradeço, obrigado!');
    expect(textoFalado('Ai! Aí dói, doutor(a)!', 'F')).toBe('Ai! Aí dói, doutor!');
    expect(textoFalado('Doutor(a), estou cansado(a).', 'F')).toBe('Doutor, estou cansada.');
  });
  it('tira anotações entre parênteses e troca a narração de "sem informação"', () => {
    expect(textoFalado('Comecei a tossir (há 3 dias) e piorou .', 'M')).toBe('Comecei a tossir e piorou.');
    expect(textoFalado(NAO_SEI_ROTEIRO, 'M')).toBe(NAO_SEI_FALADO);
    expect(textoFalado('  ', 'M')).toBe('');
  });
});

describe('vozDoPaciente', () => {
  it('é estável para o mesmo caso e respeita sexo e idade', () => {
    const a = vozDoPaciente('est-1', 'F', 72);
    expect(vozDoPaciente('est-1', 'F', 72)).toEqual(a);
    expect(['Gacrux', 'Vindemiatrix']).toContain(a.voz);
    expect(a.ritmo).toBe('0.92');
    expect(['Puck', 'Achird']).toContain(vozDoPaciente('x', 'M', 19).voz);
    for (const id of ['a', 'b', 'c', 'd', 'e']) {
      const v = vozDoPaciente(id, 'M', 40);
      expect(VOZES.has(v.voz) && RITMOS.has(v.ritmo)).toBe(true);
    }
  });
});

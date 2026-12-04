import { describe, expect, it } from 'vitest';
import data from '../../data/osce/stations.json';
import { anamnese, type Estacao } from '../engine';
import { doSistema } from '../maneuvers';
import { interpretar, type Intencao } from '../falaAluno';

const E = data as unknown as Estacao[];
const curto = (i: Intencao) => (i.tipo === 'abertura' ? i.k : i.tipo === 'manobra' ? i.id : i.tipo === 'postura' ? `pos:${i.p}` : i.tipo === 'pergunta' ? `q:${i.id}` : i.tipo === 'resposta' ? `resp:${i.comando}` : i.tipo);
const ver = (id: string, frase: string) => {
  const e = E.find(x => x.id === id)!;
  return interpretar(frase, { manobras: doSistema(e.sistema), perguntas: anamnese(e), comandosVerbais: [1] }).map(curto);
};

describe('OSCE pela fala do aluno', () => {
  it('abertura completa numa frase só', () => {
    expect(ver('ABD-07', 'Boa tarde, meu nome é Ana, sou estudante de medicina. Vou examinar o seu abdome, tudo bem?')).toEqual(['apresentar', 'explicar', 'consentimento']);
    expect(ver('ABD-07', 'Vou higienizar as mãos')).toEqual(['higiene']);
    expect(ver('ABD-07', 'O senhor está sentindo alguma dor?')).toEqual(['dor']);
    expect(ver('ABD-07', 'Vou fechar a cortina para sua privacidade')).toEqual(['privacidade']);
    expect(ver('ABD-07', 'Muito obrigado, terminamos o exame')).toEqual(['agradecer']);
  });
  it('posição do paciente', () => {
    expect(ver('ABD-07', 'Por favor, deite de barriga para cima')).toEqual(['pos:dorsal']);
    expect(ver('ABD-07', 'Vire para o lado esquerdo')).toEqual(['pos:lat-e']);
    expect(ver('ABD-07', 'pode sentar na beira da maca')).toEqual(['pos:sentado']);
  });
  it('manobras pelo nome', () => {
    expect(ver('ABD-07', 'Vou pesquisar o sinal de Murphy')).toEqual(['abd-murphy']);
    expect(ver('ABD-07', 'Agora a palpação superficial')).toEqual(['abd-palp-sup']);
    expect(ver('ABD-07', 'palpação profunda')).toEqual(['abd-palp-prof']);
    expect(ver('ABD-07', 'Vou fazer a ausculta dos ruídos hidroaéreos')).toEqual(['abd-ausc']);
    expect(ver('ABD-07', 'Vou percutir o espaço de Traube')).toEqual(['abd-traube']);
    expect(ver('CV-01', 'vou palpar o ictus')).toEqual(['cv-ictus']);
    expect(ver('CV-01', 'vou auscultar o foco aórtico')).toEqual(['cv-ao']);
    expect(ver('CV-01', 'vou auscultar o foco pulmonar')).toEqual(['cv-pulm']);
    // na dor torácica não há manobra por foco: os focos (inclusive o "pulmonar") são ausculta do precórdio
    expect(ver('DT-T2', 'Vou auscultar o foco mitral, o foco tricúspide, o foco aórtico e o foco pulmonar')).toEqual(['dt-ausc-precordio']);
    expect(ver('DT-T2', 'vou fazer a ausculta pulmonar comparativa')).toEqual(['dt-ausc-pulm']);
  });
  it('achado e hipótese viram resposta, sem repetir a manobra', () => {
    expect(ver('ABD-07', 'O sinal de Murphy é positivo, sugere colecistite')).toEqual(['resp:1']);
    expect(ver('ABD-07', 'comando dois: o diagnóstico é colecistite aguda')).toEqual(['resp:1']);
    expect(ver('ABD-07', 'comando um, ponto cístico na borda costal')).toEqual(['resp:0']);
  });
  it('perguntas de anamnese', () => {
    expect(ver('ABD-07', 'O que traz a senhora aqui hoje?')).toEqual(['q:queixa']);
    expect(ver('ABD-07', 'A senhora toma algum remédio?')).toEqual(['q:medicacoes']);
  });
});

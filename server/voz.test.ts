import fs from 'fs';
import { describe, expect, it } from 'vitest';
import { anamnese, fala, type Estacao } from '../src/osce/engine';
import { responder, type CasoAnamnese } from '../src/osce/anamnese';
import { textoFalado, vozDoPaciente } from '../src/osce/vozTexto';
import { chaveVoz, falasPermitidas } from './voz';

const estacoes = JSON.parse(fs.readFileSync('src/data/osce/stations.json', 'utf8')) as Estacao[];
const casos = JSON.parse(fs.readFileSync('src/data/osce/anamnese.json', 'utf8')) as CasoAnamnese[];
const ok = falasPermitidas(estacoes, casos);

describe('lista de falas permitidas da voz', () => {
  it('cobre o que o simulador pede e recusa texto livre', () => {
    const e = estacoes.find(x => x.paciente)!;
    const { voz, ritmo } = vozDoPaciente(e.id, e.paciente.sexo, e.paciente.idade);
    for (const t of [fala(e, 'apresentar'), fala(e, 'agradecer'), anamnese(e)[0].resposta, 'Ai! Aí dói, doutor(a)!'])
      expect(ok.has(chaveVoz(voz, ritmo, textoFalado(t, e.paciente.sexo)))).toBe(true);
    expect(ok.has(chaveVoz(voz, ritmo, 'Qualquer texto que alguém queira sintetizar.'))).toBe(false);
    const outra = voz === 'Charon' ? 'Puck' : 'Charon';
    expect(ok.has(chaveVoz(outra, ritmo, textoFalado(fala(e, 'apresentar'), e.paciente.sexo)))).toBe(false);
  });
  it('cobre as respostas da anamnese dirigida', () => {
    const c = casos[0];
    const { voz, ritmo } = vozDoPaciente(c.id, c.paciente.sexo, c.paciente.idade);
    const id = Object.keys(c.respostas)[0];
    expect(ok.has(chaveVoz(voz, ritmo, textoFalado(responder(c, id), c.paciente.sexo)))).toBe(true);
  });
  it('nenhuma fala passa do limite da rota', () => {
    expect([...ok].every(k => k.split('|')[2].length <= 900)).toBe(true);
  });
});

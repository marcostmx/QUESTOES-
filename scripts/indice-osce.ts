/* Gera src/data/osce/indice.json (público) a partir de stations.json (protegido no servidor). */
import fs from 'fs';
import data from '../src/data/osce/stations.json';
import type { Estacao } from '../src/osce/engine';
import { gerarIndice } from '../src/osce/indice';
import anamnese from '../src/data/osce/anamnese.json';
import { indiceAnamnese, type CasoAnamnese } from '../src/osce/anamnese';

fs.writeFileSync('src/data/osce/indice.json', JSON.stringify(gerarIndice(data as unknown as Estacao[])));
fs.writeFileSync('src/data/osce/anamnese-indice.json', JSON.stringify(indiceAnamnese(anamnese as unknown as CasoAnamnese[])));
console.log('índices atualizados');

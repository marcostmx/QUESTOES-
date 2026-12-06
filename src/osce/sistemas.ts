/** Sistemas do OSCE e seus nomes: módulo leve, para as telas que só mostram o nome não baixarem o motor das estações. */
import type { Sistema } from './maneuvers';

export const SISTEMAS: { id: Sistema; nome: string }[] = [
  { id: 'abdome', nome: 'Abdome' },
  { id: 'cardiovascular', nome: 'Cardiovascular' },
  { id: 'respiratorio', nome: 'Respiratório' },
  { id: 'neurologico', nome: 'Neurológico' },
  { id: 'pele', nome: 'Ectoscopia' },
  { id: 'cabeca-pescoco', nome: 'Cabeça, pescoço e VIII par' },
  { id: 'dor-toracica', nome: 'Dor torácica' },
  { id: 'abdome-agudo', nome: 'Abdome agudo' },
  { id: 'urinario', nome: 'Sistema urinário' },
  { id: 'pressao', nome: 'Aferição da PA' },
];
export const nomeSistema = (s: Sistema) => SISTEMAS.find(x => x.id === s)!.nome;

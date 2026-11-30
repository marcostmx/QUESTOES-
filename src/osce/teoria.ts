/**
 * Ponte OSCE ↔ teoria: cada sistema do OSCE corresponde a um tema de Propedêutica da PR2
 * (questões e resumo do mesmo assunto), e cada tema aponta de volta para as estações.
 */
import type { Sistema } from './maneuvers';
import type { SubjectId } from '../data/schema';

export const TEMA_DO_SISTEMA: Partial<Record<Sistema, string>> = {
  abdome: 'Exame do abdome',
  'abdome-agudo': 'Exame do abdome',
  cardiovascular: 'Exame cardiovascular',
  respiratorio: 'Exame respiratório',
  neurologico: 'Exame neurológico',
  pele: 'Ectoscopia e pele',
  'cabeca-pescoco': 'Cabeça, pescoço e linfonodos',
  'dor-toracica': 'Dor torácica',
  urinario: 'Sistema urinário',
  pressao: 'Aferição da pressão arterial',
};

export const MATERIA_OSCE: SubjectId = 'propedeutica';

/** sistema do OSCE para um tema de Propedêutica (o primeiro que corresponde) */
export function sistemaDoTema(topic?: string): Sistema | undefined {
  if (!topic) return undefined;
  return (Object.entries(TEMA_DO_SISTEMA) as [Sistema, string][]).find(([, t]) => t === topic)?.[0];
}

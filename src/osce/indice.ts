/**
 * Índice público das estações de OSCE: só o necessário para listas, trilha e revisão de erros.
 * O conteúdo de cada estação (caso, achados, comandos, checklist, falas) vem do servidor
 * (/api/conteudo/osce/:id) conforme o plano. Gerado de stations.json por `npm run indice-osce` (gerarIndice, em engine.ts).
 */
import type { Estacao } from './engine';

export interface EstacaoIndice {
  id: string;
  n: number;
  rotulo: string;
  titulo?: string;
  sistema: Estacao['sistema'];
  tipo?: Estacao['tipo'];
  extra?: boolean;
  checklist?: boolean;
  pa?: boolean;
  /** manobras pedidas nos comandos (para sugerir estação na revisão de erros) */
  manobras: string[];
}


/** Estações criadas para o jogo, fora dos materiais do curso: ficam só no "treino extra" (desligado por padrão). */
export const foraDoMaterial = (id: string) => id.startsWith('JOGO-');

/**
 * Caso do Dia: GET /api/caso-do-dia?d=AAAA-MM-DD devolve o caso daquele dia (nunca de um dia futuro).
 * Usa só estações dos materiais listadas em src/data/osce/caso-do-dia.json. Aberto a todos (grátis).
 */
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { casoDoNumero, dataBrasilia, numeroDoDia, type EstacaoBase, type GrupoDiag } from '../src/app/core/casoDoDia';

const OSCE = process.env.CONTEUDO_OSCE || path.join(process.cwd(), 'src/data/osce/stations.json');
const LISTA = path.join(path.dirname(OSCE), 'caso-do-dia.json');
let dados: { grupos: GrupoDiag[]; estacoes: Map<string, EstacaoBase> } | null = null;
const carregar = () =>
  (dados ??= {
    grupos: JSON.parse(fs.readFileSync(LISTA, 'utf8')) as GrupoDiag[],
    estacoes: new Map((JSON.parse(fs.readFileSync(OSCE, 'utf8')) as EstacaoBase[]).map(e => [e.id, e])),
  });

/** data pedida, limitada ao intervalo [dia 1, amanhã em Brasília] (o aparelho pode estar num fuso adiantado) */
export function dataValida(pedida: unknown, agora = Date.now()) {
  const hoje = dataBrasilia(agora);
  if (typeof pedida !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pedida) || Number.isNaN(Date.parse(pedida))) return hoje;
  const n = numeroDoDia(pedida);
  if (n < 1 || n > numeroDoDia(hoje) + 1) return hoje;
  return pedida;
}

export function rotasCasoDoDia() {
  const r = express.Router();
  r.get('/api/caso-do-dia', (req: Request, res: Response) => {
    const { grupos, estacoes } = carregar();
    const caso = casoDoNumero(numeroDoDia(dataValida(req.query.d)), grupos, estacoes);
    if (!caso) return res.status(404).json({ erro: 'Caso indisponível.' });
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(caso);
  });
  return r;
}

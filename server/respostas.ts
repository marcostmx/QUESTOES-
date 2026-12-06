/**
 * Porcentagem dos alunos em cada alternativa (estilo dos grandes bancos de questões).
 * Conta só a primeira resposta de cada aluno a uma questão objetiva de alternativa única, sem identificar ninguém:
 * o servidor soma em memória e grava em lote no Firestore `estat_questoes/{id}` (campos o0…o9 e n).
 * A distribuição só é mostrada com pelo menos MIN_N respostas.
 */
import express, { type Request, type Response } from 'express';
import { admin } from './assinatura';
import { idsQuestoes } from './conteudo';

export const MIN_N = 10;
const ID = /^[\w.-]{1,80}$/;
const LIMITE_DIA = 600; // respostas por IP por dia
const LOTE = 60;

/**
 * valida o lote enviado pelo aplicativo: [{ id, o }] com o = índice da alternativa (0–9).
 * Ids que não existem no banco são descartados: sem isso, qualquer um criaria documentos à vontade em estat_questoes.
 */
export function validarLote(corpo: unknown, existe: (id: string) => boolean = () => true): { id: string; o: number }[] | null {
  const r = (corpo as { r?: unknown })?.r;
  if (!Array.isArray(r) || !r.length || r.length > LOTE) return null;
  const vistos = new Set<string>();
  const out: { id: string; o: number }[] = [];
  for (const x of r) {
    const { id, o } = (x ?? {}) as { id?: unknown; o?: unknown };
    if (typeof id !== 'string' || !ID.test(id) || typeof o !== 'number' || !Number.isInteger(o) || o < 0 || o > 9) return null;
    if (vistos.has(id) || !existe(id)) continue; // uma resposta por questão em cada lote; só questões do banco
    vistos.add(id);
    out.push({ id, o });
  }
  return out;
}

/** converte o documento salvo na distribuição exibida (porcentagens que somam ~100) */
export function distribuicao(doc: Record<string, number> | undefined, minN = MIN_N): { n: number; pct: number[] } | null {
  const n = doc?.n ?? 0;
  if (n < minN) return null;
  const cont = Array.from({ length: 10 }, (_, i) => doc?.[`o${i}`] ?? 0);
  const ult = cont.reduce((a, c, i) => (c > 0 ? i : a), -1);
  return { n, pct: cont.slice(0, ult + 1).map(c => Math.round((c / n) * 100)) };
}

/* ---------- soma em memória e grava em lote ---------- */
const pendente = new Map<string, number[]>();
let gravando: Promise<void> | null = null;

export async function gravar() {
  if (gravando || !pendente.size) return gravando ?? undefined;
  const itens = [...pendente.entries()];
  pendente.clear();
  gravando = (async () => {
    try {
      const { db } = await admin();
      const { FieldValue } = await import('firebase-admin/firestore');
      for (let i = 0; i < itens.length; i += 400) {
        const lote = db.batch();
        for (const [id, cont] of itens.slice(i, i + 400)) {
          const campos: Record<string, unknown> = { n: FieldValue.increment(cont.reduce((a, b) => a + b, 0)) };
          cont.forEach((c, o) => c && (campos[`o${o}`] = FieldValue.increment(c)));
          lote.set(db.collection('estat_questoes').doc(id), campos, { merge: true });
        }
        await lote.commit();
      }
    } catch (e) {
      console.error('estat questoes', e);
    } finally {
      gravando = null;
    }
  })();
  return gravando;
}

const usoDia = new Map<string, { dia: string; n: number }>();
const cache = new Map<string, { em: number; v: ReturnType<typeof distribuicao> }>();

export function rotasRespostas() {
  const r = express.Router();
  const timer = setInterval(() => void gravar(), 30_000);
  timer.unref();
  // Cloud Run avisa com SIGTERM antes de desligar: grava o que falta e encerra
  process.once('SIGTERM', () => void gravar().finally(() => process.exit(0)));

  // aceita text/plain para funcionar com navigator.sendBeacon ao fechar a página
  r.post('/api/questoes/respostas', express.json({ limit: '8kb', type: ['application/json', 'text/plain'] }), (req: Request, res: Response) => {
    const lote = validarLote(req.body, id => idsQuestoes().has(id));
    if (!lote) return res.status(400).end();
    if (!lote.length) return res.status(204).end();
    const dia = new Date().toISOString().slice(0, 10);
    const chave = String(req.ip);
    const uso = usoDia.get(chave);
    const ja = uso?.dia === dia ? uso.n : 0;
    if (ja + lote.length > LIMITE_DIA) return res.status(429).end();
    usoDia.set(chave, { dia, n: ja + lote.length });
    if (usoDia.size > 20000) usoDia.clear();
    for (const { id, o } of lote) {
      const cont = pendente.get(id) ?? Array(10).fill(0);
      cont[o]++;
      pendente.set(id, cont);
    }
    res.status(204).end();
  });

  r.get('/api/questoes/estat/:id', async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!ID.test(id)) return res.status(400).end();
    try {
      const c = cache.get(id);
      let v = c && Date.now() - c.em < 10 * 60_000 ? c.v : undefined;
      if (v === undefined) {
        const { db } = await admin();
        v = distribuicao((await db.collection('estat_questoes').doc(id).get()).data() as Record<string, number> | undefined);
        if (cache.size > 5000) cache.clear();
        cache.set(id, { em: Date.now(), v });
      }
      res.setHeader('Cache-Control', 'public, max-age=600');
      res.json(v);
    } catch (e) {
      console.error('estat questao', e);
      res.status(502).json(null);
    }
  });
  return r;
}

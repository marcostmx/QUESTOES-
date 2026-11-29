/**
 * Médias anônimas do OSCE por competência, para o aluno se comparar com os colegas.
 * Guarda só somas e contagens (Firestore `agregados/osce`), por competência no geral e por sistema;
 * nenhuma nota fica ligada a uma pessoa. Só contribui quem está logado, com limite diário por conta.
 * A média só é mostrada com pelo menos MIN_N tentativas.
 */
import express, { type Request, type Response } from 'express';
import { admin, usuario } from './assinatura';

export const COMPS = ['exame', 'anamnese', 'comunicacao', 'raciocinio', 'tecnica'] as const;
export const MIN_N = 20;
const SISTEMAS = /^[a-z-]{3,20}$/;
const LIMITE_DIA = 80;

type Agregado = Record<string, { s: number; n: number }>;

/** valida e normaliza a contribuição; devolve os campos a incrementar ("geral.exame", "abdome.exame"…) */
export function incrementos(corpo: unknown): Record<string, number> | null {
  const b = corpo as { sistema?: unknown; comp?: Record<string, unknown> };
  if (!b || typeof b.sistema !== 'string' || !SISTEMAS.test(b.sistema) || typeof b.comp !== 'object' || !b.comp) return null;
  const out: Record<string, number> = {};
  for (const c of COMPS) {
    const v = b.comp[c];
    if (v == null) continue;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) return null;
    const r = Math.round(v);
    // hífen vira sublinhado: nomes simples nos caminhos de campo do Firestore
    for (const chave of [`geral.${c}`, `${b.sistema.replace(/-/g, '_')}.${c}`]) {
      out[`${chave}.s`] = (out[`${chave}.s`] ?? 0) + r;
      out[`${chave}.n`] = (out[`${chave}.n`] ?? 0) + 1;
    }
  }
  return Object.keys(out).length ? out : null;
}

/** converte o documento agregado em médias, escondendo grupos pequenos */
export function medias(doc: Record<string, Agregado> | undefined, minN = MIN_N) {
  const res: Record<string, Partial<Record<(typeof COMPS)[number], { media: number; n: number }>>> = {};
  for (const [grupo, comps] of Object.entries(doc ?? {})) {
    for (const c of COMPS) {
      const a = comps?.[c];
      if (a && a.n >= minN) (res[grupo.replace(/_/g, '-')] ??= {})[c] = { media: Math.round(a.s / a.n), n: a.n };
    }
  }
  return res;
}

const usoDia = new Map<string, { dia: string; n: number }>();
let cache: { em: number; dados: ReturnType<typeof medias> } | null = null;

export function rotasMedias() {
  const r = express.Router();
  r.post('/api/osce/nota', express.json({ limit: '2kb' }), async (req: Request, res: Response) => {
    const u = await usuario(req);
    if (!u) return res.status(401).end();
    const dia = new Date().toISOString().slice(0, 10);
    const uso = usoDia.get(u.uid);
    if (uso?.dia === dia && uso.n >= LIMITE_DIA) return res.status(429).end();
    usoDia.set(u.uid, { dia, n: uso?.dia === dia ? uso.n + 1 : 1 });
    const inc = incrementos(req.body);
    if (!inc) return res.status(400).end();
    try {
      const { db } = await admin();
      const { FieldValue } = await import('firebase-admin/firestore');
      // update() interpreta "a.b.c" como caminho aninhado; set(merge) cria o documento na primeira vez
      const ref = db.collection('agregados').doc('osce');
      const dados = Object.fromEntries(Object.entries(inc).map(([k, v]) => [k, FieldValue.increment(v)]));
      await ref.update(dados).catch(async () => {
        await ref.set({}, { merge: true });
        await ref.update(dados);
      });
      res.status(204).end();
    } catch (e) {
      console.error('nota osce', e);
      res.status(502).end();
    }
  });

  r.get('/api/osce/medias', async (_req: Request, res: Response) => {
    try {
      if (!cache || Date.now() - cache.em > 5 * 60_000) {
        const { db } = await admin();
        cache = { em: Date.now(), dados: medias((await db.collection('agregados').doc('osce').get()).data() as Record<string, Agregado> | undefined) };
      }
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(cache.dados);
    } catch (e) {
      console.error('medias osce', e);
      res.status(502).json({});
    }
  });
  return r;
}

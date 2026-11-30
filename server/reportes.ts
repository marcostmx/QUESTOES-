/**
 * "Reportar erro": o aluno aponta um problema numa questão ou estação (gabarito, enunciado, conteúdo
 * desatualizado…). Fica no Firestore `reportes/{id}` (só o servidor acessa) e aparece no painel do administrador.
 * Aceita aluno sem conta, com limite diário por conta ou por IP. Não guarda e-mail nem IP.
 */
import express, { type Request, type Response } from 'express';
import { admin, ehAdmin, usuario } from './assinatura';

export const TIPOS = ['questao', 'osce', 'anamnese'] as const;
export const MOTIVOS = ['gabarito', 'enunciado', 'explicacao', 'desatualizado', 'outro'] as const;
const ALVO = /^[\w.:-]{1,80}$/;
const LIMITE_DIA = 30;

export interface Reporte {
  tipo: (typeof TIPOS)[number];
  alvo: string;
  motivo: (typeof MOTIVOS)[number];
  texto: string;
  exame?: string;
}

/** valida o corpo enviado pelo aluno; devolve null se algo estiver fora do formato */
export function validarReporte(corpo: unknown): Reporte | null {
  const b = corpo as Record<string, unknown>;
  if (!b || typeof b !== 'object') return null;
  if (!TIPOS.includes(b.tipo as Reporte['tipo'])) return null;
  if (!MOTIVOS.includes(b.motivo as Reporte['motivo'])) return null;
  if (typeof b.alvo !== 'string' || !ALVO.test(b.alvo)) return null;
  const texto = typeof b.texto === 'string' ? b.texto.trim().slice(0, 1000) : '';
  if (b.motivo === 'outro' && texto.length < 5) return null;
  const r: Reporte = { tipo: b.tipo as Reporte['tipo'], alvo: b.alvo, motivo: b.motivo as Reporte['motivo'], texto };
  if (typeof b.exame === 'string' && /^[\w-]{1,20}$/.test(b.exame)) r.exame = b.exame;
  return r;
}

const usoDia = new Map<string, { dia: string; n: number }>();
function dentroDoLimite(chave: string) {
  const dia = new Date().toISOString().slice(0, 10);
  const uso = usoDia.get(chave);
  if (uso?.dia === dia && uso.n >= LIMITE_DIA) return false;
  usoDia.set(chave, { dia, n: uso?.dia === dia ? uso.n + 1 : 1 });
  if (usoDia.size > 5000) usoDia.clear();
  return true;
}

export function rotasReportes() {
  const r = express.Router();
  r.post('/api/reporte', express.json({ limit: '4kb' }), async (req: Request, res: Response) => {
    const rep = validarReporte(req.body);
    if (!rep) return res.status(400).json({ erro: 'Reporte inválido.' });
    const u = await usuario(req);
    if (!dentroDoLimite(u ? `u:${u.uid}` : `ip:${req.ip}`)) return res.status(429).json({ erro: 'Limite de reportes por hoje atingido.' });
    try {
      const { db } = await admin();
      await db.collection('reportes').add({ ...rep, uid: u?.uid ?? null, status: 'aberto', criadoEm: new Date().toISOString() });
      res.status(204).end();
    } catch (e) {
      console.error('reporte', e);
      res.status(502).json({ erro: 'Não foi possível enviar agora.' });
    }
  });

  r.get('/api/admin/reportes', async (req: Request, res: Response) => {
    const u = await usuario(req);
    if (!u || !ehAdmin(u.email)) return res.status(403).json({ erro: 'Acesso restrito.' });
    try {
      const { db } = await admin();
      const snap = await db.collection('reportes').where('status', '==', 'aberto').limit(200).get();
      const lista = snap.docs
        .map(d => ({ id: d.id, ...(d.data() as Reporte & { criadoEm: string }) }))
        .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
        .map(({ id, tipo, alvo, motivo, texto, exame, criadoEm }) => ({ id, tipo, alvo, motivo, texto, exame, criadoEm }));
      res.json(lista);
    } catch (e) {
      console.error('admin reportes', e);
      res.status(502).json({ erro: 'Não foi possível ler os reportes.' });
    }
  });

  r.post('/api/admin/reportes/:id', express.json({ limit: '1kb' }), async (req: Request, res: Response) => {
    const u = await usuario(req);
    if (!u || !ehAdmin(u.email)) return res.status(403).json({ erro: 'Acesso restrito.' });
    const status = (req.body as { status?: string })?.status;
    if (!['resolvido', 'descartado'].includes(status ?? '') || !/^[\w-]{1,40}$/.test(String(req.params.id))) return res.status(400).end();
    try {
      const { db } = await admin();
      await db.collection('reportes').doc(String(req.params.id)).update({ status, resolvidoEm: new Date().toISOString() });
      res.status(204).end();
    } catch (e) {
      console.error('admin reporte', e);
      res.status(502).end();
    }
  });
  return r;
}

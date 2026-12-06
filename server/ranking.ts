/**
 * Ranking semanal opcional: só entra quem ativar e escolher um apelido (nunca e-mail ou nome da conta).
 * Firestore `ranking/{semana}/alunos/{uid}` = { apelido, pontos, em }. Só o servidor lê e escreve.
 * Pontos da semana (calculados no aparelho, com teto): acertos nas questões + 10 por estação de OSCE concluída.
 * Como a conta é feita no aparelho, o servidor limita o ritmo: os pontos sobem no máximo RITMO por minuto desde o
 * último envio (ou desde o início da semana). Quem mandar um número inflado só sobe aos poucos; o aluno real
 * alcança o próprio total nos envios seguintes.
 */
import express, { type Request, type Response } from 'express';
import { admin, usuario } from './assinatura';

export const TETO_PONTOS = 4000;
export const RITMO = 4; // pontos por minuto (um acerto a cada 15 s, sem pausa)
const SEMANA = /^\d{4}-\d{2}-\d{2}$/;
const PROIBIDAS = /(admin|moder|suporte|oficial|porra|caralh|merda|puta|fod[ae]|buceta|viad|bost)/i;

/** segunda-feira (AAAA-MM-DD, UTC−3) da semana do instante t */
export function semanaAtual(t = Date.now()) {
  const d = new Date(t - 3 * 3600_000);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function validarEnvio(corpo: unknown): { apelido: string; pontos: number; semana: string } | null {
  const b = corpo as { apelido?: unknown; pontos?: unknown; semana?: unknown };
  if (!b || typeof b.apelido !== 'string' || typeof b.pontos !== 'number' || typeof b.semana !== 'string') return null;
  const apelido = b.apelido.trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{N} _.-]{3,20}$/u.test(apelido) || PROIBIDAS.test(apelido) || apelido.includes('@')) return null;
  if (!Number.isInteger(b.pontos) || b.pontos < 0 || b.pontos > TETO_PONTOS) return null;
  if (!SEMANA.test(b.semana)) return null;
  return { apelido, pontos: b.pontos, semana: b.semana };
}

/** início da semana (segunda 00:00 em Brasília) em ms */
const inicioSemana = (semana: string) => Date.parse(`${semana}T03:00:00Z`);

/** pontos que o servidor aceita gravar: nunca descem e sobem no máximo RITMO por minuto desde o último envio */
export function pontosPermitidos(pedido: number, semana: string, atual: { pontos?: number; em?: string } | undefined, agora = Date.now()) {
  const base = atual?.pontos ?? 0;
  const ultimo = atual?.em ? Date.parse(atual.em) : NaN;
  const desde = Number.isFinite(ultimo) ? ultimo : inicioSemana(semana);
  const minutos = Math.max(0, (agora - desde) / 60_000);
  return Math.max(base, Math.min(pedido, TETO_PONTOS, base + Math.floor(minutos * RITMO)));
}

let cache: { semana: string; em: number; top: { apelido: string; pontos: number }[]; total: number } | null = null;

export function rotasRanking() {
  const r = express.Router();
  r.post('/api/ranking', express.json({ limit: '1kb' }), async (req: Request, res: Response) => {
    const u = await usuario(req);
    if (!u) return res.status(401).json({ erro: 'Entre com sua conta para participar.' });
    const v = validarEnvio(req.body);
    if (!v) return res.status(400).json({ erro: 'Apelido ou pontos inválidos.' });
    // só a semana corrente (tolera a virada de semana por fuso)
    const sem = semanaAtual();
    const ontem = semanaAtual(Date.now() - 86400_000);
    if (v.semana !== sem && v.semana !== ontem) return res.status(400).json({ erro: 'Semana inválida.' });
    try {
      const { db } = await admin();
      const ref = db.collection('ranking').doc(v.semana).collection('alunos').doc(u.uid);
      const atual = (await ref.get()).data() as { pontos?: number; em?: string } | undefined;
      // pontos só sobem dentro da semana (vários aparelhos: vale o maior), no ritmo máximo permitido
      const agora = Date.now();
      await ref.set({ apelido: v.apelido, pontos: pontosPermitidos(v.pontos, v.semana, atual, agora), em: new Date(agora).toISOString() });
      cache = null;
      res.status(204).end();
    } catch (e) {
      console.error('ranking', e);
      res.status(502).json({ erro: 'Não foi possível enviar agora.' });
    }
  });

  r.delete('/api/ranking', async (req: Request, res: Response) => {
    const u = await usuario(req);
    if (!u) return res.status(401).end();
    try {
      const { db } = await admin();
      await db.collection('ranking').doc(semanaAtual()).collection('alunos').doc(u.uid).delete();
      cache = null;
      res.status(204).end();
    } catch (e) {
      console.error('ranking sair', e);
      res.status(502).end();
    }
  });

  r.get('/api/ranking', async (req: Request, res: Response) => {
    try {
      const { db } = await admin();
      const semana = semanaAtual();
      const col = db.collection('ranking').doc(semana).collection('alunos');
      if (!cache || cache.semana !== semana || Date.now() - cache.em > 60_000) {
        const [top, total] = await Promise.all([col.orderBy('pontos', 'desc').limit(20).get(), col.count().get()]);
        cache = { semana, em: Date.now(), top: top.docs.map(d => ({ apelido: String(d.get('apelido')), pontos: Number(d.get('pontos')) })), total: total.data().count };
      }
      // posição do próprio aluno (se participa)
      let eu: { posicao: number; pontos: number; apelido: string } | null = null;
      const u = await usuario(req);
      if (u) {
        const meu = (await col.doc(u.uid).get()).data() as { pontos: number; apelido: string } | undefined;
        if (meu) eu = { posicao: (await col.where('pontos', '>', meu.pontos).count().get()).data().count + 1, pontos: meu.pontos, apelido: meu.apelido };
      }
      res.json({ semana, top: cache.top, total: cache.total, eu });
    } catch (e) {
      console.error('ranking get', e);
      res.status(502).json({ erro: 'Ranking indisponível.' });
    }
  });
  return r;
}

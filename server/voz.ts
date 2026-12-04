/**
 * Voz do paciente: GET /api/voz?v=<voz>&r=<ritmo>&t=<texto> devolve um MP3 com voz neural (Google Chirp 3 HD).
 * Só sintetiza pares (voz, texto) que saem do roteiro dos casos (lista permitida), então a rota não serve
 * como sintetizador aberto. Cada áudio é gerado uma vez: fica em memória e no Firestore (coleção vozCache).
 * Sem credencial do Google (ex.: desenvolvimento local) responde 503 e o app usa a voz do aparelho.
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { anamnese, fala, type Estacao } from '../src/osce/engine';
import { bancoDoCaso, responder, type CasoAnamnese } from '../src/osce/anamnese';
import { FALAS_FIXAS, RITMOS, textoFalado, VOZES, vozDoPaciente, type Sexo } from '../src/osce/vozTexto';
import { admin } from './assinatura';

const OSCE = process.env.CONTEUDO_OSCE || path.join(process.cwd(), 'src/data/osce/stations.json');
const ANAMNESE = process.env.CONTEUDO_ANAMNESE || path.join(process.cwd(), 'src/data/osce/anamnese.json');
const MAX_TEXTO = 900;
const ACOES = ['apresentar', 'explicar', 'consentimento', 'privacidade', 'dor', 'queixa', 'agradecer'] as const;

export const chaveVoz = (voz: string, ritmo: string, texto: string) => `${voz}|${ritmo}|${texto}`;

/** Todos os pares (voz, ritmo, texto) que o app pode pedir. */
export function falasPermitidas(estacoes: Estacao[], casos: CasoAnamnese[]): Set<string> {
  const ok = new Set<string>();
  const add = (id: string, sexo: Sexo, idade: number, textos: string[]) => {
    const { voz, ritmo } = vozDoPaciente(id, sexo, idade);
    for (const t of [...textos, ...FALAS_FIXAS]) {
      const f = textoFalado(t, sexo);
      if (f) ok.add(chaveVoz(voz, ritmo, f));
    }
  };
  for (const e of estacoes) {
    if (!e.paciente) continue;
    add(e.id, e.paciente.sexo, e.paciente.idade, [...ACOES.map(a => fala(e, a)), ...anamnese(e).map(p => p.resposta)]);
  }
  for (const c of casos) {
    const ids = new Set([...Object.keys(c.respostas ?? {}), ...bancoDoCaso(c).map(p => p.id)]);
    add(c.id, c.paciente.sexo, c.paciente.idade, [...ids].map(id => responder(c, id)));
  }
  return ok;
}

let permitidas: Set<string> | null = null;
const carregar = () =>
  (permitidas ??= falasPermitidas(JSON.parse(fs.readFileSync(OSCE, 'utf8')) as Estacao[], JSON.parse(fs.readFileSync(ANAMNESE, 'utf8')) as CasoAnamnese[]));

/* ---------- credencial (conta de serviço do Cloud Run, pelo servidor de metadados) ---------- */
let token: { valor: string; ate: number } | null = null;
async function tokenGoogle(): Promise<string | null> {
  if (process.env.VOZ_TOKEN) return process.env.VOZ_TOKEN;
  if (token && token.ate > Date.now() + 60_000) return token.valor;
  try {
    const r = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', {
      headers: { 'Metadata-Flavor': 'Google' },
      signal: AbortSignal.timeout(2000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { access_token: string; expires_in: number };
    token = { valor: j.access_token, ate: Date.now() + j.expires_in * 1000 };
    return token.valor;
  } catch {
    return null;
  }
}

async function sintetizar(voz: string, ritmo: string, texto: string): Promise<Buffer | null> {
  const tk = await tokenGoogle();
  if (!tk) return null;
  const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text: texto },
      voice: { languageCode: 'pt-BR', name: `pt-BR-Chirp3-HD-${voz}` },
      audioConfig: { audioEncoding: 'MP3', speakingRate: Number(ritmo) },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) {
    console.error('voz: TTS', r.status, (await r.text()).slice(0, 300));
    return null;
  }
  const { audioContent } = (await r.json()) as { audioContent: string };
  return Buffer.from(audioContent, 'base64');
}

/* ---------- cache: memória (LRU simples) + Firestore ---------- */
const memoria = new Map<string, Buffer>();
const MAX_MEMORIA = 400;
const lembrar = (id: string, mp3: Buffer) => {
  memoria.delete(id);
  memoria.set(id, mp3);
  if (memoria.size > MAX_MEMORIA) memoria.delete(memoria.keys().next().value!);
};
const emAndamento = new Map<string, Promise<Buffer | null>>();

async function audio(voz: string, ritmo: string, texto: string): Promise<Buffer | null> {
  const id = crypto.createHash('sha256').update(chaveVoz(voz, ritmo, texto)).digest('hex').slice(0, 40);
  const m = memoria.get(id);
  if (m) return lembrar(id, m), m;
  const p = emAndamento.get(id);
  if (p) return p;
  const tarefa = (async () => {
    let db: import('firebase-admin/firestore').Firestore | null = null;
    try {
      db = (await admin()).db;
      const doc = await db.collection('vozCache').doc(id).get();
      const salvo = doc.exists ? (doc.get('mp3') as Buffer | undefined) : undefined;
      if (salvo?.length) return lembrar(id, Buffer.from(salvo)), Buffer.from(salvo);
    } catch {
      db = null;
    }
    const mp3 = await sintetizar(voz, ritmo, texto);
    if (!mp3) return null;
    lembrar(id, mp3);
    db?.collection('vozCache').doc(id).set({ mp3, voz, ritmo, texto: texto.slice(0, 300), em: Date.now() }).catch(err => console.error('voz: cache', err?.message));
    return mp3;
  })().finally(() => emAndamento.delete(id));
  emAndamento.set(id, tarefa);
  return tarefa;
}

export function rotasVoz() {
  const r = express.Router();
  r.get('/api/voz', async (req: Request, res: Response) => {
    const voz = String(req.query.v ?? '');
    const ritmo = String(req.query.r ?? '1');
    const texto = String(req.query.t ?? '').trim();
    if (!VOZES.has(voz) || !RITMOS.has(ritmo) || !texto || texto.length > MAX_TEXTO) return res.status(400).end();
    if (!carregar().has(chaveVoz(voz, ritmo, texto))) return res.status(404).end();
    try {
      const mp3 = await audio(voz, ritmo, texto);
      if (!mp3) return res.status(503).end();
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.end(mp3);
    } catch (err) {
      console.error('voz:', (err as Error).message);
      res.status(503).end();
    }
  });
  return r;
}

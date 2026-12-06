import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CABECALHOS, cabecalhosSeguranca, hashesInline, politicaCsp } from './http';

const TEMA = "document.documentElement.dataset.theme = 'dark';";
const HTML = `<html><head>
<script type="application/ld+json">{"@type":"WebSite"}</script>
<script>${TEMA}</script>
<script type="module" crossorigin src="/assets/index.js"></script>
</head></html>`;
const sha = (s: string) => `'sha256-${crypto.createHash('sha256').update(s).digest('base64')}'`;

async function subir(opts: Parameters<typeof cabecalhosSeguranca>[1]) {
  const app = express();
  cabecalhosSeguranca(app, opts);
  app.get('/ok', (_req, res) => res.json({ ok: true }));
  const srv = app.listen(0, '127.0.0.1');
  await new Promise(r => srv.once('listening', r));
  return { base: `http://127.0.0.1:${(srv.address() as AddressInfo).port}`, fechar: () => srv.close() };
}

describe('CSP', () => {
  it('só o script inline executável entra por hash (JSON-LD e scripts com src ficam de fora)', () => {
    expect(hashesInline(HTML)).toEqual([sha(TEMA)]);
  });

  it('política fecha o que não é usado e libera só as origens do app', () => {
    const p = politicaCsp([sha(TEMA)], 'exemplo.firebaseapp.com');
    const d = Object.fromEntries(p.split('; ').map(x => [x.split(' ')[0], x]));
    expect(d['default-src']).toBe("default-src 'self'");
    expect(d['script-src']).not.toContain("'unsafe-inline'");
    expect(d['script-src']).not.toContain("'unsafe-eval'");
    expect(d['script-src']).toContain(sha(TEMA));
    expect(d['script-src']).toContain('https://apis.google.com'); // login com Google (Firebase)
    expect(d['frame-src']).toContain('https://exemplo.firebaseapp.com');
    expect(d['frame-src']).toContain('https://drive.google.com'); // Biblioteca
    expect(d['connect-src']).toContain('blob:'); // texturas dos modelos 3D (GLTFLoader)
    expect(d['object-src']).toBe("object-src 'none'");
    expect(d['frame-ancestors']).toBe("frame-ancestors 'none'");
  });

  it('o script de tema do index.html real tem hash na política de produção', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    expect(hashesInline(html)).toHaveLength(1);
  });
});

describe('cabeçalhos de segurança', () => {
  let dev: Awaited<ReturnType<typeof subir>>;
  let prod: Awaited<ReturnType<typeof subir>>;
  beforeAll(async () => {
    const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csp-')), 'index.html');
    fs.writeFileSync(arq, HTML);
    dev = await subir({});
    prod = await subir({ indexHtml: arq });
  });
  afterAll(() => {
    dev.fechar();
    prod.fechar();
  });

  it('manda os cabeçalhos e não se identifica como Express', async () => {
    const r = await fetch(`${prod.base}/ok`);
    for (const [k, v] of Object.entries(CABECALHOS)) expect(r.headers.get(k)).toBe(v);
    expect(r.headers.get('x-powered-by')).toBeNull();
    expect(r.headers.get('permissions-policy')).toContain('microphone=(self)');
  });

  it('produção usa a CSP completa; desenvolvimento só o frame-ancestors (o Vite injeta scripts)', async () => {
    expect((await fetch(`${prod.base}/ok`)).headers.get('content-security-policy')).toBe(politicaCsp([sha(TEMA)]));
    expect((await fetch(`${dev.base}/ok`)).headers.get('content-security-policy')).toBe("frame-ancestors 'none'");
  });

  it('aceita relatórios de violação', async () => {
    const corpo = JSON.stringify({ 'csp-report': { 'violated-directive': 'script-src', 'blocked-uri': 'https://mal.example', 'document-uri': 'https://bulha.com.br/?x=1' } });
    const r = await fetch(`${prod.base}/api/csp`, { method: 'POST', headers: { 'Content-Type': 'application/csp-report' }, body: corpo });
    expect(r.status).toBe(204);
  });
});

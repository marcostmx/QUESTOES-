import type { AddressInfo } from 'net';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CABECALHOS, cabecalhosSeguranca } from './http';

describe('cabeçalhos de segurança', () => {
  let base = '';
  let fechar = () => {};
  beforeAll(async () => {
    const app = express();
    cabecalhosSeguranca(app);
    app.get('/ok', (_req, res) => res.json({ ok: true }));
    const srv = app.listen(0, '127.0.0.1');
    await new Promise(r => srv.once('listening', r));
    base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
    fechar = () => srv.close();
  });
  afterAll(() => fechar());

  it('manda os cabeçalhos e não se identifica como Express', async () => {
    const r = await fetch(`${base}/ok`);
    for (const [k, v] of Object.entries(CABECALHOS)) expect(r.headers.get(k)).toBe(v);
    expect(r.headers.get('x-powered-by')).toBeNull();
    expect(r.headers.get('permissions-policy')).toContain('microphone=(self)');
  });
});

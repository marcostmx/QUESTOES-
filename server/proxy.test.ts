import http from 'http';
import type { AddressInfo } from 'net';
import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configurarProxy, saltosConfiaveis } from './proxy';

async function ipVisto(xff: string) {
  const app = express();
  configurarProxy(app);
  app.get('/api/ip', (req, res) => { res.send(req.ip); });
  const srv = http.createServer(app).listen(0, '127.0.0.1');
  await new Promise(r => srv.once('listening', r));
  try {
    const r = await fetch(`http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/ip`, { headers: { 'X-Forwarded-For': xff } });
    return await r.text();
  } finally {
    srv.close();
  }
}

describe('proxy confiável', () => {
  afterEach(() => { delete process.env.PROXIES_CONFIAVEIS; vi.restoreAllMocks(); });

  it('ignora o IP forjado pelo cliente no início do X-Forwarded-For', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await ipVisto('6.6.6.6, 203.0.113.9')).toBe('203.0.113.9');
  });
  it('com load balancer, pula um salto a mais', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    process.env.PROXIES_CONFIAVEIS = '2';
    expect(await ipVisto('6.6.6.6, 203.0.113.9, 198.51.100.1')).toBe('203.0.113.9');
  });
  it('valor inválido volta para 1 salto', () => {
    expect(saltosConfiaveis(undefined)).toBe(1);
    expect(saltosConfiaveis('true')).toBe(1);
    expect(saltosConfiaveis('0')).toBe(1);
    expect(saltosConfiaveis('3')).toBe(3);
  });
});

import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { describe, expect, it } from 'vitest';

/**
 * Pacotes do servidor (pedido HTTP: corpo JSON, query string, IP do cliente; e o Firebase Admin) com falhas
 * conhecidas abaixo destas versões (npm audit, dez/2026). O teste impede voltar a uma versão vulnerável.
 */
const MINIMOS: Record<string, string> = {
  express: '4.22.3',
  'body-parser': '1.20.9', // DoS com bytes extras depois de um corpo comprimido
  qs: '6.16.1', // DoS na leitura da query string
  'proxy-addr': '2.0.8', // IP falsificado com endereço IPv4 mapeado em IPv6
  'firebase-admin': '14.5.1', // a 13 trazia uuid, gaxios e google-gax com falhas conhecidas
};
const DIRETOS = new Set(['express', 'firebase-admin']);

const req = createRequire(import.meta.url);
const versao = (pkg: string) => {
  // body-parser, qs e proxy-addr são resolvidos a partir do express, que é quem os usa
  // dependências diretas: lê da pasta (o firebase-admin não exporta o próprio package.json)
  if (DIRETOS.has(pkg)) return (JSON.parse(fs.readFileSync(path.join(process.cwd(), 'node_modules', pkg, 'package.json'), 'utf8')) as { version: string }).version;
  return (createRequire(req.resolve('express/package.json'))(`${pkg}/package.json`) as { version: string }).version;
};
const comparar = (a: string, b: string) => {
  const [x, y] = [a, b].map(v => v.split(/[.-]/).slice(0, 3).map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

describe('dependências do servidor sem falhas conhecidas', () => {
  for (const [pkg, min] of Object.entries(MINIMOS)) {
    it(`${pkg} >= ${min}`, () => {
      expect(comparar(versao(pkg), min)).toBeGreaterThanOrEqual(0);
    });
  }
});

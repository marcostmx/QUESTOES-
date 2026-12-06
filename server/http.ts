/**
 * Cabeçalhos de segurança em todas as respostas, incluindo a Content-Security-Policy (CSP).
 *
 * A CSP lista de onde o navegador pode carregar cada coisa; o resto é recusado (um script injetado não roda).
 * Origens externas que o app usa: Firebase (login com Google e Firestore), Google Fonts, Drive (Biblioteca)
 * e fotos de perfil do Google. 'wasm-unsafe-eval' é para o decodificador meshopt dos modelos 3D.
 * O único script inline do index.html (tema claro/escuro) entra pelo hash, calculado do build quando o servidor sobe.
 * Violações vão para POST /api/csp e aparecem nos logs do Cloud Run ("csp: ...").
 * Microfone só para o próprio site (reconhecimento de voz do OSCE).
 */
import crypto from 'crypto';
import fs from 'fs';
import express, { type Express, type Request, type Response } from 'express';
import firebaseConfig from '../firebase-applet-config.json';

export const CABECALHOS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)',
};

/** hashes (sha256) dos scripts inline executáveis do HTML; JSON-LD e scripts com src ficam de fora */
export function hashesInline(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const tipo = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1]?.toLowerCase();
    if (tipo && tipo !== 'module' && tipo !== 'text/javascript') continue;
    out.push(`'sha256-${crypto.createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  }
  return out;
}

/** política completa (produção); em desenvolvimento o Vite injeta scripts próprios e só vale o frame-ancestors */
export function politicaCsp(hashes: string[], authDomain = firebaseConfig.authDomain): string {
  const login = `https://${authDomain}`;
  return [
    "default-src 'self'",
    ["script-src 'self' 'wasm-unsafe-eval' https://apis.google.com", ...hashes].join(' '),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.googleusercontent.com",
    "media-src 'self' data: blob:",
    // blob:/data: — o GLTFLoader busca as texturas embutidas dos modelos 3D com fetch
    `connect-src 'self' blob: data: https://*.googleapis.com https://apis.google.com https://fonts.gstatic.com ${login}`,
    `frame-src ${login} https://drive.google.com https://docs.google.com`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'report-uri /api/csp',
  ].join('; ');
}

/** indexHtml: caminho do dist/index.html em produção (liga a CSP completa) */
export function cabecalhosSeguranca(app: Express, opts: { indexHtml?: string } = {}) {
  const html = opts.indexHtml && fs.existsSync(opts.indexHtml) ? fs.readFileSync(opts.indexHtml, 'utf8') : null;
  const csp = html != null ? politicaCsp(hashesInline(html)) : "frame-ancestors 'none'";
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    for (const [k, v] of Object.entries(CABECALHOS)) res.setHeader(k, v);
    res.setHeader('Content-Security-Policy', csp);
    next();
  });

  // relatórios de violação: registra resumido, no máximo 100 por hora em cada instância
  let janela = 0;
  let n = 0;
  app.post('/api/csp', express.json({ limit: '8kb', type: ['application/csp-report', 'application/json', 'application/reports+json'] }), (req: Request, res: Response) => {
    const r = (req.body?.['csp-report'] ?? req.body ?? {}) as Record<string, unknown>;
    const agora = Date.now();
    if (agora - janela > 3600_000) (janela = agora), (n = 0);
    if (n++ < 100) {
      const campo = (k: string) => String(r[k] ?? '').slice(0, 200);
      console.warn(`csp: ${campo('violated-directive') || campo('effective-directive')} bloqueou ${campo('blocked-uri') || '?'} em ${campo('document-uri').replace(/[?#].*/, '')}`);
    }
    res.status(204).end();
  });
}

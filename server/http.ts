/**
 * Cabeçalhos de segurança em todas as respostas. Sem CSP completa por enquanto (Firebase, fontes e Drive
 * precisariam de lista própria); só frame-ancestors, que impede outro site de embutir o Bulha (clickjacking).
 * Microfone só para o próprio site (reconhecimento de voz do OSCE).
 */
import type { Express } from 'express';

export const CABECALHOS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "frame-ancestors 'none'",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)',
};

export function cabecalhosSeguranca(app: Express) {
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    for (const [k, v] of Object.entries(CABECALHOS)) res.setHeader(k, v);
    next();
  });
}

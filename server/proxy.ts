/**
 * Quantos proxies na frente do app são confiáveis para ler o IP do aluno (limites de reporte e respostas).
 * `trust proxy: true` confiaria no X-Forwarded-For inteiro, que o cliente pode forjar e assim driblar os limites.
 * Cloud Run (URL própria ou mapeamento de domínio) acrescenta o IP real no fim do cabeçalho: 1 salto.
 * Com um load balancer HTTPS na frente, defina PROXIES_CONFIAVEIS=2.
 */
import type { Express, NextFunction, Request, Response } from 'express';

export function saltosConfiaveis(valor = process.env.PROXIES_CONFIAVEIS) {
  const n = Number(valor);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 1;
}

export function configurarProxy(app: Express) {
  const saltos = saltosConfiaveis();
  app.set('trust proxy', saltos);
  // registra uma vez quantas entradas o X-Forwarded-For traz (sem IPs), para conferir os saltos nos logs
  let registrado = false;
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (!registrado && req.path.startsWith('/api/')) {
      registrado = true;
      const n = String(req.headers['x-forwarded-for'] ?? '').split(',').filter(s => s.trim()).length;
      console.log(`proxy: X-Forwarded-For com ${n} entrada(s); confiando em ${saltos} salto(s)`);
    }
    next();
  });
}

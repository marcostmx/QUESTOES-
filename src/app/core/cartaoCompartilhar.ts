/**
 * Cartão de resultado em imagem (1080×1350, bom para WhatsApp, feed e story) desenhado em canvas.
 * Compartilha pelo menu do celular quando dá; senão, baixa o PNG.
 */
import { B1, B2, CORES, PALAVRA, PALAVRA_CAIXA } from './marca';

export interface DadosCartao {
  /** linha pequena no topo, ex.: "SIMULADOR OSCE" */
  rotulo: string;
  /** destaque grande, ex.: "92" ou "🔥 12" */
  destaque: string;
  /** complemento do destaque, ex.: "/100" ou "dias" */
  unidade?: string;
  titulo: string;
  subtitulo?: string;
  /** 0–1: desenha um anel de progresso em volta do destaque */
  progresso?: number;
  /** cor do anel / detalhes */
  cor?: string;
}

const W = 1080, H = 1350;
/** lilás da marca para rótulo, divisória e anel */
const OURO = CORES.b1Escuro;

/** logo Bulha (bulhas + nome em vetor) centrado em (cx, cy), com o nome em `alt` px de altura */
function desenharLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, alt: number) {
  const esc = alt / PALAVRA_CAIXA.h;
  const largPalavra = PALAVRA_CAIXA.w * esc;
  const lado = alt * 1.25, vao = alt * 0.35;
  const x0 = cx - (lado + vao + largPalavra) / 2;
  const k = lado / 64;
  const barra = (b: typeof B1, cor: string) => {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.roundRect(x0 + b.x * k, cy - lado / 2 + b.y * k, b.w * k, b.h * k, (b.w * k) / 2);
    ctx.fill();
  };
  barra(B1, '#ffffff');
  barra(B2, CORES.b2Escuro);
  ctx.save();
  ctx.translate(x0 + lado + vao - PALAVRA_CAIXA.x * esc, cy + alt / 2 - (PALAVRA_CAIXA.y + PALAVRA_CAIXA.h) * esc);
  ctx.scale(esc, esc);
  ctx.fillStyle = '#fbf8f2';
  ctx.fill(new Path2D(PALAVRA));
  ctx.restore();
}

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = [];
  let atual = '';
  for (const p of texto.split(/\s+/)) {
    const t = atual ? atual + ' ' + p : p;
    if (ctx.measureText(t).width > largura && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = t;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

export async function desenharCartao(d: DadosCartao): Promise<HTMLCanvasElement> {
  try {
    await document.fonts?.ready;
  } catch {
    /* segue com a fonte do sistema */
  }
  const fonte = '"Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  // fundo escuro com brilho quente
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#13112e');
  g.addColorStop(1, '#25206a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const brilho = ctx.createRadialGradient(W / 2, 560, 40, W / 2, 560, 620);
  brilho.addColorStop(0, 'rgba(251,139,124,0.22)');
  brilho.addColorStop(1, 'rgba(251,139,124,0)');
  ctx.fillStyle = brilho;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // topo
  ctx.fillStyle = OURO;
  ctx.font = `600 30px ${fonte}`;
  ctx.letterSpacing = '8px';
  ctx.fillText(d.rotulo.toUpperCase(), W / 2, 150);
  ctx.letterSpacing = '0px';
  ctx.fillRect(W / 2 - 40, 185, 80, 3);

  // anel + destaque
  const cy = 560, r = 230;
  if (d.progresso != null) {
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(W / 2, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = d.cor ?? OURO;
    ctx.beginPath();
    ctx.arc(W / 2, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.005, Math.min(1, d.progresso)));
    ctx.stroke();
  }
  ctx.fillStyle = '#fbf8f2';
  let tam = 220;
  ctx.font = `600 ${tam}px ${fonte}`;
  while (ctx.measureText(d.destaque).width > 2 * r - 60 && tam > 90) ctx.font = `600 ${(tam -= 10)}px ${fonte}`;
  ctx.fillText(d.destaque, W / 2, cy + tam * 0.35);
  if (d.unidade) {
    ctx.fillStyle = 'rgba(251,248,242,0.6)';
    ctx.font = `500 44px ${fonte}`;
    ctx.fillText(d.unidade, W / 2, cy + tam * 0.35 + 80);
  }

  // título e subtítulo
  ctx.fillStyle = '#fbf8f2';
  ctx.font = `600 58px ${fonte}`;
  let y = 930;
  for (const l of quebrar(ctx, d.titulo, W - 160).slice(0, 2)) {
    ctx.fillText(l, W / 2, y);
    y += 70;
  }
  if (d.subtitulo) {
    ctx.fillStyle = 'rgba(251,248,242,0.7)';
    ctx.font = `400 38px ${fonte}`;
    for (const l of quebrar(ctx, d.subtitulo, W - 200).slice(0, 3)) {
      ctx.fillText(l, W / 2, y + 10);
      y += 52;
    }
  }

  // rodapé
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(120, H - 170, W - 240, 2);
  desenharLogo(ctx, W / 2, H - 112, 52);
  ctx.fillStyle = CORES.b2Escuro;
  ctx.font = `500 26px ${fonte}`;
  ctx.letterSpacing = '5px';
  ctx.fillText('OSCE · QUESTÕES · ANATOMIA 3D', W / 2, H - 46);
  ctx.letterSpacing = '0px';
  return c;
}

/** abre o menu de compartilhar com a imagem (e o texto); sem suporte, baixa o arquivo */
export async function compartilharCartao(d: DadosCartao, texto?: string): Promise<'compartilhou' | 'baixou' | 'cancelou'> {
  const c = await desenharCartao(d);
  const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png'));
  if (!blob) return 'cancelou';
  const arquivo = new File([blob], 'bulha.png', { type: 'image/png' });
  const url = `${location.origin}${location.pathname}`;
  try {
    if (navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo], text: texto ? `${texto}\n${url}` : url });
      return 'compartilhou';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelou';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'bulha.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'baixou';
}

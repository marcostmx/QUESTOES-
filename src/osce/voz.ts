/*
 * Voz do paciente: voz neural gerada no servidor (/api/voz, Google Chirp 3 HD), com cache.
 * Se o servidor não responder (offline, sem credencial), usa a síntese de fala do aparelho.
 */
import { storage } from '../app/core/store';
import { textoFalado, urlVoz, vozDoPaciente, type Sexo } from './vozTexto';

const KEY = 'pr.v2.osce.voz';
let ligada = storage.read<boolean>(KEY) ?? true;
let vozes: SpeechSynthesisVoice[] = [];

const temNavegador = () => typeof window !== 'undefined';
const temSintese = () => temNavegador() && 'speechSynthesis' in window;
if (temSintese()) {
  const carrega = () => (vozes = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith('pt')));
  carrega();
  speechSynthesis.addEventListener?.('voiceschanged', carrega);
}

/* Um único elemento de áudio, liberado no primeiro toque (o iOS só toca som depois de um gesto). */
let el: HTMLAudioElement | null = null;
const SILENCIO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
function audio() {
  if (!el && temNavegador() && typeof Audio !== 'undefined') {
    el = new Audio();
    el.preload = 'auto';
  }
  return el;
}
if (temNavegador()) {
  const liberar = () => {
    const a = audio();
    if (a && !a.src) {
      a.src = SILENCIO;
      a.play().catch(() => {});
    }
    window.removeEventListener('pointerdown', liberar, true);
  };
  window.addEventListener('pointerdown', liberar, true);
}

/** Servidor sem voz neural (503/erro de rede seguidos): não insiste nesta sessão. */
let servidorFalhou = false;
let falhas = 0;
let pedido = 0;

function falarAparelho(texto: string, sexo: Sexo, idade: number) {
  if (!temSintese()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'pt-BR';
  const br = vozes.filter(v => /pt-BR|pt_BR/i.test(v.lang));
  const pool = br.length ? br : vozes;
  const fem = pool.find(v => /female|feminin|luciana|francisca|maria|vit[óo]ria|camila|let[íi]cia/i.test(v.name));
  const masc = pool.find(v => /male|masculin|daniel|ant[ôo]nio|felipe|ricardo/i.test(v.name) && !/female/i.test(v.name));
  u.voice = (sexo === 'F' ? fem : masc) ?? pool[0] ?? null;
  u.pitch = (sexo === 'F' ? 1.15 : 0.85) - (idade > 65 ? 0.1 : 0);
  u.rate = idade > 65 ? 0.9 : 1;
  speechSynthesis.speak(u);
}

function parar() {
  pedido++;
  if (el && !el.paused) el.pause();
  if (temSintese()) speechSynthesis.cancel();
}

export const voz = {
  suportada: temNavegador,
  get ligada() { return ligada && temNavegador(); },
  alternar() {
    ligada = !ligada;
    storage.write(KEY, ligada);
    if (!ligada) parar();
    return ligada;
  },
  /**
   * Fala o texto do roteiro com a voz deste paciente (`chave` = id do caso: a mesma voz do começo ao fim).
   * O texto é o do roteiro; a concordância e o "doutor" são ajustados aqui.
   */
  falar(texto: string, sexo: Sexo, idade: number, chave: string) {
    if (!this.ligada) return;
    const t = textoFalado(texto, sexo);
    if (!t) return;
    parar();
    const a = audio();
    if (servidorFalhou || !a || (typeof navigator !== 'undefined' && navigator.onLine === false)) return falarAparelho(t, sexo, idade);
    const meu = pedido;
    const { voz: v, ritmo } = vozDoPaciente(chave, sexo, idade);
    const cair = () => {
      if (meu !== pedido) return;
      if (++falhas >= 2) servidorFalhou = true;
      falarAparelho(t, sexo, idade);
    };
    a.onerror = cair;
    a.onplaying = () => (falhas = 0);
    a.src = urlVoz(t, v, ritmo);
    a.play().catch(err => {
      // NotAllowedError = sem gesto do usuário ainda (não é falha do servidor)
      if ((err as DOMException)?.name === 'NotAllowedError') { if (meu === pedido) falarAparelho(t, sexo, idade); }
      else if ((err as DOMException)?.name !== 'AbortError') cair();
    });
  },
  /** Gera de antemão os áudios que devem tocar logo (a primeira síntese leva ~1 s; depois fica em cache). */
  preparar(textos: string[], sexo: Sexo, idade: number, chave: string) {
    if (!this.ligada || servidorFalhou || typeof fetch === 'undefined') return;
    const { voz: v, ritmo } = vozDoPaciente(chave, sexo, idade);
    const lista = [...new Set(textos.map(x => textoFalado(x, sexo)).filter(Boolean))];
    let i = 0;
    const prox = () => {
      if (i >= lista.length || servidorFalhou) return;
      fetch(urlVoz(lista[i++], v, ritmo)).then(r => { if (r.status === 503) servidorFalhou = true; }).catch(() => {}).finally(prox);
    };
    prox();
    prox();
  },
  parar,
};

/**
 * Uso offline: registra o service worker (só no build de produção) e, depois
 * que as questões da prova atual carregam, baixa em segundo plano os chunks das
 * outras provas e as imagens das questões, para tudo abrir sem internet.
 */
import { CURRENT_EXAM } from '../../data/schema';
import { loadAllExams, loadExam } from './bank';

/** espera o navegador ficar ocioso (não disputa rede e CPU com a abertura do app) */
const ocioso = () => new Promise<void>(r => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 8000 }) : setTimeout(r, 4000)));
/** modo economia de dados ou rede lenta: não baixa as outras provas em segundo plano */
const economia = () => {
  const c = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (c.saveData === true || /(^|-)2g|3g/.test(c.effectiveType ?? ''));
};

/** na página de vendas não baixa o banco nem as imagens: espera a pessoa entrar no app */
const noApp = () =>
  new Promise<void>(r => {
    const vitrine = () => /^#\/?conheca/.test(location.hash);
    if (!vitrine()) return r();
    const ver = () => !vitrine() && (window.removeEventListener('hashchange', ver), r());
    window.addEventListener('hashchange', ver);
  });

export function setupOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(noApp)
      .then(() => loadExam(CURRENT_EXAM))
      .then(() => ocioso())
      .then(() => (economia() ? [] : loadAllExams()))
      .then(exams => {
        const images = new Set(exams.flat().map(q => q.image).filter((i): i is string => !!i && i.startsWith('/')));
        // uma de cada vez, sem atrapalhar o uso do app
        let chain = Promise.resolve();
        images.forEach(src => {
          chain = chain.then(() => fetch(src).then(() => undefined, () => undefined));
        });
      })
      .catch(() => {
        /* sem service worker: o app segue funcionando online */
      });
  });
}

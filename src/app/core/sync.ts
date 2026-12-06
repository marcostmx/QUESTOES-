/**
 * Sincronização entre dispositivos via Firebase (login Google + Firestore).
 * Documento: users/{uid}/sync/study-v2  →  { userId, progress, dailyHistory, rpg, lastDevice, updatedAt }
 * Os nomes dos campos seguem as regras de segurança em firestore.rules.
 */
import { useEffect, useSyncExternalStore } from 'react';
import type { User } from 'firebase/auth';
import type { StudyData } from './study';
import { study } from './store';
import { rpg } from './rpg';

export interface SyncState {
  user: { uid: string; name: string; email: string; photo?: string } | null;
  status: 'idle' | 'syncing' | 'error' | 'offline';
  lastSync: number | null;
  error?: string;
  ready: boolean;
}

let state: SyncState = { user: null, status: 'idle', lastSync: null, ready: false };
const listeners = new Set<() => void>();
const set = (patch: Partial<SyncState>) => {
  state = { ...state, ...patch };
  listeners.forEach(l => l());
};

const DOC_ID = 'study-v2';

// Firebase é carregado sob demanda para não pesar a abertura do app.
const carregar = () =>
  Promise.all([import('../../firebase'), import('firebase/auth'), import('firebase/firestore')]).then(
    ([base, auth, store]) => ({ ...base, ...auth, ...store }),
  );
type Fb = Awaited<ReturnType<typeof carregar>>;
let fbPromessa: Promise<Fb> | null = null;
/** módulos já carregados e login pronto (sessão restaurada; no Safari/celular o Firebase já prepara o pop-up) */
let fbPronto: Fb | null = null;
const fb = () =>
  (fbPromessa ??= carregar().then(
    async m => {
      await m.auth.authStateReady?.().catch(() => {});
      return (fbPronto = m);
    },
    e => {
      fbPromessa = null; // tenta de novo no próximo pedido
      throw e;
    },
  ));

/**
 * Baixa o Firebase antes do toque em "Entrar". O Safari do iPhone só deixa abrir o pop-up de login logo após o
 * toque; se o app ainda precisar baixar ~800 KB nesse meio-tempo, a janela é bloqueada. Chame ao mostrar um botão de login.
 */
export function prepararLogin() {
  fb().catch(() => {});
}

/** prepara o login enquanto um botão de "Entrar" está na tela (depois de 1,5 s, para não atrasar a abertura da página) */
export function usePrepararLogin(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;
    const t = setTimeout(prepararLogin, 1500);
    return () => clearTimeout(t);
  }, [ativo]);
}

const deviceName = () => {
  const ua = navigator.userAgent;
  if (/iPhone|iPad/.test(ua)) return 'iOS';
  if (/Android/.test(ua)) return 'Android';
  if (/Mac/.test(ua)) return 'Mac';
  if (/Windows/.test(ua)) return 'Windows';
  return 'Navegador';
};

let unsubscribeDoc: (() => void) | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let currentUid: string | null = null;

async function push(data: StudyData) {
  if (!currentUid) return;
  set({ status: 'syncing' });
  try {
    const { db, doc, setDoc } = await fb();
    await setDoc(doc(db, 'users', currentUid, 'sync', DOC_ID), {
      userId: currentUid,
      progress: data.questions,
      dailyHistory: data.days,
      rpg: rpg.get(),
      lastDevice: deviceName(),
      updatedAt: Date.now(),
    });
    set({ status: 'idle', lastSync: Date.now(), error: undefined });
  } catch (e: any) {
    set({ status: navigator.onLine ? 'error' : 'offline', error: e?.message ?? String(e) });
  }
}

function schedulePush() {
  if (!currentUid) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => push(study.get()), 2500);
}

async function attach(user: User) {
  currentUid = user.uid;
  set({
    user: { uid: user.uid, name: user.displayName ?? 'Estudante', email: user.email ?? '', photo: user.photoURL ?? undefined },
    status: 'syncing',
  });
  const { db, doc, getDoc, onSnapshot, setDoc } = await fb();
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      { userId: user.uid, email: user.email ?? '', displayName: user.displayName ?? '', photoURL: user.photoURL ?? '', lastDevice: deviceName() },
      { merge: true },
    );
    const ref = doc(db, 'users', user.uid, 'sync', DOC_ID);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      study.mergeRemote(fromDoc(snap.data()));
      rpg.mergeRemote(snap.data().rpg);
    }
    await push(study.get());
    unsubscribeDoc?.();
    unsubscribeDoc = onSnapshot(ref, s => {
      if (s.exists() && !s.metadata.hasPendingWrites) {
        study.mergeRemote(fromDoc(s.data()));
        rpg.mergeRemote(s.data().rpg);
      }
    });
  } catch (e: any) {
    set({ status: 'error', error: e?.message ?? String(e) });
  }
}

function fromDoc(d: any): StudyData {
  return { version: 2, questions: d?.progress ?? {}, days: d?.dailyHistory ?? {} };
}

let started = false;
let ouvindo = false;
const LOGADO = 'pr.v2.logado';
const marcarLogado = (v: boolean) => {
  try {
    if (v) localStorage.setItem(LOGADO, '1');
    else localStorage.removeItem(LOGADO);
  } catch { /* sem armazenamento */ }
};
const jaLogou = () => {
  try {
    return localStorage.getItem(LOGADO) === '1';
  } catch {
    return false;
  }
};
/** sessão do Firebase salva neste navegador (sem baixar o SDK): banco IndexedDB criado pelo Auth */
async function temSessaoSalva(): Promise<boolean> {
  try {
    const dbs = await indexedDB.databases?.();
    return !!dbs?.some(d => d.name === 'firebaseLocalStorageDb');
  } catch {
    return false;
  }
}

/** Liga o Firebase e passa a ouvir o login (carrega ~800 KB: só quando há ou haverá conta). */
function ouvirAuth() {
  if (ouvindo) return;
  ouvindo = true;
  fb()
    .then(({ auth, onAuthStateChanged }) => {
      onAuthStateChanged(auth, user => {
        set({ ready: true });
        if (user) {
          marcarLogado(true);
          void attach(user);
        } else {
          marcarLogado(false);
          currentUid = null;
          unsubscribeDoc?.();
          unsubscribeDoc = null;
          set({ user: null, status: 'idle' });
        }
      });
    })
    .catch(e => set({ ready: true, status: 'error', error: String(e) }));
}

/** Inicia a escuta de login. Quem nunca entrou não baixa o Firebase até tocar em "Entrar". */
export function startSync() {
  if (started) return;
  started = true;
  study.onLocalChange(schedulePush);
  rpg.onLocalChange(schedulePush);
  if (jaLogou()) return ouvirAuth();
  void temSessaoSalva().then(tem => (tem ? ouvirAuth() : set({ ready: true })));
}

export async function login(): Promise<string | null> {
  const esperou = !fbPronto;
  try {
    ouvirAuth();
    // com o Firebase já pronto, o pop-up abre ainda dentro do toque (sem esperar nada antes)
    const m = fbPronto ?? (await fb());
    await m.signInWithPopup(m.auth, m.googleProvider);
    marcarLogado(true);
    return null;
  } catch (e: any) {
    const code = e?.code ?? '';
    if (code.includes('popup-closed') || code.includes('cancelled-popup')) return 'Login cancelado.';
    // o carregamento demorou e o navegador deixou de considerar o toque: agora já está pronto
    if (code.includes('popup-blocked') && esperou) return 'Login preparado. Toque em "Entrar" de novo para abrir a janela do Google.';
    if (code.includes('popup-blocked')) return 'O navegador bloqueou a janela de login. Permita pop-ups e tente de novo.';
    if (code.includes('unauthorized-domain')) return 'Este endereço não está autorizado no Firebase (Authentication → Domínios autorizados).';
    if (code.includes('network')) return 'Sem conexão com a internet.';
    return e?.message ?? 'Não foi possível entrar.';
  }
}

export async function logout() {
  const { auth, signOut } = await fb();
  await signOut(auth);
}

export async function syncNow() {
  if (pushTimer) clearTimeout(pushTimer);
  await push(study.get());
}

/** usuário logado agora (sem esperar o Firebase) */
export const usuarioAtual = () => state.user;

export function useSync(): SyncState {
  return useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

/** Token do usuário logado, para chamadas ao servidor (assinatura). */
export async function idToken(): Promise<string | null> {
  if (!ouvindo) return null; // ninguém logado neste aparelho: não carrega o Firebase só para isso
  try {
    const { auth } = await fb();
    await auth.authStateReady?.(); // espera a sessão salva ser restaurada
    return auth.currentUser ? await auth.currentUser.getIdToken() : null;
  } catch {
    return null;
  }
}

// só em desenvolvimento: permite aos testes de navegador simular um usuário logado
if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__usuarioDeTeste = (u: SyncState['user']) => set({ user: u, ready: true });

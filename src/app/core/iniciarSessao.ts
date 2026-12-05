import type { ExamId } from '../../data/schema';
import { navigate } from '../router';
import { sessions, type SessionKind, type StartOptions } from './session';

/** Abre uma sessão de questões. Fica fora de SessionPage para as telas que só a iniciam não puxarem a tela da sessão. */
export function startSession(kind: SessionKind, title: string, ids: string[], index = 0, exam?: ExamId, opts?: StartOptions) {
  sessions.start(kind, title, ids, index, exam, opts);
  navigate('sessao');
}

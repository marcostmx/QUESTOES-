/* Ranking semanal opcional (apelido, sem e-mail). Pontos = acertos da semana + 10 por estação de OSCE concluída. */
import { useEffect, useMemo, useState } from 'react';
import { Medal, Users } from 'lucide-react';
import { useOsceHistory } from '../../osce/history';
import { storage, usePrefs, useStudy } from '../core/store';
import { idToken, login, usePrepararLogin, useSync } from '../core/sync';
import { Button, Card, cx, toast } from '../ui';
import { pontosDaSemana, semanaRanking } from '../core/ranking';

const KEY = 'pr.v2.ranking';
interface Placar { semana: string; top: { apelido: string; pontos: number }[]; total: number; eu: { posicao: number; pontos: number; apelido: string } | null }

export function RankingSemanal() {
  const { modoFoco } = usePrefs();
  const { user, ready } = useSync();
  usePrepararLogin(ready && !user && !modoFoco);
  const data = useStudy();
  const osce = useOsceHistory();
  const [cfg, setCfg] = useState(() => storage.read<{ apelido: string }>(KEY));
  const [apelido, setApelido] = useState(cfg?.apelido ?? '');
  const [placar, setPlacar] = useState<Placar | null>(null);
  const [erro, setErro] = useState(false);
  const pontos = useMemo(() => pontosDaSemana(data.days, osce), [data.days, osce]);

  const cab = async (): Promise<Record<string, string>> => {
    const t = await idToken();
    return t ? { Authorization: `Bearer ${t}` } : {};
  };
  const carregar = async () => {
    try {
      const r = await fetch('/api/ranking', { headers: await cab() });
      if (!r.ok) throw new Error();
      setPlacar(await r.json());
      setErro(false);
    } catch {
      setErro(true);
    }
  };
  const enviar = async (nome: string) => {
    const r = await fetch('/api/ranking', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await cab()) }, body: JSON.stringify({ apelido: nome, pontos, semana: semanaRanking() }) }).catch(() => null);
    if (!r?.ok) {
      toast(((await r?.json().catch(() => null)) as { erro?: string } | null)?.erro ?? 'Não foi possível enviar agora.');
      return false;
    }
    return true;
  };

  // participante: envia os pontos (quando mudam) e atualiza o placar
  useEffect(() => {
    if (!cfg || !user) return;
    void enviar(cfg.apelido).then(() => carregar());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg?.apelido, user?.uid, pontos]);

  if (modoFoco) return null;

  const entrar = async () => {
    const nome = apelido.trim();
    if (nome.length < 3) return toast('Escolha um apelido de 3 a 20 caracteres.');
    if (!(await enviar(nome))) return;
    storage.write(KEY, { apelido: nome });
    setCfg({ apelido: nome });
  };
  const sair = async () => {
    await fetch('/api/ranking', { method: 'DELETE', headers: await cab() }).catch(() => null);
    storage.write(KEY, null);
    setCfg(null);
    setPlacar(null);
    toast('Você saiu do ranking desta semana.');
  };

  return (
    <Card className="mb-8 p-5">
      <div className="mb-3 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Users className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">Ranking da semana (opcional)</p>
          <p className="text-[12.5px] text-ink-2">Pontos = acertos nas questões + 10 por estação de OSCE concluída. Recomeça toda segunda. Você aparece só pelo apelido; dá para sair quando quiser.</p>
        </div>
      </div>
      {!user ? (
        <Button size="sm" onClick={() => void login()}>Entrar com a conta para participar</Button>
      ) : !cfg ? (
        <div className="flex flex-wrap items-center gap-2">
          <input value={apelido} onChange={e => setApelido(e.target.value)} maxLength={20} placeholder="Seu apelido (sem nome real, se preferir)"
            className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3 text-[14px] text-ink outline-none placeholder:text-ink-3 focus:border-accent" />
          <Button variant="primary" onClick={entrar}>Participar</Button>
        </div>
      ) : (
        <>
          <p className="mb-3 text-[13.5px]">
            Você: <b>{cfg.apelido}</b> · <b className="tabular">{pontos}</b> pontos{placar?.eu ? <> · <b>{placar.eu.posicao}º</b> de {placar.total}</> : ''}
          </p>
          {erro ? <p className="text-[13px] text-ink-3">Ranking indisponível agora.</p> : placar && (
            <ol className="divide-y divide-line rounded-xl border border-line">
              {placar.top.map((x, i) => (
                <li key={i} className={cx('flex items-center gap-3 px-3 py-2 text-[13.5px]', placar.eu && i + 1 === placar.eu.posicao && 'bg-accent-soft font-semibold')}>
                  <span className="tabular w-6 text-right text-ink-3">{i < 3 ? <Medal className={cx('ml-auto size-4', i === 0 ? 'text-warn' : 'text-ink-3')} /> : `${i + 1}º`}</span>
                  <span className="min-w-0 flex-1 truncate">{x.apelido}</span>
                  <span className="tabular text-ink-2">{x.pontos}</span>
                </li>
              ))}
              {!placar.top.length && <li className="px-3 py-3 text-[13px] text-ink-3">Ninguém pontuou ainda nesta semana.</li>}
            </ol>
          )}
          <button type="button" onClick={sair} className="mt-3 text-[12.5px] font-semibold text-ink-3 hover:text-ink">Sair do ranking</button>
        </>
      )}
    </Card>
  );
}

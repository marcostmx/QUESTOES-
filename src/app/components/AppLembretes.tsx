/* Conta → "App e lembretes": instalar o app e ligar o lembrete diário (notificação e/ou calendário). */
import { useState } from 'react';
import { Bell, BellOff, CalendarPlus, Download, Share, SquarePlus } from 'lucide-react';
import {
  ativarNotificacoes, baixarCalendario, desativarNotificacoes, instalar, lerLembrete, notificacaoSuportada, useInstalacao,
} from '../core/lembrete';
import { Button, Card, cx, toast } from '../ui';

export function PassosIOS() {
  return (
    <ol className="space-y-1.5 text-[13.5px] text-ink-2">
      <li className="flex items-center gap-2"><span className="font-semibold text-ink">1.</span> Abra este site no <b className="text-ink">Safari</b>.</li>
      <li className="flex items-center gap-2"><span className="font-semibold text-ink">2.</span> Toque em <Share className="size-4" /> <b className="text-ink">Compartilhar</b>.</li>
      <li className="flex items-center gap-2"><span className="font-semibold text-ink">3.</span> Escolha <SquarePlus className="size-4" /> <b className="text-ink">Adicionar à Tela de Início</b>.</li>
    </ol>
  );
}

export function AppLembretes() {
  const inst = useInstalacao();
  const [pref, setPref] = useState(lerLembrete);
  const [ocupado, setOcupado] = useState(false);

  const ligar = async () => {
    setOcupado(true);
    const r = await ativarNotificacoes(pref.hora);
    setOcupado(false);
    setPref(lerLembrete());
    if (r === 'ok') toast(`Lembrete ligado para as ${pref.hora}h nos dias em que você ainda não estudou.`);
    else if (r === 'negado') toast('O navegador bloqueou as notificações. Use o lembrete no calendário.');
    else toast('Este aparelho não avisa sozinho. Use o lembrete no calendário (funciona em qualquer celular).');
  };

  return (
    <Card className="p-5 sm:p-6">
      <p className="mb-1 text-[14px] font-semibold">Instalar o app</p>
      {inst === 'instalado' ? (
        <p className="text-[13px] text-good">O Estudo PR já está instalado neste aparelho.</p>
      ) : inst === 'pronto' ? (
        <>
          <p className="mb-3 text-[13px] text-ink-3">Abre em tela cheia, com ícone na tela inicial e funcionando sem internet.</p>
          <Button variant="primary" icon={<Download className="size-4" />} onClick={async () => { if (await instalar()) toast('App instalado!'); }}>Instalar Estudo PR</Button>
        </>
      ) : inst === 'ios' ? (
        <>
          <p className="mb-2 text-[13px] text-ink-3">No iPhone, a instalação é pelo Safari:</p>
          <PassosIOS />
        </>
      ) : (
        <p className="text-[13px] text-ink-3">Abra o site no Chrome (Android) ou no Safari (iPhone) para instalar com ícone na tela inicial.</p>
      )}

      <p className="mt-6 mb-1 text-[14px] font-semibold">Lembrete diário</p>
      <p className="mb-3 text-[13px] text-ink-3">Um aviso por dia, só se você ainda não estudou, lembrando as revisões vencidas e o Caso do Dia.</p>
      <label className="mb-3 flex items-center gap-3 text-[13.5px] text-ink-2">
        Horário
        <select value={pref.hora} onChange={e => setPref(p => ({ ...p, hora: Number(e.target.value) }))}
          className="h-10 rounded-xl border border-line bg-surface px-3 text-[14px] text-ink">
          {Array.from({ length: 17 }, (_, i) => i + 6).map(h => <option key={h} value={h}>{h}h</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <Button icon={<CalendarPlus className="size-4" />} onClick={() => { baixarCalendario(pref.hora); toast('Abra o arquivo para adicionar o lembrete diário ao seu calendário.'); }}>Adicionar ao calendário</Button>
        {notificacaoSuportada() && (pref.ativo ? (
          <Button variant="ghost" icon={<BellOff className="size-4" />} onClick={async () => { await desativarNotificacoes(); setPref(lerLembrete()); toast('Lembrete por notificação desligado.'); }}>Desligar notificação</Button>
        ) : (
          <Button variant="ghost" disabled={ocupado} icon={<Bell className="size-4" />} onClick={ligar}>Avisar por notificação</Button>
        ))}
      </div>
      <p className={cx('mt-2 text-[12px] text-ink-3')}>O calendário funciona em qualquer celular. A notificação depende do aparelho: funciona melhor com o app instalado no Android.</p>
    </Card>
  );
}

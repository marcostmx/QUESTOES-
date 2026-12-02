/* Tela Hoje: convite discreto para instalar o app (some ao fechar ou depois de instalado). */
import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { instalar, useInstalacao } from '../core/lembrete';
import { storage } from '../core/store';
import { href } from '../router';
import { toast } from '../ui';

const CHAVE = 'pr.v2.instalarFechado';

export function InstalarAviso() {
  const inst = useInstalacao();
  const [fechado, setFechado] = useState(() => !!storage.read<boolean>(CHAVE));
  if (fechado || (inst !== 'pronto' && inst !== 'ios')) return null;
  const fechar = () => { storage.write(CHAVE, true); setFechado(true); };
  return (
    <div className="mb-6 flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 pl-4">
      <Download className="size-5 shrink-0 text-accent" />
      <p className="min-w-0 flex-1 text-[13.5px] text-ink-2"><b className="text-ink">Instale o Estudo PR</b> e abra direto da tela inicial, mesmo sem internet.</p>
      {inst === 'pronto' ? (
        <button type="button" onClick={async () => { if (await instalar()) { toast('App instalado!'); fechar(); } }} className="h-9 shrink-0 rounded-lg bg-accent px-3 text-[13px] font-semibold text-accent-ink">Instalar</button>
      ) : (
        <a href={href('conta')} className="h-9 shrink-0 rounded-lg bg-accent px-3 text-[13px] font-semibold leading-9 text-accent-ink">Como</a>
      )}
      <button type="button" aria-label="Fechar" onClick={fechar} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-surface-2"><X className="size-4" /></button>
    </div>
  );
}

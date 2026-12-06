import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Crown, Lock } from 'lucide-react';
import { assinar, precoBRL, useAssinatura } from '../core/assinatura';
import { pode, type Recurso } from '../core/acesso';
import { usePrepararLogin, useSync } from '../core/sync';
import { Button, Spinner } from '../ui';

export function BotaoAssinar({ className, children }: { className?: string; children?: ReactNode }) {
  const a = useAssinatura();
  const { user, ready } = useSync();
  usePrepararLogin(a.vendas && ready && !user);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className={className}>
      <Button variant="primary" size="lg" className="w-full" icon={ocupado ? <Spinner /> : <Crown className="size-4" />} disabled={ocupado}
        onClick={async () => {
          setOcupado(true);
          setErro(await assinar());
          setOcupado(false);
        }}>
        {children ?? (a.diasTeste ? `Começar ${a.diasTeste} dias grátis` : `Assinar por ${precoBRL(a.preco)}/mês`)}
      </Button>
      {erro && <p className="mt-2 text-center text-[13px] text-bad">{erro}</p>}
      <p className="mt-2 text-center text-[12px] text-ink-3">
        {a.diasTeste ? `Depois, ${precoBRL(a.preco)}/mês. Cancele antes do fim do teste e não paga nada. ` : ''}Pagamento seguro pelo Mercado Pago · cancele quando quiser
      </p>
    </div>
  );
}

/** a tela de bloqueio (com a lista de benefícios e o índice do OSCE) só desce quando aparece */
const Bloqueio = lazy(() => import('./Bloqueio'));

/** Mostra o conteúdo se o plano permitir; senão, a tela de bloqueio. */
export function Portao({ recurso, titulo, children }: { recurso: Recurso; titulo?: string; children: ReactNode }) {
  const a = useAssinatura();
  if (pode(a.premium || !a.vendas, recurso)) return <>{children}</>;
  return <Suspense fallback={null}><Bloqueio titulo={titulo} /></Suspense>;
}

/** Selo de cadeado para listas (só aparece quando há vendas e o usuário não é Premium). */
export function Cadeado({ recurso }: { recurso: Recurso }) {
  const a = useAssinatura();
  if (pode(a.premium || !a.vendas, recurso)) return null;
  return <span title="Premium" className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent"><Lock className="size-3" /> Premium</span>;
}

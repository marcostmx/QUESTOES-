/* "Reportar erro" em questões e estações: o aluno aponta o problema e o administrador vê no painel. */
import { useState } from 'react';
import { Flag } from 'lucide-react';
import { idToken } from '../core/sync';
import { storage } from '../core/store';
import { Button, cx, Dialog, toast } from '../ui';

type Tipo = 'questao' | 'osce' | 'anamnese';
const MOTIVOS: [string, string][] = [
  ['gabarito', 'Gabarito errado'],
  ['enunciado', 'Enunciado confuso ou com erro'],
  ['explicacao', 'Explicação incompleta ou errada'],
  ['desatualizado', 'Conteúdo desatualizado (diretriz nova)'],
  ['outro', 'Outro problema'],
];
const CHAVE = 'pr.v2.reportados';

export function ReportarErro({ tipo, alvo, exame, className }: { tipo: Tipo; alvo: string; exame?: string; className?: string }) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(() => (storage.read<string[]>(CHAVE) ?? []).includes(`${tipo}:${alvo}`));

  const enviar = async () => {
    setEnviando(true);
    try {
      const tok = await idToken().catch(() => null);
      const res = await fetch('/api/reporte', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
        body: JSON.stringify({ tipo, alvo, motivo, texto, exame }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { erro?: string } | null)?.erro ?? 'Não foi possível enviar agora.');
      const lista = storage.read<string[]>(CHAVE) ?? [];
      storage.write(CHAVE, [...lista, `${tipo}:${alvo}`].slice(-300));
      setFeito(true);
      setAberto(false);
      setTexto('');
      setMotivo('');
      toast('Obrigado! O reporte foi enviado para revisão.');
    } catch (e) {
      toast(e instanceof Error && e.message !== 'Failed to fetch' ? e.message : 'Sem conexão. Tente de novo mais tarde.');
    } finally {
      setEnviando(false);
    }
  };

  const pronto = !!motivo && (motivo !== 'outro' || texto.trim().length >= 5);
  return (
    <>
      <Button size="sm" variant="ghost" className={cx('text-ink-3', className)} icon={<Flag className="size-4" />} onClick={() => setAberto(true)}>
        {feito ? 'Reportado' : 'Reportar erro'}
      </Button>
      <Dialog open={aberto} onClose={() => setAberto(false)} title="Reportar erro">
        <div className="space-y-4 p-5">
          <p className="text-[13.5px] text-ink-2">Achou algo errado? A equipe revisa cada reporte e corrige o conteúdo para todos.</p>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-[13px] font-semibold">O que está errado?</legend>
            {MOTIVOS.map(([v, rot]) => (
              <label key={v} className={cx('flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[14px] transition', motivo === v ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong')}>
                <input type="radio" name="motivo" value={v} checked={motivo === v} onChange={() => setMotivo(v)} className="accent-[var(--accent)]" />
                {rot}
              </label>
            ))}
          </fieldset>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold">Detalhes {motivo === 'outro' ? '' : '(opcional)'}</span>
            <textarea
              value={texto}
              onChange={e => setTexto(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Ex.: a alternativa C também está correta segundo a diretriz de 2024."
              className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-[14px] text-ink outline-none placeholder:text-ink-3 focus:border-accent"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setAberto(false)}>Cancelar</Button>
            <Button variant="primary" disabled={!pronto || enviando} onClick={enviar}>{enviando ? 'Enviando…' : 'Enviar'}</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

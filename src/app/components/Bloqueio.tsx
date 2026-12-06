import indiceOsce from '../../data/osce/indice.json';
import { foraDoMaterial } from '../../osce/indice';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { href } from '../router';
import { BotaoAssinar } from './Premium';

const BENEFICIOS = [
  `Todas as ${(indiceOsce as { id: string }[]).filter(e => !foraDoMaterial(e.id)).length} estações de OSCE dos materiais do curso, em 3D, com checklist do avaliador`,
  'Prova OSCE completa cronometrada e circuitos por sistema',
  'Todos os casos clínicos vivos, plantões de triagem e procedimentos',
  'Todas as questões de provas anteriores e o banco completo das 7 matérias do 4º período, sem limite diário',
  'Simulados cronometrados',
  'Treino em dupla com checklist no celular, flashcards dos seus erros e revisão espaçada',
];

/** Tela de bloqueio de um recurso Premium. */
export default function Bloqueio({ titulo }: { titulo?: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-4">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-pop">
        <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Lock className="size-6" /></span>
        <p className="text-[12px] font-semibold tracking-wide text-accent uppercase">Premium</p>
        <h1 className="mt-1 font-display text-[22px] text-ink">{titulo ?? 'Este conteúdo faz parte do Premium'}</h1>
        <ul className="mt-4 flex flex-col gap-2">
          {BENEFICIOS.map(b => (
            <li key={b} className="flex gap-2 text-[14px] text-ink-2"><Check className="mt-0.5 size-4 shrink-0 text-good" />{b}</li>
          ))}
        </ul>
        <BotaoAssinar className="mt-6" />
        <div className="mt-4 flex justify-between text-[13px]">
          <button type="button" onClick={() => history.back()} className="inline-flex items-center gap-1 font-semibold text-ink-2"><ArrowLeft className="size-4" /> Voltar</button>
          <a href={href('planos')} className="font-semibold text-accent">Ver planos</a>
        </div>
      </div>
    </div>
  );
}

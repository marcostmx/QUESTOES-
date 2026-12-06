/* Chefe de OSCE: batalha com estações dos materiais do curso; a nota de cada estação (primeira tentativa, modo prova) vira dano. */
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Coins, Crown, Gamepad2, Shield, Skull, Swords } from 'lucide-react';
import indice from '../../data/osce/indice.json';
import { foraDoMaterial, type EstacaoIndice } from '../../osce/indice';
import { useOsceHistory } from '../../osce/history';
import { nomeSistema } from '../../osce/sistemas';
import { osceGratis } from '../core/acesso';
import { useAssinatura } from '../core/assinatura';
import { storage } from '../core/store';
import { CHEFES_OSCE, escolherEstacoes, estadoBatalhaOsce, NIVEL_OSCE, NOTA_CHEFE_OSCE, rpg, useRpg, type BatalhaOsce, type SistemaChefe } from '../core/rpg';
import { href } from '../router';
import { Bar, Button, Card, cx, Empty, toast } from '../ui';

export const CHEFE_OSCE_KEY = 'pr.v2.chefe-osce';
const ESTACOES = (indice as unknown as EstacaoIndice[]).filter(e => !foraDoMaterial(e.id) && e.tipo !== 'discussao');
const POR_ID = new Map(ESTACOES.map(e => [e.id, e]));

/** batalha de OSCE em andamento (uma por vez) */
export const batalhaOsceAtual = () => storage.read<BatalhaOsce & { registrada?: boolean }>(CHEFE_OSCE_KEY);

export default function ChefeOscePage({ sistema }: { sistema: SistemaChefe }) {
  const ch = CHEFES_OSCE[sistema];
  const hist = useOsceHistory();
  const r = useRpg();
  const a = useAssinatura();
  const premium = a.premium || !a.vendas;
  const [b, setB] = useState(batalhaOsceAtual);
  const salvar = (x: (BatalhaOsce & { registrada?: boolean }) | null) => {
    storage.write(CHEFE_OSCE_KEY, x);
    setB(x);
  };
  const disponiveis = useMemo(() => ESTACOES.filter(e => e.sistema === sistema && (premium || osceGratis(e.id))).map(e => e.id), [sistema, premium]);
  const desta = b?.sistema === sistema ? b : null;
  const est = desta ? estadoBatalhaOsce(desta, hist) : null;
  const vencido = r.vitorias.some(v => v.tipo === 'osce' && v.tema === sistema);

  // registra a vitória uma única vez
  useEffect(() => {
    if (!desta || !est || est.fim !== 'vitoria' || desta.registrada) return;
    const primeira = !r.vitorias.some(v => v.tipo === 'osce' && v.tema === sistema);
    const bonus = rpg.vencer({ materia: 'todas', nivel: 2, data: Date.now(), acertos: est.dano, total: desta.ids.length * 100, tipo: 'osce', tema: sistema }, NIVEL_OSCE, primeira);
    salvar({ ...desta, registrada: true });
    toast(`Chefe derrotado! +${bonus} créditos`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [est?.fim]);

  if (!ch) return <Empty icon={<Shield className="size-5" />} title="Chefe não encontrado">Volte à Jornada.</Empty>;

  const comecar = () => {
    if (disponiveis.length < 2) return toast('Poucas estações disponíveis neste sistema.');
    const feitas = new Set(hist.map(x => x.id));
    rpg.iniciarBatalha();
    salvar({ sistema, inicio: Date.now(), ids: escolherEstacoes(disponiveis, feitas, Math.min(3, disponiveis.length)) });
  };
  const outra = b && b.sistema !== sistema && !b.registrada && estadoBatalhaOsce(b, hist).fim === null ? b : null;

  return (
    <div className="mx-auto max-w-2xl">
      <a href={href('jornada')} className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink"><ArrowLeft className="size-4" /> Jornada</a>
      <Card className="mb-5 overflow-hidden">
        <div className="bg-ink p-5 text-bg">
          <p className="text-[12px] font-semibold tracking-wide uppercase opacity-70">{ch.titulo}</p>
          <h1 className="font-display mt-1 flex items-center gap-2 text-[26px] font-semibold">{est?.fim === 'vitoria' ? <Crown className="size-6 text-warn" /> : <Shield className="size-6" />}{ch.nome}</h1>
          <p className="mt-2 text-[14px] italic opacity-85">“{est?.fim === 'vitoria' ? ch.derrota : ch.fala}”</p>
        </div>
        <div className="p-5">
          {est ? (
            <>
              <div className="mb-1 flex items-baseline justify-between text-[13px]">
                <span className="font-semibold">Vida do chefe</span>
                <span className="tabular text-ink-2">{est.vida}/{est.vidaMax}</span>
              </div>
              <Bar value={est.vida / est.vidaMax} color="var(--bad)" />
            </>
          ) : (
            <p className="text-[13.5px] text-ink-2">
              {Math.min(3, disponiveis.length)} estações de {nomeSistema(sistema)} dos materiais do curso, em modo prova (5 minutos, sem refazer). A nota de cada estação vira dano: média de {NOTA_CHEFE_OSCE} derruba o chefe.
              {vencido ? ' Você já venceu este chefe: vale um quarto dos créditos.' : ` Primeira vitória: ${NIVEL_OSCE.creditos} créditos.`}
              {!premium && ' No plano grátis, a batalha usa as estações liberadas.'}
            </p>
          )}
        </div>
      </Card>

      {outra && !desta && (
        <Card className="mb-5 p-4 text-[13.5px]">
          Você tem uma batalha em andamento contra <b>{CHEFES_OSCE[outra.sistema].nome}</b>.{' '}
          <a href={href(`chefe-osce/${outra.sistema}`)} className="font-semibold text-accent">Voltar a ela</a> ou comece esta (a outra é abandonada).
        </Card>
      )}

      {!desta ? (
        <Button variant="primary" size="lg" className="w-full" icon={<Swords className="size-4" />} onClick={comecar} disabled={disponiveis.length < 2}>Começar batalha</Button>
      ) : (
        <>
          <div className="space-y-2.5">
            {est!.golpes.map((g, i) => {
              const e = POR_ID.get(g.id);
              const feita = g.nota != null;
              return (
                <Card key={g.id} className="flex items-center gap-3 p-4">
                  <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-xl', feita ? (g.nota! >= NOTA_CHEFE_OSCE ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn') : 'bg-surface-2 text-ink-2')}>
                    {feita ? <CheckCircle2 className="size-5" /> : <Gamepad2 className="size-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14.5px] font-semibold">Golpe {i + 1} · Estação {e?.rotulo ?? g.id}</p>
                    <p className="text-[12.5px] text-ink-2">
                      {!feita ? 'Ainda não feita: só a primeira tentativa conta.' : `Nota ${g.nota} → ${g.nota} de dano${g.pendente ? ' (itens verbais sem autoavaliação contaram como não feitos)' : ''}`}
                    </p>
                  </div>
                  {!feita && !est!.fim && <Button size="sm" variant="primary" to={`osce/${g.id}?modo=prova`}>Entrar</Button>}
                </Card>
              );
            })}
          </div>
          {est!.fim && (
            <Card className={cx('mt-5 p-5', est!.fim === 'vitoria' ? 'border-good/40 bg-good-soft' : 'border-bad/30 bg-bad-soft')}>
              <p className="flex items-center gap-2 text-[17px] font-semibold">
                {est!.fim === 'vitoria' ? <><Crown className="size-5 text-warn" /> Vitória: {est!.dano} de dano</> : <><Skull className="size-5 text-bad" /> O chefe resistiu: faltaram {est!.vida} de dano</>}
              </p>
              <p className="mt-1 text-[13.5px] text-ink-2">
                {est!.fim === 'vitoria' ? <><Coins className="mr-1 inline size-4" />Créditos e XP já entraram na sua Jornada.</> : `Média de ${Math.round(est!.dano / est!.golpes.length)}; precisa de ${NOTA_CHEFE_OSCE}. Reveja os checklists das estações e tente de novo.`}
              </p>
              <Button className="mt-3" icon={<Swords className="size-4" />} onClick={comecar}>Nova batalha</Button>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

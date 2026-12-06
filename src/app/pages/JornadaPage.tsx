/* Jornada do Residente: ficha, missões do dia, atributos (maestria), mapa dos chefes, loja e troféus. */
import { MascoteFala } from '../components/Mascote';
import { useEffect, useMemo } from 'react';
import { CalendarClock, Coffee, Coins, Crown, DoorOpen, Gamepad2, Gift, Lightbulb, Lock, Package, Shield, ShieldCheck, Star, Swords, Trophy } from 'lucide-react';
import { CHEFE_SEMANA, CHEFES, CHEFES_OSCE, SISTEMAS_CHEFE, NIVEL_OSCE, NOTA_CHEFE_OSCE, creditos, DIAS_PARA_BAU, diasAtivosNaSemana, semanaDe, GUARDA_ROUPA, inventario, VISUAL_PADRAO, type Slot, NIVEL_SEMANA, semanaVencida, temasConquistados, LOJA, maestria, melhorNivel, missoesDoDia, nivelLiberado, NIVEIS, progressoMissao, rpg, useRpg, type Item } from '../core/rpg';
import { useBank } from '../core/bank';
import { toDateKey } from '../core/srs';
import { today, useStudy } from '../core/store';
import { useSync } from '../core/sync';
import { useOsceHistory } from '../../osce/history';
import { nomeSistema } from '../../osce/sistemas';
import { activeSubjects, subjectMeta } from '../subjects';
import { useCarreira } from '../components/carreira';
import { Avatar } from '../components/Avatar';
import { RankingSemanal } from '../components/RankingSemanal';
import { href } from '../router';
import { Bar, Button, Card, cx, Loading, PageHeader, Section, toast } from '../ui';

const fmt = (n: number) => n.toLocaleString('pt-BR');
const ROMANO = ['', 'I', 'II', 'III'];

export default function JornadaPage() {
  const bank = useBank();
  const data = useStudy();
  const r = useRpg();
  const k = useCarreira();
  const { user } = useSync();
  const osce = useOsceHistory();
  useEffect(() => {
    document.title = 'Jornada · Bulha';
  }, []);
  const materias = activeSubjects(bank);
  const dia = today();
  const inicioDia = new Date(dia + 'T00:00:00').getTime();
  const missoes = useMemo(() => missoesDoDia(dia, materias.map(m => ({ id: m.id, nome: m.name }))), [dia, materias]);
  if (!bank.ready) return <Loading />;

  const materiaDe = (id: string) => bank.byId.get(id)?.subject;
  const ctx = { dados: data, dia, inicioDia, materiaDe, osceHoje: osce.filter(o => o.date >= inicioDia).length, vitoriasHoje: r.vitorias.filter(v => v.data >= inicioDia).length };
  const saldo = creditos(r);
  const inv = inventario(r);
  const { atual, prox, progresso, indice } = k.rank;

  return (
    <div>
      <PageHeader eyebrow="RPG de estudo" title="Jornada do Residente">
        Cada questão acertada fortalece um atributo. Cumpra missões, junte créditos e derrote os chefes de cada ala do hospital-escola.
      </PageHeader>

      <MascoteFala className="mb-5" humor={prox ? 'focado' : 'comemorando'} tamanho={76}>
        {prox ? <>Faltam <b>{fmt(prox.min - k.xp)} XP</b> para {prox.nome}. Bora enfrentar um chefe hoje?</> : 'Você chegou ao topo da carreira. Tum-tá!'}
      </MascoteFala>

      {/* ficha */}
      <Card className="mb-6 flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <Avatar indice={indice} size={96} visual={r.visual} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold tracking-wide text-accent uppercase">{atual.nome}</p>
          <p className="font-display text-[26px] font-semibold">{user?.name?.split(' ')[0] ?? 'Residente'}</p>
          <div className="mt-2 flex items-center gap-3">
            <Bar value={progresso} className="h-2.5 flex-1" />
            <span className="tabular shrink-0 text-[12.5px] text-ink-2">{fmt(k.xp)} XP{prox ? ` · ${fmt(prox.min - k.xp)} para ${prox.nome}` : ''}</span>
          </div>
        </div>
        <div className="flex gap-2 sm:flex-col">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-warn-soft px-3 py-2 text-[14px] font-semibold text-warn"><Coins className="size-4" /> {fmt(saldo)} créditos</span>
          <span className="inline-flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2 text-[13px] text-ink-2">
            <span className="inline-flex items-center gap-1"><Lightbulb className="size-4" /> {inv.dica}</span>
            <span className="inline-flex items-center gap-1"><Coffee className="size-4" /> {inv.cafe}</span>
            <span className="inline-flex items-center gap-1" title="Escudos de plantão"><ShieldCheck className="size-4" /> {inv.escudo}</span>
          </span>
        </div>
      </Card>

      {/* missões */}
      <Section title="Missões de hoje">
        <div className="mb-6 grid gap-3 md:grid-cols-3">
          {missoes.map(m => {
            const p = progressoMissao(m, ctx);
            const feita = p >= m.alvo;
            const resgatada = r.resgatadas.includes(m.id);
            return (
              <Card key={m.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14.5px] font-semibold">{m.texto}</p>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-warn"><Coins className="size-3.5" />{m.creditos}</span>
                </div>
                <Bar value={p / m.alvo} />
                <div className="flex items-center justify-between">
                  <span className="tabular text-[12.5px] text-ink-3">{p}/{m.alvo}</span>
                  {resgatada ? <span className="text-[12.5px] font-semibold text-good">Resgatada ✓</span>
                    : <Button size="sm" variant={feita ? 'primary' : 'secondary'} disabled={!feita} icon={<Gift className="size-3.5" />} onClick={() => { rpg.resgatar(m); toast(`+${m.creditos} créditos`); }}>Resgatar</Button>}
                </div>
              </Card>
            );
          })}
        </div>
      </Section>

      {/* baú da semana */}
      {(() => {
        const semana = semanaDe(Date.now());
        const ativos = diasAtivosNaSemana(dia, k2 => (data.days[k2]?.answered ?? 0) > 0 || osce.some(o => toDateKey(new Date(o.date)) === k2) || r.cobertos.includes(k2));
        const aberto = r.baus.includes(semana);
        const pode = ativos >= DIAS_PARA_BAU && !aberto;
        return (
          <Card className="mb-6 flex flex-wrap items-center gap-4 p-4">
            <span className={cx('flex size-12 shrink-0 items-center justify-center rounded-xl', aberto ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn')}><Package className="size-6" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold">Baú da semana</p>
              <p className="text-[12.5px] text-ink-2">{aberto ? 'Aberto nesta semana. Volta na segunda-feira.' : `Estude ${DIAS_PARA_BAU} dias nesta semana para abrir · ${Math.min(ativos, DIAS_PARA_BAU)}/${DIAS_PARA_BAU}`}</p>
              {!aberto && <Bar value={Math.min(1, ativos / DIAS_PARA_BAU)} className="mt-2 max-w-xs" />}
            </div>
            <Button variant={pode ? 'primary' : 'secondary'} disabled={!pode} icon={<Gift className="size-4" />} onClick={() => {
              const p = rpg.abrirBau(semana);
              if (p) toast(`Baú: +${p.creditos} créditos${p.item ? ` e 1 ${LOJA[p.item].nome}` : ''}`);
            }}>Abrir</Button>
          </Card>
        );
      })()}

      {/* chefes de OSCE */}
      <Section title="Chefes do OSCE">
        <p className="-mt-2 mb-3 text-[13px] text-ink-2">Estações dos materiais do curso em modo prova; a nota de cada uma vira dano. Média de {NOTA_CHEFE_OSCE} derruba o chefe · {NIVEL_OSCE.creditos} créditos na primeira vitória.</p>
        <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SISTEMAS_CHEFE.map(s => {
            const ch = CHEFES_OSCE[s];
            const venceu = r.vitorias.some(v => v.tipo === 'osce' && v.tema === s);
            return (
              <a key={s} href={href(`chefe-osce/${s}`)} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-strong hover:shadow-card active:scale-[0.99]">
                <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-xl', venceu ? 'bg-warn-soft text-warn' : 'bg-surface-2 text-ink-2')}>{venceu ? <Crown className="size-5" /> : <Gamepad2 className="size-5" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold">{ch.nome}</span>
                  <span className="block text-[12px] text-ink-3">{nomeSistema(s)}{venceu ? ' · vencido ✓' : ''}</span>
                </span>
                <Swords className="size-4 shrink-0 text-ink-3" />
              </a>
            );
          })}
        </div>
      </Section>

      {/* mapa dos chefes + atributos */}
      <Section title="Alas do hospital-escola">
        <a href={href('chefe/semana')} className="mb-3 flex items-center gap-4 rounded-2xl border border-ink bg-ink p-4 text-bg transition hover:shadow-card active:scale-[0.99]">
          <CalendarClock className="size-7 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-semibold tracking-wide uppercase opacity-70">{CHEFE_SEMANA.titulo}</span>
            <span className="block text-[16px] font-semibold">{CHEFE_SEMANA.nome}</span>
            <span className="block text-[12.5px] opacity-80">{NIVEL_SEMANA.questoes} questões de todas as matérias · {NIVEL_SEMANA.coracoes} corações · {semanaVencida(r) ? 'vencido nesta semana ✓' : `${NIVEL_SEMANA.creditos} créditos na primeira vitória da semana`}</span>
          </span>
          <Swords className="size-5 shrink-0" />
        </a>
        <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {materias.map(mt => {
            const ch = CHEFES[mt.id];
            const pool = bank.bySubject[mt.id].filter(q => q.format !== 'open');
            const ma = maestria(bank.bySubject[mt.id], data.questions);
            const melhor = melhorNivel(r, mt.id);
            const proximo = Math.min(3, melhor + 1);
            const pode = pool.length >= 5;
            return (
              <Card key={mt.id} className="flex flex-col p-4">
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${mt.color} 16%, transparent)`, color: mt.color }}><mt.icon className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{mt.name}</p>
                    <p className="text-[12px] text-ink-3">Maestria nível {ma.nivel}{ma.prox ? ` · ${ma.acertadas}/${ma.prox} acertadas` : ' · máxima'}</p>
                  </div>
                </div>
                <Bar value={ma.progresso} color={mt.color} className="mb-4" />
                <div className="mb-3 rounded-xl bg-surface-2 p-3">
                  <p className="flex items-center gap-1.5 text-[13.5px] font-semibold"><Shield className="size-4 text-bad" /> {ch.nome}</p>
                  <p className="text-[12px] text-ink-3">{ch.titulo}</p>
                  <div className="mt-2 flex gap-1" aria-label={`${melhor} de 3 níveis vencidos`}>
                    {[1, 2, 3].map(n => <Star key={n} className={cx('size-4', n <= melhor ? 'fill-warn text-warn' : 'text-line-strong')} />)}
                  </div>
                </div>
                <div className="mt-auto flex flex-wrap gap-1.5">
                  {[1, 2, 3].map(n => {
                    const lib = nivelLiberado(r, mt.id, n) && pode;
                    return (
                      <a key={n} href={lib ? href(`chefe/${mt.id}/${n}`) : undefined} aria-disabled={!lib}
                        className={cx('inline-flex h-9 items-center gap-1 rounded-lg px-3 text-[13px] font-semibold', !lib ? 'pointer-events-none bg-surface-2 text-ink-3' : n === proximo && melhor < 3 ? 'bg-accent text-accent-ink' : 'border border-line hover:border-accent')}>
                        {lib ? <Swords className="size-3.5" /> : <Lock className="size-3.5" />} Nível {ROMANO[n]}
                      </a>
                    );
                  })}
                </div>
                {!pode && <p className="mt-2 text-[12px] text-ink-3">Poucas questões disponíveis nesta ala.</p>}
                <a href={href(`ala/${mt.id}`)} className="mt-0.5 -mb-3 inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-accent"><DoorOpen className="size-4" /> Masmorras por tema · {temasConquistados(r, mt.id).size} conquistadas</a>
              </Card>
            );
          })}
        </div>
      </Section>

      {/* loja */}
      <Section title="Farmácia de plantão (loja)">
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {(Object.keys(LOJA) as Item[]).map(it => (
            <Card key={it} className="flex items-center gap-3 p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">{it === 'dica' ? <Lightbulb className="size-5" /> : it === 'cafe' ? <Coffee className="size-5" /> : <ShieldCheck className="size-5" />}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-semibold">{LOJA[it].nome} <span className="text-[12px] font-normal text-ink-3">· você tem {inv[it]}</span></p>
                <p className="text-[12.5px] text-ink-2">{LOJA[it].desc}</p>
              </div>
              <Button size="sm" disabled={saldo < LOJA[it].preco} icon={<Coins className="size-3.5" />} onClick={() => toast(rpg.comprar(it) ? `${LOJA[it].nome} comprado` : 'Créditos insuficientes')}>{LOJA[it].preco}</Button>
            </Card>
          ))}
        </div>
      </Section>

      {/* guarda-roupa */}
      <Section title="Guarda-roupa">
        <Card className="mb-6 p-4">
          {(['jaleco', 'esteto', 'extra'] as Slot[]).map(slot => {
            const vestido = (r.visual ?? VISUAL_PADRAO)[slot];
            const maxMaestria = Math.max(1, ...materias.map(mt => maestria(bank.bySubject[mt.id], data.questions).nivel));
            return (
              <div key={slot} className="mb-3 last:mb-0">
                <p className="mb-1.5 text-[12px] font-semibold text-ink-3 uppercase">{slot === 'jaleco' ? 'Jaleco' : slot === 'esteto' ? 'Estetoscópio' : 'Acessório'}</p>
                <div className="flex flex-wrap gap-1.5">
                  {GUARDA_ROUPA.filter(i => i.slot === slot).map(i => {
                    const livre = i.libera({ e: r, maxMaestria });
                    const ativo = vestido === i.id;
                    return (
                      <button key={i.id} type="button" disabled={!livre} onClick={() => rpg.vestir(slot, i.id)} title={livre ? i.nome : `Bloqueado: ${i.como}`}
                        className={cx('flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] transition', ativo ? 'border-accent bg-accent-soft font-semibold text-accent' : livre ? 'border-line hover:border-line-strong' : 'border-dashed border-line text-ink-3')}>
                        {livre ? <span className="size-4 shrink-0 rounded-full border border-line-strong" style={{ background: i.cor }} /> : <Lock className="size-3.5 shrink-0" />}
                        <span><span className="block">{i.nome}</span>{!livre && <span className="block text-[11px]">{i.como}</span>}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </Card>
      </Section>

      <RankingSemanal />

      {/* troféus */}
      <Section title="Sala de troféus">
        {r.vitorias.length ? (
          <Card className="mb-8 divide-y divide-line">
            {[...r.vitorias].reverse().slice(0, 10).map((v, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3 text-[13.5px]">
                {v.nivel === 3 ? <Crown className="size-5 shrink-0 text-warn" /> : <Trophy className="size-5 shrink-0 text-warn" />}
                <span className="min-w-0 flex-1">
                  {v.tipo === 'osce' ? <><b>{CHEFES_OSCE[v.tema as keyof typeof CHEFES_OSCE]?.nome ?? 'Chefe de OSCE'}</b> · chefe de OSCE · {nomeSistema(v.tema as never)}</>
                    : v.tipo === 'masmorra' ? <><b>Masmorra: {v.tema}</b> · {subjectMeta(v.materia)?.name}</>
                    : v.tipo === 'semana' ? <><b>{CHEFE_SEMANA.nome}</b> · chefe da semana</>
                      : <><b>{CHEFES[v.materia as keyof typeof CHEFES].nome}</b> · nível {ROMANO[v.nivel]} · {subjectMeta(v.materia)?.name}</>}
                </span>
                <span className="tabular shrink-0 text-[12px] text-ink-3">{v.tipo === 'osce' ? `${v.acertos} de dano` : `${v.acertos}/${v.total}`} · {new Date(v.data).toLocaleDateString('pt-BR')}</span>
              </div>
            ))}
          </Card>
        ) : (
          <Card className="mb-8 p-5 text-[13.5px] text-ink-2">Nenhum chefe derrotado ainda. Comece pelo nível I de uma ala: {NIVEIS[0].questoes} questões, {NIVEIS[0].coracoes} corações.</Card>
        )}
      </Section>
    </div>
  );
}

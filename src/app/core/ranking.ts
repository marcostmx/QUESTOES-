/* Ranking semanal: regras puras (semana e pontos), iguais às do servidor. */
/** segunda-feira (AAAA-MM-DD) da semana, no horário de Brasília — igual ao servidor */
export function semanaRanking(t = Date.now()) {
  const d = new Date(t - 3 * 3600_000);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** pontos da semana: acertos nas questões (dias desde segunda) + 10 por estação de OSCE concluída */
export function pontosDaSemana(days: Record<string, { correct: number }>, osce: { date: number }[], agora = Date.now()) {
  const seg = semanaRanking(agora);
  const inicio = Date.parse(seg + 'T03:00:00Z');
  const acertos = Object.entries(days).filter(([d]) => d >= seg).reduce((a, [, v]) => a + (v.correct ?? 0), 0);
  return Math.min(4000, acertos + 10 * osce.filter(r => r.date >= inicio).length);
}

/* Avatar do residente (ilustração própria): jaleco com a cor do posto e estetoscópio. */
const CORES = ['#64748b', '#0ea5e9', '#14b8a6', '#22c55e', '#84cc16', '#eab308', '#f97316', '#ef4444', '#a855f7'];
export function Avatar({ indice, size = 96 }: { indice: number; size?: number }) {
  const c = CORES[indice % CORES.length];
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden>
      <circle cx="48" cy="48" r="46" fill={c} opacity="0.18" />
      <path d="M18 92c2-18 14-28 30-28s28 10 30 28Z" fill="#f7f7f5" stroke="#d9d9d4" />
      <path d="M40 66l8 12 8-12" fill={c} />
      <path d="M36 70c-4 6-4 12 0 16M60 70c4 6 4 12 0 16" fill="none" stroke="#263238" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="36" cy="87" r="3" fill="#90a4ae" stroke="#263238" strokeWidth="1.5" />
      <rect x="42" y="56" width="12" height="10" rx="4" fill="#e0ac69" />
      <circle cx="48" cy="40" r="18" fill="#e0ac69" />
      <path d="M30 38c0-12 8-18 18-18s18 6 18 16c-4-5-10-7-18-7s-14 3-18 9Z" fill="#3b2a1e" />
      <circle cx="41.5" cy="42" r="2" fill="#1f2328" />
      <circle cx="54.5" cy="42" r="2" fill="#1f2328" />
      <path d="M42 49c3 3 9 3 12 0" fill="none" stroke="#8d4e3a" strokeWidth="2" strokeLinecap="round" />
      <rect x="58" y="74" width="10" height="7" rx="1.5" fill={c} />
    </svg>
  );
}

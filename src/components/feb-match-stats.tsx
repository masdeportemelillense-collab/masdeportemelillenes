import { useFebMatchStats } from "@/hooks/use-feb-match-stats";
import type { FebMatchStats, FebPlayer, FebTeamTotals } from "@/lib/api/feb-livestats.server";

export function FebMatchStatsPanel({ matchId }: { matchId: string }) {
  const q = useFebMatchStats(matchId);

  if (q.isLoading || q.isFetching) {
    return (
      <section className="rounded-xl bg-surface px-4 py-8 text-center text-sm text-muted shadow-[var(--shadow-border)]">
        Cargando estadísticas oficiales FEB…
      </section>
    );
  }

  const data = q.data;
  if (!data) {
    return (
      <section className="rounded-xl bg-surface px-4 py-6 text-center text-sm text-muted shadow-[var(--shadow-border)]">
        No se han podido cargar las estadísticas FEB de este partido.
        <button
          type="button"
          className="mt-2 block w-full text-xs font-medium uppercase tracking-wider text-accent"
          onClick={() => q.refetch()}
        >
          Reintentar
        </button>
      </section>
    );
  }

  const hasPlayed =
    data.matchStatus !== "scheduled" ||
    data.quarters.length > 0 ||
    data.homeScore > 0 ||
    data.awayScore > 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-3xl leading-none">Estadísticas FEB</h2>
        <p className="text-[11px] uppercase tracking-wider text-accent">
          Actualización automática · LiveStats FEB
        </p>
      </div>

      {!hasPlayed ? (
        <p className="rounded-xl bg-surface px-4 py-6 text-center text-sm text-muted shadow-[var(--shadow-border)]">
          Las estadísticas detalladas estarán disponibles cuando empiece el partido.
        </p>
      ) : (
        <>
          <QuartersTable data={data} />
          <Comparativa data={data} />
          <BoxScore title={data.home.name} players={data.homePlayers} totals={data.home} />
          <BoxScore title={data.away.name} players={data.awayPlayers} totals={data.away} />
          {(data.referees.length > 0 || data.venue) && (
            <p className="text-xs text-subtle">
              {data.venue}
              {data.referees.length ? ` · Árbitros: ${data.referees.join(", ")}` : ""}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function QuartersTable({ data }: { data: FebMatchStats }) {
  if (!data.quarters.length) return null;
  const cols = data.quarters;
  return (
    <div className="overflow-x-auto rounded-xl bg-surface shadow-[var(--shadow-border)]">
      <table className="w-full min-w-[320px] text-sm">
        <thead>
          <tr className="border-b border-black/5 text-xs uppercase tracking-wider text-muted">
            <th className="px-3 py-2 text-left font-medium">Equipo</th>
            {cols.map((q) => (
              <th key={q.n} className="px-2 py-2 text-center font-medium">
                {q.n === "1" || q.n === "2" || q.n === "3" || q.n === "4" ? `P${q.n}` : q.n}
              </th>
            ))}
            <th className="px-3 py-2 text-center font-medium">
              {data.matchStatus === "finished" ? "Final" : "Total"}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-black/5">
            <td className="max-w-[10rem] truncate px-3 py-2 font-medium">{data.home.name}</td>
            {cols.map((q) => (
              <td key={q.n} className="px-2 py-2 text-center tabular-nums">
                {q.home}
              </td>
            ))}
            <td className="px-3 py-2 text-center font-display text-lg tabular-nums">{data.homeScore}</td>
          </tr>
          <tr>
            <td className="max-w-[10rem] truncate px-3 py-2 font-medium">{data.away.name}</td>
            {cols.map((q) => (
              <td key={q.n} className="px-2 py-2 text-center tabular-nums">
                {q.away}
              </td>
            ))}
            <td className="px-3 py-2 text-center font-display text-lg tabular-nums">{data.awayScore}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

type CompRow = { label: string; home: number | string; away: number | string; homeN?: number; awayN?: number };

function Comparativa({ data }: { data: FebMatchStats }) {
  const h = data.home;
  const a = data.away;
  const rows: CompRow[] = [
    { label: "Puntos", home: data.homeScore, away: data.awayScore, homeN: data.homeScore, awayN: data.awayScore },
    { label: "TC %", home: `${h.fgp}%`, away: `${a.fgp}%`, homeN: numPct(h.fgp), awayN: numPct(a.fgp) },
    { label: "T2", home: `${h.p2m}/${h.p2a} (${h.p2p}%)`, away: `${a.p2m}/${a.p2a} (${a.p2p}%)`, homeN: numPct(h.p2p), awayN: numPct(a.p2p) },
    { label: "T3", home: `${h.p3m}/${h.p3a} (${h.p3p}%)`, away: `${a.p3m}/${a.p3a} (${a.p3p}%)`, homeN: numPct(h.p3p), awayN: numPct(a.p3p) },
    { label: "TL", home: `${h.p1m}/${h.p1a} (${h.p1p}%)`, away: `${a.p1m}/${a.p1a} (${a.p1p}%)`, homeN: numPct(h.p1p), awayN: numPct(a.p1p) },
    { label: "Rebotes", home: h.rt, away: a.rt, homeN: h.rt, awayN: a.rt },
    { label: "RO / RD", home: `${h.ro} / ${h.rd}`, away: `${a.ro} / ${a.rd}`, homeN: h.rt, awayN: a.rt },
    { label: "Asistencias", home: h.assist, away: a.assist, homeN: h.assist, awayN: a.assist },
    { label: "Robos", home: h.st, away: a.st, homeN: h.st, awayN: a.st },
    { label: "Pérdidas", home: h.to, away: a.to, homeN: h.to, awayN: a.to },
    { label: "Tapones", home: h.bs, away: a.bs, homeN: h.bs, awayN: a.bs },
    { label: "Faltas", home: h.pf, away: a.pf, homeN: h.pf, awayN: a.pf },
  ];

  return (
    <div className="rounded-xl bg-surface p-4 shadow-[var(--shadow-border)] sm:p-5">
      <h3 className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-accent">Comparativa</h3>
      <div className="space-y-3">
        {rows.map((r) => {
          const hn = r.homeN ?? 0;
          const an = r.awayN ?? 0;
          const total = hn + an || 1;
          const hp = (hn / total) * 100;
          return (
            <div key={r.label}>
              <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                <span className="w-16 tabular-nums font-medium sm:w-24">{r.home}</span>
                <span className="text-muted">{r.label}</span>
                <span className="w-16 text-right tabular-nums font-medium sm:w-24">{r.away}</span>
              </div>
              <div className="flex h-1.5 overflow-hidden rounded-full bg-black/5">
                <div className="bg-accent transition-all" style={{ width: `${hp}%` }} />
                <div className="bg-muted/40 transition-all" style={{ width: `${100 - hp}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex justify-between text-[10px] uppercase tracking-wider text-muted">
        <span className="truncate">{h.name}</span>
        <span className="truncate text-right">{a.name}</span>
      </div>
    </div>
  );
}

function numPct(s: string): number {
  return Number(String(s).replace(",", ".").replace("%", "")) || 0;
}

function BoxScore({
  title,
  players,
  totals,
}: {
  title: string;
  players: FebPlayer[];
  totals: FebTeamTotals;
}) {
  if (!players.length) return null;
  return (
    <div className="overflow-x-auto rounded-xl bg-surface shadow-[var(--shadow-border)]">
      <div className="border-b border-black/5 px-3 py-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-[11px] uppercase tracking-wider text-muted">Box score</p>
      </div>
      <table className="w-full min-w-[640px] text-xs">
        <thead>
          <tr className="border-b border-black/5 text-[10px] uppercase tracking-wider text-muted">
            <th className="px-2 py-1.5 text-left">#</th>
            <th className="px-2 py-1.5 text-left">Jugador</th>
            <th className="px-1.5 py-1.5 text-center">Min</th>
            <th className="px-1.5 py-1.5 text-center">Pts</th>
            <th className="px-1.5 py-1.5 text-center">T2</th>
            <th className="px-1.5 py-1.5 text-center">T3</th>
            <th className="px-1.5 py-1.5 text-center">TL</th>
            <th className="px-1.5 py-1.5 text-center">RT</th>
            <th className="px-1.5 py-1.5 text-center">As</th>
            <th className="px-1.5 py-1.5 text-center">Br</th>
            <th className="px-1.5 py-1.5 text-center">Bp</th>
            <th className="px-1.5 py-1.5 text-center">Tp</th>
            <th className="px-1.5 py-1.5 text-center">F</th>
            <th className="px-1.5 py-1.5 text-center">Val</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => (
            <tr key={p.id} className="border-b border-black/5 last:border-0">
              <td className="px-2 py-1.5 tabular-nums text-muted">{p.no}</td>
              <td className="max-w-[9rem] truncate px-2 py-1.5 font-medium">{p.name}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">{p.min}</td>
              <td className="px-1.5 py-1.5 text-center font-medium tabular-nums">{p.pts}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">
                {p.p2m}/{p.p2a}
              </td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">
                {p.p3m}/{p.p3a}
              </td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">
                {p.p1m}/{p.p1a}
              </td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">{p.rt}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">{p.assist}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">{p.st}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">{p.to}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">{p.bs}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">{p.pf}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums">{p.val}</td>
            </tr>
          ))}
          <tr className="bg-black/[0.03] font-medium">
            <td className="px-2 py-1.5" colSpan={2}>
              Total
            </td>
            <td className="px-1.5 py-1.5 text-center">—</td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">{totals.pts}</td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">
              {totals.p2m}/{totals.p2a}
            </td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">
              {totals.p3m}/{totals.p3a}
            </td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">
              {totals.p1m}/{totals.p1a}
            </td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">{totals.rt}</td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">{totals.assist}</td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">{totals.st}</td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">{totals.to}</td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">{totals.bs}</td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">{totals.pf}</td>
            <td className="px-1.5 py-1.5 text-center tabular-nums">{totals.val ?? "—"}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

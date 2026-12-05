import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMatchPoll, voteMatchPoll, type PollView } from "@/lib/poll/actions";
import type { PollChoice } from "@/lib/poll/store.server";

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function Bar({ label, count, total, active }: { label: string; count: number; total: number; active?: boolean }) {
  const p = pct(count, total);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={active ? "font-semibold text-accent" : "font-medium"}>{label}</span>
        <span className="tabular-nums text-muted">
          {count} · {p}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2">
        <div
          className={`h-full rounded-full transition-all ${active ? "bg-accent" : "bg-accent/50"}`}
          style={{ width: `${p}%` }}
        />
      </div>
    </div>
  );
}

export function MatchPoll({
  matchId,
  homeName,
  awayName,
  kickoff,
  status,
}: {
  matchId: string;
  homeName: string;
  awayName: string;
  kickoff: string;
  status: string;
}) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["poll", matchId],
    queryFn: () => getMatchPoll({ data: { matchId } }),
    refetchInterval: 30_000,
  });

  const vote = useMutation({
    mutationFn: (choice: PollChoice) => voteMatchPoll({ data: { matchId, choice } }),
    onSuccess: (res) => {
      if (res.ok && res.poll) {
        qc.setQueryData(["poll", matchId], res.poll);
      } else if (!res.ok && "poll" in res && res.poll) {
        qc.setQueryData(["poll", matchId], res.poll);
      }
      void qc.invalidateQueries({ queryKey: ["poll", matchId] });
    },
  });

  // Client-side close check (server also enforces)
  const kickoffMs = new Date(kickoff).getTime();
  const clientClosed =
    status === "live" ||
    status === "finished" ||
    status === "suspended" ||
    (!Number.isNaN(kickoffMs) && Date.now() >= kickoffMs - 60_000);

  const data: PollView | undefined = q.data;
  const closed = clientClosed || Boolean(data?.closed);
  const myVote = data?.myVote ?? null;
  const total = data?.total ?? 0;
  const canVote = !closed && !myVote && !vote.isPending;

  return (
    <section className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-border)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl leading-none sm:text-3xl">¿Quién gana?</h2>
          <p className="mt-1 text-[11px] text-muted">
            {closed
              ? "Encuesta cerrada · un voto por persona"
              : "Se cierra 1 min antes del inicio · un voto por persona"}
          </p>
        </div>
        {total > 0 ? (
          <p className="shrink-0 text-xs tabular-nums text-muted">{total} voto{total === 1 ? "" : "s"}</p>
        ) : null}
      </div>

      {q.isLoading ? (
        <p className="mt-3 text-sm text-muted">Cargando encuesta…</p>
      ) : canVote ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {(
            [
              ["home", homeName],
              ["draw", "Empate"],
              ["away", awayName],
            ] as const
          ).map(([choice, label]) => (
            <button
              key={choice}
              type="button"
              disabled={vote.isPending}
              onClick={() => vote.mutate(choice)}
              className="rounded-xl bg-surface-2 px-3 py-3 text-center text-sm font-medium transition hover:ring-1 hover:ring-accent/50 disabled:opacity-60"
            >
              {label}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          <Bar label={homeName} count={data?.home ?? 0} total={total} active={myVote === "home"} />
          <Bar label="Empate" count={data?.draw ?? 0} total={total} active={myVote === "draw"} />
          <Bar label={awayName} count={data?.away ?? 0} total={total} active={myVote === "away"} />
          {myVote ? (
            <p className="text-[11px] text-muted">
              Tu voto: {myVote === "home" ? homeName : myVote === "away" ? awayName : "Empate"}
            </p>
          ) : null}
        </div>
      )}

      {vote.isError || (vote.data && !vote.data.ok) ? (
        <p className="mt-2 text-xs text-loss">
          {vote.data && !vote.data.ok ? vote.data.error : "No se pudo registrar el voto."}
        </p>
      ) : null}
    </section>
  );
}

import { Link } from "@tanstack/react-router";
import { TeamBadge } from "@/components/crest";
import { badgeFor } from "@/data/badges";
import { futbolmeBadge } from "@/data/futbolme-badges";
import { officialBadge } from "@/data/official-badges";
import { solofutsalBadge } from "@/data/solofutsal-badges";
import { getTeam } from "@/data/teams";
import type { ResolvedMatch } from "@/lib/types";

function resolveBadgeSrc(id?: string, name?: string, badgeUrl?: string): string | undefined {
  return (
    badgeUrl ||
    officialBadge(id, name) ||
    solofutsalBadge(id, name) ||
    futbolmeBadge(id, name) ||
    badgeFor(id, name)
  );
}

export function ElegantScoreboard({
  match,
  home,
  away,
}: {
  match: ResolvedMatch;
  home?: ReturnType<typeof getTeam>;
  away?: ReturnType<typeof getTeam>;
}) {
  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-[#c9a84c]/40 shadow-[0_8px_32px_rgba(0,0,0,0.12)]"
      style={{
        background:
          "linear-gradient(145deg, #f7f5f0 0%, #ffffff 35%, #f3efe6 70%, #ebe6dc 100%)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(135deg, transparent 40%, rgba(201,168,76,0.06) 40%, rgba(201,168,76,0.06) 60%, transparent 60%), linear-gradient(-135deg, transparent 45%, rgba(180,160,120,0.05) 45%, rgba(180,160,120,0.05) 55%, transparent 55%)",
        }}
      />
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#c9a84c]/50" />
      <div className="pointer-events-none absolute inset-[14px] rounded-lg border border-[#c9a84c]/25" />

      <div className="relative px-4 py-8 sm:px-8 sm:py-10">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex items-center gap-3 text-[#c9a84c]">
            <span className="h-px w-8 bg-[#c9a84c]/60 sm:w-12" />
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.4" />
              <path d="M12 3c2.2 2.5 3.5 5.5 3.5 9s-1.3 6.5-3.5 9c-2.2-2.5-3.5-5.5-3.5-9s1.3-6.5 3.5-9z" stroke="currentColor" strokeWidth="1.2" />
              <path d="M3.5 9.5h17M3.5 14.5h17" stroke="currentColor" strokeWidth="1.1" />
            </svg>
            <span className="h-px w-8 bg-[#c9a84c]/60 sm:w-12" />
          </div>
          <p className="text-[11px] font-semibold tracking-[0.35em] text-[#2a2a2a]">PARTIDO</p>
          {match.jornada ? (
            <p className="text-[10px] font-medium tracking-[0.2em] text-[#c9a84c]">JORNADA {match.jornada}</p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <ElegantTeam id={match.homeId} name={match.homeName} short={match.homeShort} team={home} badgeUrl={match.homeBadge} />
          <div className="flex min-w-0 shrink-0 flex-col items-center px-1">
            <p className="font-display text-5xl font-bold leading-none tabular-nums text-[#1a1a1a] sm:text-6xl">
              {match.homeScore}
              <span className="mx-1 text-3xl font-light text-[#c9a84c]">–</span>
              {match.awayScore}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 text-[#c9a84c]">
              <span className="h-px w-6 bg-[#c9a84c]/50" />
              <span className="size-1.5 rotate-45 bg-[#c9a84c]" />
              <span className="h-px w-6 bg-[#c9a84c]/50" />
            </div>
          </div>
          <ElegantTeam id={match.awayId} name={match.awayName} short={match.awayShort} team={away} badgeUrl={match.awayBadge} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1a1a1a] sm:text-xs">{match.homeName}</p>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1a1a1a] sm:text-xs">{match.awayName}</p>
        </div>

        {match.setScores?.length ? (
          <p className="mt-4 text-center text-[11px] leading-relaxed tracking-wide text-[#8a8478] sm:text-xs">
            {match.setScores.map((s, i) => (
              <span key={i}>
                {i > 0 ? <span className="mx-1.5 text-[#c9a84c]/60">·</span> : null}
                <span className="tabular-nums">
                  {s.home}-{s.away}
                </span>
              </span>
            ))}
          </p>
        ) : null}

        <div className="mt-8 flex flex-col items-center gap-1">
          <div className="flex items-center gap-3 text-[#c9a84c]">
            <span className="h-px w-10 bg-[#c9a84c]/50" />
            <span className="text-sm font-semibold tracking-[0.25em]">FT</span>
            <span className="h-px w-10 bg-[#c9a84c]/50" />
          </div>
          <p className="text-[10px] font-medium tracking-[0.3em] text-[#c9a84c]">TIEMPO COMPLETO</p>
        </div>

        <p className="mt-5 text-center text-[10px] text-[#8a8478]">{match.venue}</p>
      </div>
    </section>
  );
}

function ElegantTeam({
  id,
  name,
  short,
  team,
  badgeUrl,
}: {
  id?: string;
  name: string;
  short: string;
  team?: ReturnType<typeof getTeam>;
  badgeUrl?: string;
}) {
  const src = resolveBadgeSrc(id ?? team?.id, name, badgeUrl ?? team?.badgeUrl);
  const crest = src ? (
    <img src={src} alt="" className="h-[90%] w-[90%] object-contain bg-transparent" style={{ background: "transparent" }} />
  ) : team ? (
    <TeamBadge id={team.id} name={team.name} short={team.short} primary={team.primary} secondary={team.secondary} size={64} className="!rounded-full !bg-transparent !p-0" />
  ) : (
    <TeamBadge name={name} short={short} size={64} className="!rounded-full !bg-transparent !p-0" />
  );
  const inner = (
    <div className="flex flex-col items-center">
      <div className="flex size-[88px] items-center justify-center rounded-full border-[1.5px] border-[#c9a84c]/70 bg-transparent sm:size-[100px]">
        <div className="flex size-[76px] items-center justify-center overflow-hidden rounded-full bg-transparent sm:size-[86px]">{crest}</div>
      </div>
    </div>
  );
  if (!id) return <div className="flex min-w-0 flex-1 flex-col items-center">{inner}</div>;
  return (
    <Link to="/equipo/$slug" params={{ slug: id }} className="flex min-w-0 flex-1 flex-col items-center hover:opacity-90">
      {inner}
    </Link>
  );
}

import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminBadgeEditor } from "@/components/admin-badge";
import { Crest, OpponentMark, TeamBadge } from "@/components/crest";
import { Group9Board } from "@/components/group9-board";
import { MatchComments } from "@/components/match-comments";
import { competitionLine, formatKickoff } from "@/components/match-card";
import { SportMark } from "@/components/sport-mark";
import { Badge } from "@/components/ui/badge";
import { badgeFor } from "@/data/badges";
import { futbolmeBadge } from "@/data/futbolme-badges";
import { leagueById } from "@/data/leagues";
import { matchById } from "@/data/matches";
import { officialBadge } from "@/data/official-badges";
import { solofutsalBadge } from "@/data/solofutsal-badges";
import { getTeam } from "@/data/teams";
import { adminSession } from "@/lib/admin/actions";
import { useFeed } from "@/lib/api/feed";
import { resolveMatch, useNow } from "@/lib/live";
import { sportLabel } from "@/lib/sports";
import type { MatchEvent, ResolvedMatch } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/partido/$id")({
  component: MatchPage,
});

function MatchPage() {
  const { id } = Route.useParams();
  const now = useNow();
  const feed = useFeed();
  const raw = matchById[id];
  const match = feed.byId[id] ?? (raw ? resolveMatch(raw, now) : undefined);
  if (!match) {
    if (!feed.fetchedAt) {
      return (
        <div className="rounded-xl bg-surface px-4 py-16 text-center text-sm text-muted shadow-[var(--shadow-border)]">
          Cargando marcador…
        </div>
      );
    }
    throw notFound();
  }
  const league = leagueById[match.leagueId];
  const home = match.homeId ? getTeam(match.homeId) : undefined;
  const away = match.awayId ? getTeam(match.awayId) : undefined;

  const useElegant = match.status === "finished";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted">
        <SportMark sport={match.sport} />
        {sportLabel[match.sport]} · {competitionLine(match)}
      </p>

      {useElegant ? (
        <ElegantScoreboard match={match} home={home} away={away} />
      ) : (
        <section className="rounded-2xl bg-surface px-4 py-8 text-center shadow-[var(--shadow-border)] sm:px-8">
          {match.status === "live" && (
            <p className="mb-4 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-live">
              <span className="pulse-live size-1.5 rounded-full bg-live" />
              {match.source === "api" ? "Marcador oficial" : "En directo"} · {match.period} ·{" "}
              {match.displayClock}
            </p>
          )}
          {match.status === "suspended" && (
            <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-loss">Suspendido</p>
          )}
          {match.status === "scheduled" && (
            <p className="mb-4 text-xs font-medium uppercase tracking-wider text-muted">
              {formatKickoff(match.kickoff)}
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            <TeamBlock id={match.homeId} name={match.homeName} short={match.homeShort} team={home} badgeUrl={match.homeBadge} />
            <div className="shrink-0 whitespace-nowrap px-1 text-center">
              {match.status === "suspended" ? (
                <p className="font-display text-2xl font-semibold uppercase leading-none text-loss sm:text-3xl">Suspendido</p>
              ) : match.status === "scheduled" ? (
                <p className="font-display text-5xl leading-none text-muted">vs</p>
              ) : (
                <p className={cn("whitespace-nowrap font-display text-4xl leading-none tabular-nums sm:text-6xl", match.status === "live" && "text-live")}>
                  {match.homeScore}
                  <span className="mx-1 text-3xl text-muted">–</span>
                  {match.awayScore}
                </p>
              )}
            </div>
            <TeamBlock id={match.awayId} name={match.awayName} short={match.awayShort} team={away} badgeUrl={match.awayBadge} />
          </div>
          {(match.setScores?.length || match.pointHome != null) && (
            <p className="mt-3 text-center text-sm text-muted">
              {(match.setScores ?? []).map((s, i) => (
                <span key={i} className="mx-1 tabular-nums">
                  {s.home}-{s.away}
                </span>
              ))}
              {match.status === "live" ? (
                <span className="mx-1 font-medium text-live">
                  {match.pointHome ?? 0}-{match.pointAway ?? 0}
                </span>
              ) : null}
            </p>
          )}
          <p className="mt-6 text-xs text-subtle">{match.venue}</p>
          {match.source === "api" && (
            <p className="mt-2 text-[11px] uppercase tracking-wider text-accent">Actualización automática · TheSportsDB</p>
          )}
        </section>
      )}

      <AdminBadgeEditor match={match} />

      <section>
        <h2 className="mb-3 font-display text-3xl leading-none">Cronología</h2>
        {match.happened.length === 0 ? (
          <p className="rounded-xl bg-surface px-4 py-8 text-center text-sm text-muted shadow-[var(--shadow-border)]">
            {match.status === "scheduled"
              ? "El partido aún no ha comenzado."
              : match.source === "api"
                ? "Resultado oficial. Sin cronología detallada de este encuentro."
                : "Sin eventos registrados."}
          </p>
        ) : (
          <ol className="space-y-1 rounded-xl bg-surface p-2 shadow-[var(--shadow-border)]">
            {[...match.happened].reverse().map((ev, i) => (
              <EventRow key={`${ev.minute}-${ev.player}-${i}`} event={ev} match={match} />
            ))}
          </ol>
        )}
      </section>

      {isUdMelilla(match) ? <Group9Board jornada={match.jornada} /> : null}
      <MatchComments matchId={match.id} />

      {league && <p className="text-xs text-subtle">{league.name}</p>}
    </div>
  );
}

function resolveBadgeSrc(id?: string, name?: string, badgeUrl?: string): string | undefined {
  return (
    badgeUrl ||
    officialBadge(id, name) ||
    solofutsalBadge(id, name) ||
    futbolmeBadge(id, name) ||
    badgeFor(id, name)
  );
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function urlToDataUrl(src: string): Promise<string | null> {
  try {
    if (src.startsWith("data:")) return src;
    const absolute = src.startsWith("http") ? src : new URL(src, window.location.origin).href;
    try {
      if (absolute.startsWith(window.location.origin) || src.startsWith("/")) {
        const res = await fetch(src.startsWith("/") ? src : absolute, { credentials: "same-origin" });
        if (res.ok) return blobToDataUrl(await res.blob());
      }
    } catch {
      /* fall through */
    }
    const proxy = `https://wsrv.nl/?url=${encodeURIComponent(absolute)}&output=png`;
    const res = await fetch(proxy);
    if (!res.ok) return null;
    return blobToDataUrl(await res.blob());
  } catch {
    return null;
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
) {
  const chars = text.split("");
  let total = 0;
  const widths: number[] = [];
  for (const ch of chars) {
    const w = ctx.measureText(ch).width;
    widths.push(w);
    total += w;
  }
  total += tracking * Math.max(0, chars.length - 1);
  let cx = x - total / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cx, y);
    cx += widths[i] + tracking;
  }
}

function drawCircleBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  img: HTMLImageElement | null,
) {
  // Outer gold ring
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(201,168,76,0.75)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner clip circle
  const innerR = outerR - 8;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();
  if (img) {
    // object-contain inside circle
    const max = innerR * 2 * 0.9;
    const scale = Math.min(max / img.width, max / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  }
  ctx.restore();
}

async function renderElegantPng(match: ResolvedMatch, home?: ReturnType<typeof getTeam>, away?: ReturnType<typeof getTeam>): Promise<string> {
  const W = 720;
  const H = 520;
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas no disponible");
  ctx.scale(scale, scale);

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#f7f5f0");
  bg.addColorStop(0.35, "#ffffff");
  bg.addColorStop(0.7, "#f3efe6");
  bg.addColorStop(1, "#ebe6dc");
  ctx.fillStyle = bg;
  roundRect(ctx, 0, 0, W, H, 24);
  ctx.fill();

  // Outer border
  ctx.strokeStyle = "rgba(201,168,76,0.45)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, 1, 1, W - 2, H - 2, 24);
  ctx.stroke();

  // Inner frames
  ctx.strokeStyle = "rgba(201,168,76,0.5)";
  ctx.lineWidth = 1;
  roundRect(ctx, 14, 14, W - 28, H - 28, 16);
  ctx.stroke();
  ctx.strokeStyle = "rgba(201,168,76,0.25)";
  roundRect(ctx, 22, 22, W - 44, H - 44, 12);
  ctx.stroke();

  const gold = "#c9a84c";
  const dark = "#1a1a1a";
  const muted = "#8a8478";

  // Header icon + lines
  const headerY = 56;
  ctx.strokeStyle = "rgba(201,168,76,0.6)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 90, headerY);
  ctx.lineTo(W / 2 - 28, headerY);
  ctx.moveTo(W / 2 + 28, headerY);
  ctx.lineTo(W / 2 + 90, headerY);
  ctx.stroke();

  // Simple ball icon
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(W / 2, headerY, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(W / 2, headerY, 5, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 11, headerY - 3);
  ctx.lineTo(W / 2 + 11, headerY - 3);
  ctx.moveTo(W / 2 - 11, headerY + 3);
  ctx.lineTo(W / 2 + 11, headerY + 3);
  ctx.stroke();

  // PARTIDO
  ctx.fillStyle = "#2a2a2a";
  ctx.font = "600 12px system-ui, -apple-system, Segoe UI, sans-serif";
  drawTrackedText(ctx, "PARTIDO", W / 2, headerY + 32, 4.2);

  if (match.jornada) {
    ctx.fillStyle = gold;
    ctx.font = "500 11px system-ui, -apple-system, Segoe UI, sans-serif";
    drawTrackedText(ctx, `JORNADA ${match.jornada}`, W / 2, headerY + 52, 2.4);
  }

  // Badges
  const homeSrc = resolveBadgeSrc(match.homeId ?? home?.id, match.homeName, match.homeBadge ?? home?.badgeUrl);
  const awaySrc = resolveBadgeSrc(match.awayId ?? away?.id, match.awayName, match.awayBadge ?? away?.badgeUrl);
  const [homeData, awayData] = await Promise.all([
    homeSrc ? urlToDataUrl(homeSrc) : Promise.resolve(null),
    awaySrc ? urlToDataUrl(awaySrc) : Promise.resolve(null),
  ]);
  const [homeImg, awayImg] = await Promise.all([
    homeData ? loadImage(homeData) : Promise.resolve(null),
    awayData ? loadImage(awayData) : Promise.resolve(null),
  ]);

  const badgeY = 210;
  const badgeR = 52;
  drawCircleBadge(ctx, 140, badgeY, badgeR, homeImg);
  drawCircleBadge(ctx, W - 140, badgeY, badgeR, awayImg);

  // Score
  const scoreText = `${match.homeScore}  –  ${match.awayScore}`;
  ctx.fillStyle = dark;
  ctx.font = "700 64px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Draw with gold dash emphasis
  const homeScoreStr = String(match.homeScore ?? 0);
  const awayScoreStr = String(match.awayScore ?? 0);
  const homeW = ctx.measureText(homeScoreStr).width;
  ctx.font = "300 40px system-ui, -apple-system, Segoe UI, sans-serif";
  const dashW = ctx.measureText("–").width;
  ctx.font = "700 64px system-ui, -apple-system, Segoe UI, sans-serif";
  const awayW = ctx.measureText(awayScoreStr).width;
  const gap = 16;
  const totalScoreW = homeW + gap + dashW + gap + awayW;
  let sx = W / 2 - totalScoreW / 2;
  ctx.fillStyle = dark;
  ctx.textAlign = "left";
  ctx.fillText(homeScoreStr, sx, badgeY);
  sx += homeW + gap;
  ctx.fillStyle = gold;
  ctx.font = "300 40px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("–", sx, badgeY);
  sx += dashW + gap;
  ctx.fillStyle = dark;
  ctx.font = "700 64px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(awayScoreStr, sx, badgeY);

  // Diamond separator under score
  const dy = badgeY + 48;
  ctx.fillStyle = gold;
  ctx.save();
  ctx.translate(W / 2, dy);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-3, -3, 6, 6);
  ctx.restore();
  ctx.strokeStyle = "rgba(201,168,76,0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 40, dy);
  ctx.lineTo(W / 2 - 12, dy);
  ctx.moveTo(W / 2 + 12, dy);
  ctx.lineTo(W / 2 + 40, dy);
  ctx.stroke();

  // Team names
  ctx.fillStyle = dark;
  ctx.font = "600 12px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const nameY = 290;
  const wrapName = (name: string, maxW: number) => {
    const upper = name.toUpperCase();
    if (ctx.measureText(upper).width <= maxW) return [upper];
    const words = upper.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (ctx.measureText(next).width > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines.slice(0, 2);
  };
  const homeLines = wrapName(match.homeName, 200);
  const awayLines = wrapName(match.awayName, 200);
  homeLines.forEach((ln, i) => ctx.fillText(ln, 140, nameY + i * 16));
  awayLines.forEach((ln, i) => ctx.fillText(ln, W - 140, nameY + i * 16));

  // Set scores
  let cursorY = 340;
  if (match.setScores?.length) {
    const sets = match.setScores.map((s) => `${s.home}-${s.away}`).join("  ·  ");
    ctx.fillStyle = muted;
    ctx.font = "400 12px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(sets, W / 2, cursorY);
    cursorY += 28;
  } else {
    cursorY = 355;
  }

  // FT
  ctx.strokeStyle = "rgba(201,168,76,0.5)";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 70, cursorY + 8);
  ctx.lineTo(W / 2 - 28, cursorY + 8);
  ctx.moveTo(W / 2 + 28, cursorY + 8);
  ctx.lineTo(W / 2 + 70, cursorY + 8);
  ctx.stroke();
  ctx.fillStyle = gold;
  ctx.font = "600 14px system-ui, -apple-system, Segoe UI, sans-serif";
  drawTrackedText(ctx, "FT", W / 2, cursorY + 12, 3);

  ctx.font = "500 11px system-ui, -apple-system, Segoe UI, sans-serif";
  drawTrackedText(ctx, "TIEMPO COMPLETO", W / 2, cursorY + 34, 3.2);

  // Venue
  if (match.venue) {
    ctx.fillStyle = muted;
    ctx.font = "400 11px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(match.venue, W / 2, H - 36);
  }

  // silence unused
  void scoreText;

  return canvas.toDataURL("image/png");
}

function ElegantScoreboard({
  match,
  home,
  away,
}: {
  match: ResolvedMatch;
  home?: ReturnType<typeof getTeam>;
  away?: ReturnType<typeof getTeam>;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const session = useQuery({
    queryKey: ["admin-session"],
    queryFn: () => adminSession(),
    staleTime: 30_000,
  });
  const isAdmin = Boolean(session.data?.ok && session.data.scope === "all");

  const onDownload = async () => {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const dataUrl = await renderElegantPng(match, home, away);
      const a = document.createElement("a");
      const safe = `${match.homeShort}-${match.awayShort}-${match.id}`
        .replace(/[^a-zA-Z0-9-_]+/g, "-")
        .replace(/-+/g, "-");
      a.download = `partido-${safe}.png`;
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      console.error(e);
      setErr(e instanceof Error ? e.message : "No se pudo generar la imagen. Prueba de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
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
            <ElegantTeam
              id={match.homeId}
              name={match.homeName}
              short={match.homeShort}
              team={home}
              badgeUrl={match.homeBadge}
            />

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

            <ElegantTeam
              id={match.awayId}
              name={match.awayName}
              short={match.awayShort}
              team={away}
              badgeUrl={match.awayBadge}
            />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1a1a1a] sm:text-xs">
              {match.homeName}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1a1a1a] sm:text-xs">
              {match.awayName}
            </p>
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

      {isAdmin ? (
        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={() => void onDownload()}
            disabled={busy}
            className="h-9 rounded-md bg-accent px-3 text-xs font-medium text-bg disabled:opacity-60"
          >
            {busy ? "Generando…" : "Descargar foto"}
          </button>
          {err ? <p className="max-w-xs text-right text-xs text-loss">{err}</p> : null}
          <p className="text-[10px] text-muted">Solo visible para administrador · PNG del recuadro</p>
        </div>
      ) : null}
    </div>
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
    <img
      src={src}
      alt=""
      className="h-[90%] w-[90%] object-contain bg-transparent"
      style={{ background: "transparent" }}
    />
  ) : team ? (
    <TeamBadge
      id={team.id}
      name={team.name}
      short={team.short}
      primary={team.primary}
      secondary={team.secondary}
      size={64}
      className="!rounded-full !bg-transparent !p-0"
    />
  ) : (
    <TeamBadge name={name} short={short} size={64} className="!rounded-full !bg-transparent !p-0" />
  );

  const inner = (
    <div className="flex flex-col items-center">
      <div className="flex size-[88px] items-center justify-center rounded-full border-[1.5px] border-[#c9a84c]/70 bg-transparent sm:size-[100px]">
        <div className="flex size-[76px] items-center justify-center overflow-hidden rounded-full bg-transparent sm:size-[86px]">
          {crest}
        </div>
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

function isUdMelilla(match: ResolvedMatch): boolean {
  if (match.homeId === "ud-melilla" || match.awayId === "ud-melilla") return true;
  return /u\.?d\.?\s*melilla/i.test(`${match.homeName} ${match.awayName}`);
}

function TeamBlock({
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
  const inner = (
    <>
      {team ? (
        <Crest team={{ ...team, badgeUrl }} size={56} />
      ) : (
        <OpponentMark short={short} name={name} size={56} badgeUrl={badgeUrl} />
      )}
      <p className="mt-2 text-sm font-medium leading-snug [overflow-wrap:anywhere]">{name}</p>
    </>
  );
  if (!id) return <div className="flex min-w-0 flex-1 flex-col items-center">{inner}</div>;
  return (
    <Link to="/equipo/$slug" params={{ slug: id }} className="flex min-w-0 flex-1 flex-col items-center hover:text-accent">
      {inner}
    </Link>
  );
}

function EventRow({ event, match }: { event: MatchEvent; match: ResolvedMatch }) {
  const kindLabel: Record<string, string> = {
    gol: "Gol",
    gol_pp: "Gol en propia",
    amarilla: "Amarilla",
    roja: "Roja",
    punto: "Anotación",
    set: "Set",
    periodo: "Parcial",
    tiempo: "Tiempo muerto",
  };
  const isHome = event.side === "home";
  return (
    <li className="flex items-center gap-3 rounded-lg px-3 py-2.5">
      <span className="w-10 text-right text-xs tabular-nums text-muted">{event.minute}'</span>
      <Badge variant={event.kind === "gol" || event.kind === "set" || event.kind === "punto" ? "accent" : event.kind === "roja" ? "loss" : "default"}>
        {kindLabel[event.kind] ?? event.kind}
      </Badge>
      <span className="min-w-0 flex-1 truncate text-sm">
        {event.player}
        <span className="text-muted"> · {isHome ? match.homeShort : match.awayShort}</span>
      </span>
      <span className="font-display text-lg leading-none tabular-nums">
        {event.homeScore}–{event.awayScore}
      </span>
    </li>
  );
}

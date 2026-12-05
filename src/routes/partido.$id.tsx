import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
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

type Html2CanvasFn = (
  element: HTMLElement,
  options?: Record<string, unknown>,
) => Promise<HTMLCanvasElement>;

declare global {
  interface Window {
    html2canvas?: Html2CanvasFn;
  }
}

function loadHtml2Canvas(): Promise<Html2CanvasFn> {
  if (typeof window.html2canvas === "function") {
    return Promise.resolve(window.html2canvas);
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-h2c="1"]');
    if (existing) {
      existing.addEventListener("load", () => {
        if (window.html2canvas) resolve(window.html2canvas);
        else reject(new Error("html2canvas no disponible"));
      });
      existing.addEventListener("error", () => reject(new Error("No se pudo cargar el motor de captura")));
      return;
    }
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
    s.async = true;
    s.dataset.h2c = "1";
    s.onload = () => {
      if (window.html2canvas) resolve(window.html2canvas);
      else reject(new Error("html2canvas no disponible"));
    };
    s.onerror = () => reject(new Error("No se pudo cargar el motor de captura (CDN)"));
    document.head.appendChild(s);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function urlToDataUrl(src: string): Promise<string> {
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
  if (!res.ok) throw new Error("No se pudo cargar un escudo");
  return blobToDataUrl(await res.blob());
}

const STYLE_PROPS = [
  "color",
  "backgroundColor",
  "backgroundImage",
  "backgroundSize",
  "backgroundPosition",
  "backgroundRepeat",
  "borderTopColor",
  "borderRightColor",
  "borderBottomColor",
  "borderLeftColor",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderTopStyle",
  "borderRightStyle",
  "borderBottomStyle",
  "borderLeftStyle",
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
  "boxShadow",
  "opacity",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "letterSpacing",
  "lineHeight",
  "textAlign",
  "textTransform",
  "textDecoration",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "display",
  "flexDirection",
  "flexWrap",
  "justifyContent",
  "alignItems",
  "alignSelf",
  "gap",
  "rowGap",
  "columnGap",
  "width",
  "height",
  "minWidth",
  "minHeight",
  "maxWidth",
  "maxHeight",
  "position",
  "top",
  "right",
  "bottom",
  "left",
  "zIndex",
  "overflow",
  "overflowX",
  "overflowY",
  "transform",
  "gridTemplateColumns",
  "gridTemplateRows",
  "gridColumn",
  "gridRow",
  "objectFit",
  "objectPosition",
  "whiteSpace",
  "wordBreak",
  "boxSizing",
] as const;

function sanitizeColorValue(value: string): string {
  // Drop values html2canvas cannot parse; getComputedStyle usually already gives rgb()
  if (/oklab|oklch|color-mix|lab\(|lch\(/i.test(value)) {
    return "";
  }
  return value;
}

function inlineComputedStyles(source: HTMLElement, target: HTMLElement) {
  const cs = window.getComputedStyle(source);
  for (const prop of STYLE_PROPS) {
    try {
      const raw = cs.getPropertyValue(
        prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`),
      );
      const value = sanitizeColorValue(raw || (cs as unknown as Record<string, string>)[prop] || "");
      if (value) target.style.setProperty(
        prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`),
        value,
      );
    } catch {
      /* ignore */
    }
  }
  // Ensure layout size locked
  target.style.boxSizing = "border-box";
}

function deepInline(source: HTMLElement, target: HTMLElement) {
  inlineComputedStyles(source, target);
  const sChildren = Array.from(source.children);
  const tChildren = Array.from(target.children);
  for (let i = 0; i < sChildren.length && i < tChildren.length; i++) {
    const s = sChildren[i];
    const t = tChildren[i];
    if (s instanceof HTMLElement && t instanceof HTMLElement) {
      deepInline(s, t);
    } else if (s instanceof SVGElement && t instanceof SVGElement) {
      // copy basic svg presentation
      try {
        const cs = window.getComputedStyle(s);
        const fill = sanitizeColorValue(cs.fill);
        const stroke = sanitizeColorValue(cs.stroke);
        if (fill) t.setAttribute("fill", fill);
        if (stroke) t.setAttribute("stroke", stroke);
      } catch {
        /* ignore */
      }
    }
  }
}

async function captureNodeToPng(node: HTMLElement): Promise<string> {
  const html2canvas = await loadHtml2Canvas();
  const width = Math.ceil(node.offsetWidth);
  const height = Math.ceil(node.offsetHeight);

  // Work on a clone so we never flash the live UI
  const clone = node.cloneNode(true) as HTMLElement;
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;
  clone.style.margin = "0";
  clone.style.transform = "none";

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText =
    "position:fixed;left:-10000px;top:0;width:" +
    width +
    "px;pointer-events:none;opacity:0;z-index:-1;";
  host.appendChild(clone);
  document.body.appendChild(host);

  try {
    // Inline RGB-resolved styles (avoids oklab from Tailwind v4)
    deepInline(node, clone);

    // Embed badges as data URLs on the clone
    const imgs = Array.from(clone.querySelectorAll("img"));
    await Promise.all(
      imgs.map(async (img) => {
        const src = img.getAttribute("src") || "";
        if (!src) return;
        try {
          const data = await urlToDataUrl(src);
          img.setAttribute("src", data);
          img.removeAttribute("srcset");
        } catch {
          /* keep */
        }
      }),
    );

    await Promise.all(
      imgs.map(
        (img) =>
          img.decode?.().catch(() => undefined) ??
          new Promise<void>((r) => {
            if (img.complete) r();
            else {
              img.onload = () => r();
              img.onerror = () => r();
            }
          }),
      ),
    );

    const canvas = await html2canvas(clone, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#f7f5f0",
      logging: false,
      imageTimeout: 15000,
      width,
      height,
      windowWidth: width,
      windowHeight: height,
      onclone: (clonedDoc: Document) => {
        // Strip stylesheets that contain oklab/oklch (Tailwind v4)
        clonedDoc.querySelectorAll('link[rel="stylesheet"], style').forEach((el) => el.remove());
      },
    });
    return canvas.toDataURL("image/png");
  } finally {
    host.remove();
  }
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
  const cardRef = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const session = useQuery({
    queryKey: ["admin-session"],
    queryFn: () => adminSession(),
    staleTime: 30_000,
  });
  const isAdmin = Boolean(session.data?.ok && session.data.scope === "all");

  const onDownload = async () => {
    if (!cardRef.current || busy) return;
    setBusy(true);
    setErr("");
    try {
      const dataUrl = await captureNodeToPng(cardRef.current);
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
        ref={cardRef}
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
          <p className="text-[10px] text-muted">Solo visible para administrador · PNG del recuadro tal cual</p>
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

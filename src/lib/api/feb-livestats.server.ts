/** LiveStats FEB (intrafeb) — box score, team stats, quarters for Melilla basket teams. */

import type { FebLiveOverlay } from "@/lib/api/types";
import type { MatchStatus } from "@/lib/types";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const TOKEN_URL = "https://baloncestoenvivo.feb.es/";
const API = "https://intrafeb.feb.es/LiveStats.API/api/v1";

/** Our match id → FEB LiveStats game id. */
export const FEB_GAME_BY_MATCH: Record<string, number> = {
  // Melilla Baloncesto · Segunda FEB Grupo A 2026-27
  "melb-j1": 2536118,
  "melb-j2": 2536125,
  "melb-j3": 2536133,
  "melb-j4": 2536138,
  "melb-j5": 2536148,
  "melb-j6": 2536151,
  "melb-j7": 2536163,
  "melb-j8": 2536164,
  "melb-j9": 2536177,
  "melb-j10": 2536179,
  "melb-j11": 2536190,
  "melb-j12": 2536194, // CB Algeciras – Melilla (19-12-2026)
  "melb-j13": 2536209,
  "melb-j14": 2536224,
  "melb-j15": 2536239,
  "melb-j16": 2536254,
  "melb-j17": 2536270,
  "melb-j18": 2536285,

  // Enrique Soler · Tercera FEB 2026-27
  "soler-j2": 2536492,
  "soler-j3": 2536494,
  "soler-j4": 2536505,
  "soler-j5": 2536509,
  "soler-j6": 2536518,
  "soler-j7": 2536524,
  "soler-j8": 2536531,
  "soler-j9": 2536539,
  "soler-j10": 2536544,
  "soler-j11": 2536554,
  "soler-j12": 2536557,

  // La Salle · LF Challenge 2026-27
  "sallef-j1": 2524462,
  "sallef-j2": 2524463,
  "sallef-j3": 2524478,
  "sallef-j4": 2524484,
  "sallef-j5": 2524494,
  "sallef-j6": 2524498,
  "sallef-j7": 2524510,
  "sallef-j8": 2524512,
  "sallef-j9": 2524526,
  "sallef-j10": 2524531,
  "sallef-j11": 2524542,
};

/** @deprecated use FEB_GAME_BY_MATCH */
export const MELB_FEB_GAME = FEB_GAME_BY_MATCH;

export type FebMatchStatus = "scheduled" | "live" | "finished";

export type FebQuarter = { n: string; home: number; away: number };
export type FebTeamTotals = {
  id: string;
  name: string;
  logo?: string;
  pts: number;
  fgm: number;
  fga: number;
  fgp: string;
  p2m: number;
  p2a: number;
  p2p: string;
  p3m: number;
  p3a: number;
  p3p: string;
  p1m: number;
  p1a: number;
  p1p: string;
  ro: number;
  rd: number;
  rt: number;
  assist: number;
  st: number;
  to: number;
  bs: number;
  pf: number;
  val: number | null;
};
export type FebPlayer = {
  id: string;
  no: string;
  name: string;
  min: string;
  pts: number;
  p2m: number;
  p2a: number;
  p3m: number;
  p3a: number;
  p1m: number;
  p1a: number;
  ro: number;
  rd: number;
  rt: number;
  assist: number;
  st: number;
  to: number;
  bs: number;
  pf: number;
  val: number;
  pllss: number;
};
export type FebMatchStats = {
  gameId: number;
  matchStatus: FebMatchStatus;
  statusText: string;
  period: string;
  displayClock: string;
  starttime: string;
  venue: string;
  referees: string[];
  quarters: FebQuarter[];
  homeScore: number;
  awayScore: number;
  home: FebTeamTotals;
  away: FebTeamTotals;
  homePlayers: FebPlayer[];
  awayPlayers: FebPlayer[];
  source: "feb-livestats";
};

let tokenCache: { token: string; exp: number } | null = null;

async function getToken(): Promise<string> {
  const now = Date.now();
  if (tokenCache && tokenCache.exp > now + 60_000) return tokenCache.token;
  const res = await fetch(TOKEN_URL, {
    headers: { "user-agent": UA, accept: "text/html" },
  });
  if (!res.ok) throw new Error(`feb token page ${res.status}`);
  const html = await res.text();
  const m = html.match(/eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/);
  if (!m) throw new Error("feb token not found");
  const token = m[0];
  tokenCache = { token, exp: now + 20 * 60 * 60 * 1000 };
  return token;
}

async function livestats(path: string): Promise<any> {
  const token = await getToken();
  const res = await fetch(`${API}/${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      Origin: "https://baloncestoenvivo.feb.es",
      Referer: "https://baloncestoenvivo.feb.es/",
      "user-agent": UA,
    },
  });
  if (!res.ok) throw new Error(`livestats ${path} ${res.status}`);
  return res.json();
}

function num(v: unknown): number {
  if (v == null || v === "") return 0;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function teamTotals(t: any): FebTeamTotals {
  return {
    id: String(t.id ?? ""),
    name: String(t.name ?? ""),
    logo: t.logo || undefined,
    pts: num(t.pts),
    fgm: num(t.fgm),
    fga: num(t.fga),
    fgp: String(t.fgp ?? "0"),
    p2m: num(t.p2m),
    p2a: num(t.p2a),
    p2p: String(t.p2p ?? "0"),
    p3m: num(t.p3m),
    p3a: num(t.p3a),
    p3p: String(t.p3p ?? "0"),
    p1m: num(t.p1m),
    p1a: num(t.p1a),
    p1p: String(t.p1p ?? "0"),
    ro: num(t.ro),
    rd: num(t.rd),
    rt: num(t.rt),
    assist: num(t.assist),
    st: num(t.st),
    to: num(t.to),
    bs: num(t.bs),
    pf: num(t.pf ?? t.fouls),
    val: t.val != null && t.val !== "" ? num(t.val) : null,
  };
}

function playerOf(p: any): FebPlayer {
  return {
    id: String(p.id ?? ""),
    no: String(p.no ?? ""),
    name: String(p.name ?? ""),
    min: String(p.minFormatted ?? p.min ?? ""),
    pts: num(p.pts),
    p2m: num(p.p2m),
    p2a: num(p.p2a),
    p3m: num(p.p3m),
    p3a: num(p.p3a),
    p1m: num(p.p1m),
    p1a: num(p.p1a),
    ro: num(p.ro),
    rd: num(p.rd),
    rt: num(p.rt ?? p.reb),
    assist: num(p.assist),
    st: num(p.st),
    to: num(p.to),
    bs: num(p.bs),
    pf: num(p.pf),
    val: num(p.val),
    pllss: num(p.pllss),
  };
}

function statusFromHeader(header: any): FebMatchStatus {
  const code = String(header?.status ?? "");
  const text = String(header?.statusText ?? header?.time ?? "").toUpperCase();
  if (code === "3" || /FINAL|FINISHED|END/i.test(text)) return "finished";
  if (code === "2" || /IN_PROGRESS|LIVE|EN JUEGO|PROGRESS/i.test(text)) return "live";
  if (/Q[1-4]|DESCANS|HT|OT/i.test(text)) return "live";
  if (header?.quarter && num(header.quarter) >= 1 && text && text !== "FINAL") {
    if (/^\d{1,2}:\d{2}$/.test(String(header.time ?? ""))) return "live";
  }
  return "scheduled";
}

function periodClock(header: any, matchStatus: FebMatchStatus): { period: string; displayClock: string } {
  const q = num(header?.quarter);
  const time = String(header?.time ?? "").trim();
  const text = String(header?.statusText ?? "").trim();
  if (matchStatus === "finished") return { period: "Final", displayClock: "Fin" };
  if (matchStatus === "scheduled") return { period: "Previsto", displayClock: "" };
  if (/DESCANS|HALF|HT/i.test(text) || /DESCANS|HALF|HT/i.test(time)) {
    return { period: "Descanso", displayClock: "Descanso" };
  }
  const period = q >= 1 && q <= 4 ? `P${q}` : q > 4 ? `PR${q - 4}` : text || "En juego";
  const displayClock = /^\d{1,2}:\d{2}$/.test(time) ? time : period;
  return { period, displayClock };
}

export async function fetchFebMatchStats(gameId: number): Promise<FebMatchStats | null> {
  try {
    const [teamPayload, boxPayload] = await Promise.all([
      livestats(`TeamStats/${gameId}`),
      livestats(`BoxScore/${gameId}`),
    ]);
    const header = teamPayload?.HEADER ?? boxPayload?.HEADER;
    if (!header) return null;

    const matchStatus = statusFromHeader(header);
    const { period, displayClock } = periodClock(header, matchStatus);

    const qRaw = header.QUARTERS?.QUARTER ?? [];
    const quarters: FebQuarter[] = (Array.isArray(qRaw) ? qRaw : []).map((q: any) => ({
      n: String(q.n ?? ""),
      home: num(q.scoreA),
      away: num(q.scoreB),
    }));

    const tsTeams = teamPayload?.TEAMSTATS?.TEAM ?? [];
    const boxTeams = boxPayload?.BOXSCORE?.TEAM ?? [];
    const headerTeams = header.TEAM ?? [];

    const homeTotal =
      (boxTeams[0]?.TOTAL && teamTotals(boxTeams[0].TOTAL)) ||
      (tsTeams[0] && teamTotals(tsTeams[0])) ||
      (headerTeams[0] && teamTotals(headerTeams[0]));
    const awayTotal =
      (boxTeams[1]?.TOTAL && teamTotals(boxTeams[1].TOTAL)) ||
      (tsTeams[1] && teamTotals(tsTeams[1])) ||
      (headerTeams[1] && teamTotals(headerTeams[1]));
    if (!homeTotal || !awayTotal) return null;

    // Prefer team name labels from header when totals lack name
    if (headerTeams[0]?.name && !homeTotal.name) homeTotal.name = String(headerTeams[0].name);
    if (headerTeams[1]?.name && !awayTotal.name) awayTotal.name = String(headerTeams[1].name);

    let homeScore = homeTotal.pts;
    let awayScore = awayTotal.pts;
    if (!homeScore && !awayScore && quarters.length) {
      homeScore = quarters.reduce((s, q) => s + q.home, 0);
      awayScore = quarters.reduce((s, q) => s + q.away, 0);
    }

    const homePlayers = (boxTeams[0]?.PLAYER ?? []).map(playerOf);
    const awayPlayers = (boxTeams[1]?.PLAYER ?? []).map(playerOf);
    const refs = [header.referee1, header.referee2, header.referee3].filter(Boolean).map(String);

    return {
      gameId,
      matchStatus,
      statusText: String(header.statusText ?? header.time ?? ""),
      period,
      displayClock,
      starttime: String(header.starttime ?? ""),
      venue: String(header.field ?? header.place ?? ""),
      referees: refs,
      quarters,
      homeScore,
      awayScore,
      home: { ...homeTotal, pts: homeScore },
      away: { ...awayTotal, pts: awayScore },
      homePlayers,
      awayPlayers,
      source: "feb-livestats",
    };
  } catch (err) {
    console.error("[feb-livestats]", gameId, err);
    return null;
  }
}

async function withGameTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    p.catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

/** Lightweight score-only fetch for feed overlays. */
async function fetchFebScoreOnly(gameId: number): Promise<{
  matchStatus: FebMatchStatus;
  homeScore: number;
  awayScore: number;
  period: string;
  displayClock: string;
} | null> {
  try {
    const teamPayload = await livestats(`TeamStats/${gameId}`);
    const header = teamPayload?.HEADER;
    if (!header) return null;
    const matchStatus = statusFromHeader(header);
    if (matchStatus === "scheduled") return null;
    const { period, displayClock } = periodClock(header, matchStatus);
    const tsTeams = teamPayload?.TEAMSTATS?.TEAM ?? [];
    const qRaw = header.QUARTERS?.QUARTER ?? [];
    const quarters = (Array.isArray(qRaw) ? qRaw : []).map((q: any) => ({
      home: num(q.scoreA),
      away: num(q.scoreB),
    }));
    let homeScore = num(tsTeams[0]?.pts);
    let awayScore = num(tsTeams[1]?.pts);
    if (!homeScore && !awayScore && quarters.length) {
      homeScore = quarters.reduce((s: number, q: { home: number }) => s + q.home, 0);
      awayScore = quarters.reduce((s: number, q: { away: number }) => s + q.away, 0);
    }
    return { matchStatus, homeScore, awayScore, period, displayClock };
  } catch {
    return null;
  }
}

/**
 * Sync FEB scores for the feed:
 * - always load persisted finals (so scores never vanish after the live window)
 * - refresh live / recent kickoffs from LiveStats
 * - when a game is FINAL, persist it
 */
export async function fetchFebLiveOverlays(
  candidates: Array<{ matchId: string; kickoff: string }>,
  now = Date.now(),
): Promise<Record<string, FebLiveOverlay>> {
  const { getFebResultsMap, upsertFebResults } = await import("./feb-results.server");

  const persisted = await getFebResultsMap();
  const out: Record<string, FebLiveOverlay> = { ...persisted };

  // Live window + several days after tip-off to capture FINAL and re-persist
  const WINDOW_BEFORE = 10 * 24 * 60 * 60 * 1000; // 10 days
  const WINDOW_AFTER = 3 * 60 * 60 * 1000;

  const active = candidates
    .filter((c) => {
      const t = Date.parse(c.kickoff);
      if (!Number.isFinite(t)) return false;
      if (!FEB_GAME_BY_MATCH[c.matchId]) return false;
      return t >= now - WINDOW_BEFORE && t <= now + WINDOW_AFTER;
    })
    .sort((a, b) => {
      const da = Date.parse(a.kickoff) - now;
      const db = Date.parse(b.kickoff) - now;
      const aPri = da <= 0 ? 0 : 1;
      const bPri = db <= 0 ? 0 : 1;
      if (aPri !== bPri) return aPri - bPri;
      return Math.abs(da) - Math.abs(db);
    });

  // Prefer games without a finished persisted score, and live-window games first
  const needFetch = active.filter((c) => {
    const prev = persisted[c.matchId];
    if (prev?.status === "finished") return false; // already locked in
    return true;
  });

  // Always re-check up to 4 most recent tip-offs even if persisted, in case of corrections
  const recent = active.slice(0, 4);
  const toFetch = [...new Map([...needFetch, ...recent].map((c) => [c.matchId, c])).values()].slice(
    0,
    12,
  );

  const fresh: FebLiveOverlay[] = [];
  await Promise.all(
    toFetch.map(async (c) => {
      const gameId = FEB_GAME_BY_MATCH[c.matchId]!;
      const score = await withGameTimeout(fetchFebScoreOnly(gameId), 4500);
      if (!score) return;
      const row: FebLiveOverlay = {
        matchId: c.matchId,
        status: score.matchStatus as MatchStatus,
        homeScore: score.homeScore,
        awayScore: score.awayScore,
        period: score.period,
        displayClock: score.displayClock,
      };
      out[c.matchId] = row;
      fresh.push(row);
    }),
  );

  // Persist anything live or finished so home/calendar keep the score after the window
  if (fresh.length) {
    try {
      await upsertFebResults(fresh);
    } catch (err) {
      console.error("[feb-results] persist", err);
    }
  }

  return out;
}

/** One-shot backfill of known finished games (e.g. after deploy). */
export async function backfillFebFinals(matchIds: string[]): Promise<void> {
  const { upsertFebResults } = await import("./feb-results.server");
  const rows: FebLiveOverlay[] = [];
  for (const matchId of matchIds) {
    const gameId = FEB_GAME_BY_MATCH[matchId];
    if (!gameId) continue;
    const score = await withGameTimeout(fetchFebScoreOnly(gameId), 6000);
    if (!score || score.matchStatus !== "finished") continue;
    rows.push({
      matchId,
      status: "finished",
      homeScore: score.homeScore,
      awayScore: score.awayScore,
      period: "Final",
      displayClock: "Fin",
    });
  }
  if (rows.length) await upsertFebResults(rows);
}

export function febGameIdForMatch(matchId: string): number | undefined {
  return FEB_GAME_BY_MATCH[matchId];
}

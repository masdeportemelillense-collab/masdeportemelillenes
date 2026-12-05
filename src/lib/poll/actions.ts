import { createServerFn } from "@tanstack/react-start";
import { matchById } from "@/data/matches";
import type { PollChoice } from "./store.server";

async function clientIp(): Promise<string> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const req = getRequest();
    const h = req.headers;
    const xf = h.get("x-forwarded-for")?.split(",")[0]?.trim();
    const real = h.get("x-real-ip")?.trim();
    const cf = h.get("cf-connecting-ip")?.trim();
    return xf || real || cf || "unknown";
  } catch {
    return "unknown";
  }
}

function isClosed(kickoffIso: string): boolean {
  const t = new Date(kickoffIso).getTime();
  if (Number.isNaN(t)) return true;
  // Cierra 1 minuto antes del inicio
  return Date.now() >= t - 60_000;
}

export type PollView = {
  home: number;
  draw: number;
  away: number;
  total: number;
  closed: boolean;
  myVote: PollChoice | null;
};

function toView(
  poll: { home: number; draw: number; away: number; voters: Record<string, PollChoice> },
  ipHash: string,
  closed: boolean,
): PollView {
  return {
    home: poll.home,
    draw: poll.draw,
    away: poll.away,
    total: poll.home + poll.draw + poll.away,
    closed,
    myVote: poll.voters[ipHash] ?? null,
  };
}

export const getMatchPoll = createServerFn({ method: "GET" })
  .inputValidator((d: { matchId: string }) => d)
  .handler(async ({ data }): Promise<PollView> => {
    const matchId = String(data.matchId || "");
    const match = matchById[matchId];
    const { getMatchPoll: load, hashIp } = await import("./store.server");
    const poll = await load(matchId);
    const ipHash = hashIp(await clientIp());
    const closed = match ? isClosed(match.kickoff) : true;
    return toView(poll, ipHash, closed);
  });

export const voteMatchPoll = createServerFn({ method: "POST" })
  .inputValidator((d: { matchId: string; choice: PollChoice }) => d)
  .handler(async ({ data }) => {
    const matchId = String(data.matchId || "");
    const choice = data.choice;
    if (choice !== "home" && choice !== "draw" && choice !== "away") {
      return { ok: false as const, error: "Opción no válida." };
    }
    const match = matchById[matchId];
    if (!match) return { ok: false as const, error: "Partido no encontrado." };
    if (isClosed(match.kickoff)) {
      return { ok: false as const, error: "La encuesta ya está cerrada." };
    }
    const { castVote, hashIp } = await import("./store.server");
    const ipHash = hashIp(await clientIp());
    const result = await castVote(matchId, ipHash, choice);
    if (!result.ok) {
      return {
        ok: false as const,
        error: result.error,
        poll: toView(result.poll, ipHash, true),
      };
    }
    return {
      ok: true as const,
      poll: toView(result.poll, ipHash, false),
    };
  });

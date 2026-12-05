import { createHash } from "node:crypto";
import { readDoc, updateDoc } from "@/lib/persist.server";

export type PollChoice = "home" | "draw" | "away";

export type MatchPoll = {
  home: number;
  draw: number;
  away: number;
  /** sha256 of IP → choice */
  voters: Record<string, PollChoice>;
};

type PollDoc = Record<string, MatchPoll>;

const KEY = "match-polls";

function emptyPoll(): MatchPoll {
  return { home: 0, draw: 0, away: 0, voters: {} };
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`mdm-poll|${ip}`).digest("hex").slice(0, 32);
}

export async function getMatchPoll(matchId: string): Promise<MatchPoll> {
  const all = await readDoc<PollDoc>(KEY, {});
  return all[matchId] ?? emptyPoll();
}

export async function castVote(
  matchId: string,
  ipHash: string,
  choice: PollChoice,
): Promise<{ ok: true; poll: MatchPoll } | { ok: false; error: string; poll: MatchPoll }> {
  let error = "";
  const next = await updateDoc<PollDoc>(KEY, {}, (all) => {
    const current = all[matchId] ?? emptyPoll();
    if (current.voters[ipHash]) {
      error = "Ya has votado en este partido.";
      return all;
    }
    const poll: MatchPoll = {
      home: current.home,
      draw: current.draw,
      away: current.away,
      voters: { ...current.voters, [ipHash]: choice },
    };
    poll[choice] += 1;
    return { ...all, [matchId]: poll };
  });
  const poll = next[matchId] ?? emptyPoll();
  if (error) return { ok: false, error, poll };
  return { ok: true, poll };
}

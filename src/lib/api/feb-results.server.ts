/** Persisted final (and last-known) scores from FEB LiveStats. */

import type { FebLiveOverlay } from "@/lib/api/types";
import { readDoc, updateDoc } from "@/lib/persist.server";

const KEY = "feb-results";

export type FebStoredResult = FebLiveOverlay & { updatedAt: number };

function asMap(rows: FebStoredResult[]): Map<string, FebStoredResult> {
  const store = new Map<string, FebStoredResult>();
  for (const row of rows) {
    if (row?.matchId) store.set(row.matchId, row);
  }
  return store;
}

export async function listFebResults(): Promise<FebStoredResult[]> {
  const rows = await readDoc<FebStoredResult[]>(KEY, []);
  return rows.filter((r) => r?.matchId);
}

export async function getFebResultsMap(): Promise<Record<string, FebLiveOverlay>> {
  const rows = await listFebResults();
  const out: Record<string, FebLiveOverlay> = {};
  for (const r of rows) {
    out[r.matchId] = {
      matchId: r.matchId,
      status: r.status,
      homeScore: r.homeScore,
      awayScore: r.awayScore,
      period: r.period,
      displayClock: r.displayClock,
    };
  }
  return out;
}

export async function upsertFebResult(row: FebLiveOverlay): Promise<void> {
  await updateDoc<FebStoredResult[]>(KEY, [], (rows) => {
    const store = asMap(rows);
    const prev = store.get(row.matchId);
    // Never downgrade a finished result to live/scheduled with worse data
    if (prev?.status === "finished" && row.status !== "finished") {
      return [...store.values()];
    }
    store.set(row.matchId, { ...row, updatedAt: Date.now() });
    return [...store.values()];
  });
}

export async function upsertFebResults(rows: FebLiveOverlay[]): Promise<void> {
  if (!rows.length) return;
  await updateDoc<FebStoredResult[]>(KEY, [], (existing) => {
    const store = asMap(existing);
    for (const row of rows) {
      const prev = store.get(row.matchId);
      if (prev?.status === "finished" && row.status !== "finished") continue;
      store.set(row.matchId, { ...row, updatedAt: Date.now() });
    }
    return [...store.values()];
  });
}

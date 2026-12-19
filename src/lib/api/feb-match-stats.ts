import { createServerFn } from "@tanstack/react-start";
import type { FebMatchStats } from "./feb-livestats.server";

export const getFebMatchStats = createServerFn({ method: "POST" })
  .inputValidator((d: { matchId: string }) => d)
  .handler(async ({ data }): Promise<FebMatchStats | null> => {
    try {
      const matchId = String(data?.matchId ?? "").trim();
      if (!matchId) return null;
      const { febGameIdForMatch, fetchFebMatchStats } = await import("./feb-livestats.server");
      const gameId = febGameIdForMatch(matchId);
      if (!gameId) {
        console.warn("[getFebMatchStats] sin mapping", matchId);
        return null;
      }
      const stats = await fetchFebMatchStats(gameId);
      if (!stats) console.warn("[getFebMatchStats] sin datos", matchId, gameId);
      return stats;
    } catch (err) {
      console.error("[getFebMatchStats]", err);
      return null;
    }
  });

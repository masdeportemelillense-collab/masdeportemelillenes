import { createServerFn } from "@tanstack/react-start";
import type { FebMatchStats } from "./feb-livestats.server";

export const getFebMatchStats = createServerFn({ method: "GET" })
  .inputValidator((d: { matchId: string }) => d)
  .handler(async ({ data }): Promise<FebMatchStats | null> => {
    try {
      const { febGameIdForMatch, fetchFebMatchStats } = await import("./feb-livestats.server");
      const gameId = febGameIdForMatch(data.matchId);
      if (!gameId) return null;
      return await fetchFebMatchStats(gameId);
    } catch (err) {
      console.error("[getFebMatchStats]", err);
      return null;
    }
  });

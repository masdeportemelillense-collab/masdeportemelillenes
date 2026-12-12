import { useQuery } from "@tanstack/react-query";
import { getFebMatchStats } from "@/lib/api/feb-match-stats";
import type { FebMatchStats } from "@/lib/api/feb-livestats.server";

const LIVE_MS = 8_000;
const IDLE_MS = 45_000;

export function useFebMatchStats(matchId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["feb-match-stats", matchId],
    queryFn: () => getFebMatchStats({ data: { matchId: matchId! } }),
    enabled: Boolean(enabled && matchId),
    staleTime: 5_000,
    refetchInterval: (query) => {
      const d = query.state.data as FebMatchStats | null | undefined;
      if (!d) return LIVE_MS;
      if (d.matchStatus === "live") return LIVE_MS;
      if (d.matchStatus === "finished") return false;
      return IDLE_MS;
    },
    retry: 1,
  });
}

import { createServerFn } from "@tanstack/react-start";
import type { LiveSnapshot } from "@/lib/api/types";

function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

const EMPTY_SNAP: LiveSnapshot = {
  fetchedAt: Date.now(),
  ok: false,
  error: "timeout",
  events: [],
  tables: {},
};

export const getLiveSnapshot = createServerFn({ method: "GET" }).handler(
  async (): Promise<LiveSnapshot> => {
    const { fetchLiveSnapshot } = await import("./thesportsdb.server");

    const snap = await withTimeout(fetchLiveSnapshot(), 8000, EMPTY_SNAP);

    try {
      const { listOverrides, upsertOverride } = await import("@/lib/admin/store.server");
      const { getCatalog } = await import("@/lib/catalog/store.server");
      const { listBadgeOverrides, listNameOverrides } = await import("@/lib/badges/store.server");
      const { scrapeLiveScore } = await import("@/lib/admin/live-scrape.server");
      const { matchById } = await import("@/data/matches");
      const { FEB_GAME_BY_MATCH, fetchFebLiveOverlays } = await import("./feb-livestats.server");

      const extras = await withTimeout(
        (async () => {
          const catalog = await getCatalog();
          let overrides = await listOverrides();

          const rusadir = overrides.find((o) => o.matchId === "dhj-41");
          if (rusadir && ((rusadir.homeScore ?? 0) > 10 || (rusadir.awayScore ?? 0) > 10)) {
            await upsertOverride({
              ...rusadir,
              homeScore: 0,
              awayScore: 0,
              updatedAt: Date.now(),
            });
            overrides = await listOverrides();
          }

          const withUrl = overrides.filter((o) => o.liveUrl && o.status === "live").slice(0, 3);
          for (const ov of withUrl) {
            try {
              const score = await scrapeLiveScore(ov.liveUrl!);
              if (score && (score.home !== ov.homeScore || score.away !== ov.awayScore)) {
                await upsertOverride({
                  ...ov,
                  homeScore: score.home,
                  awayScore: score.away,
                  status: "live",
                  updatedAt: Date.now(),
                });
              }
            } catch {
              // ignore
            }
          }

          // FEB LiveStats scores for home feed (Soler, Melilla BSK, La Salle…)
          const candidates = Object.keys(FEB_GAME_BY_MATCH)
            .map((matchId) => {
              const m = matchById[matchId];
              return m ? { matchId, kickoff: m.kickoff } : null;
            })
            .filter((x): x is { matchId: string; kickoff: string } => Boolean(x));

          const febLive = await withTimeout(fetchFebLiveOverlays(candidates), 6000, {});

          return {
            overrides: await listOverrides(),
            catalogTeams: catalog.teams,
            catalogMatches: catalog.matches,
            badgeOverrides: await listBadgeOverrides(),
            nameOverrides: await listNameOverrides(),
            febLive,
          };
        })(),
        14000,
        {
          overrides: [] as any[],
          catalogTeams: [] as any[],
          catalogMatches: [] as any[],
          badgeOverrides: [] as any[],
          nameOverrides: [] as any[],
          febLive: {} as Record<string, any>,
        },
      );

      return { ...snap, ...extras };
    } catch {
      return snap;
    }
  },
);

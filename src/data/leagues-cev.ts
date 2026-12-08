import type { League } from "@/lib/types";

const t = (name: string, short: string, id?: string) => ({ name, short, id });

/** CEV Challenge Cup (voleibol masculino). */
export const cevChallengeCupLeague: League = {
  id: "cev-challenge-cup",
  name: "CEV Challenge Cup",
  shortName: "Challenge Cup",
  sport: "voleibol",
  scoring: "volley",
  format: "cup",
  teams: [
    t("CV Melilla", "CVM", "cv-melilla-m"),
    t("CD Cisneros La Laguna", "CIS"),
  ],
};

import { readDoc, updateDoc } from "@/lib/persist.server";
import type { TvBroadcast } from "./types";
import { toEmbedUrl } from "./types";

const KEY = "tv-broadcasts";

export async function listBroadcasts(includeDrafts = false): Promise<TvBroadcast[]> {
  const all = await readDoc<TvBroadcast[]>(KEY, []);
  return all
    .filter((b) => includeDrafts || b.published)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveBroadcast(input: {
  id?: string;
  title: string;
  description?: string;
  sourceUrl: string;
  published?: boolean;
}): Promise<TvBroadcast> {
  const title = input.title.trim();
  if (title.length < 2) throw new Error("Pon el nombre del partido o emisión");
  const sourceUrl = input.sourceUrl.trim();
  const embedUrl = toEmbedUrl(sourceUrl);
  if (!embedUrl) throw new Error("URL no válida. Usa un enlace de YouTube, Twitch, Vimeo u otra web https.");

  const now = Date.now();
  let saved: TvBroadcast | null = null;
  await updateDoc<TvBroadcast[]>(KEY, [], (rows) => {
    const id = input.id || `${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const existing = rows.find((b) => b.id === id);
    const row: TvBroadcast = {
      id,
      title,
      description: (input.description ?? "").trim().slice(0, 300) || undefined,
      sourceUrl,
      embedUrl,
      published: input.published !== false,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    saved = row;
    return [...rows.filter((b) => b.id !== id), row];
  });
  return saved!;
}

export async function deleteBroadcast(id: string): Promise<void> {
  await updateDoc<TvBroadcast[]>(KEY, [], (rows) => rows.filter((b) => b.id !== id));
}

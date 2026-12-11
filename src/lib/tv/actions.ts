import { createServerFn } from "@tanstack/react-start";
import type { TvBroadcast } from "./types";

export const listTvBroadcasts = createServerFn({ method: "GET" }).handler(async (): Promise<TvBroadcast[]> => {
  const { listBroadcasts } = await import("./store.server");
  return listBroadcasts(false);
});

export const adminListTvBroadcasts = createServerFn({ method: "GET" }).handler(async () => {
  const { requireAdmin } = await import("@/lib/admin/session.server");
  if (!(await requireAdmin())) return { ok: false as const, items: [] as TvBroadcast[] };
  const { listBroadcasts } = await import("./store.server");
  return { ok: true as const, items: await listBroadcasts(true) };
});

export const adminSaveTvBroadcast = createServerFn({ method: "POST" })
  .inputValidator((d: { id?: string; title: string; description?: string; sourceUrl: string; published?: boolean }) => d)
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin/session.server");
    if (!(await requireAdmin())) return { ok: false as const, error: "Sesión caducada." };
    try {
      const { saveBroadcast } = await import("./store.server");
      const item = await saveBroadcast(data);
      return { ok: true as const, item };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : "Error al guardar" };
    }
  });

export const adminDeleteTvBroadcast = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin/session.server");
    if (!(await requireAdmin())) return { ok: false as const, error: "Sesión caducada." };
    const { deleteBroadcast } = await import("./store.server");
    await deleteBroadcast(data.id);
    return { ok: true as const };
  });

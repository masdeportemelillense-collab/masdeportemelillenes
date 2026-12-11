import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Tv } from "lucide-react";
import { listTvBroadcasts } from "@/lib/tv/actions";
import type { TvBroadcast } from "@/lib/tv/types";

export const Route = createFileRoute("/tv")({ component: TvPage });

function TvPage() {
  const q = useQuery({ queryKey: ["tv-broadcasts"], queryFn: () => listTvBroadcasts() });
  const items = q.data ?? [];
  return (
    <div className="space-y-8">
      <header>
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-accent">Emisiones</p>
        <h1 className="mt-2 flex items-center gap-3 font-display text-5xl leading-none">
          <Tv className="size-10 text-accent" aria-hidden />
          Más TV Melillense
        </h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Partidos y retransmisiones de equipos melillenses. Dale al play: el vídeo se reproduce aquí mismo.
        </p>
      </header>
      {q.isLoading ? <p className="text-sm text-muted">Cargando emisiones…</p> : null}
      {items.length === 0 && !q.isLoading ? (
        <p className="rounded-xl bg-surface px-4 py-10 text-center text-sm text-muted">
          Aún no hay emisiones publicadas. El administrador las añade desde el panel.
        </p>
      ) : (
        <div className="space-y-6">
          {items.map((b) => (
            <BroadcastCard key={b.id} item={b} />
          ))}
        </div>
      )}
    </div>
  );
}

function BroadcastCard({ item }: { item: TvBroadcast }) {
  return (
    <article className="overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-border)]">
      <div className="px-5 pt-5 pb-3">
        <h2 className="font-display text-2xl leading-tight">{item.title}</h2>
        {item.description ? <p className="mt-1 text-sm text-muted">{item.description}</p> : null}
      </div>
      <div className="relative aspect-video w-full bg-black">
        <iframe
          title={item.title}
          src={item.embedUrl}
          className="absolute inset-0 h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </article>
  );
}

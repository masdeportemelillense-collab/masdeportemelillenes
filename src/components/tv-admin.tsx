import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { adminDeleteTvBroadcast, adminListTvBroadcasts, adminSaveTvBroadcast } from "@/lib/tv/actions";
import type { TvBroadcast } from "@/lib/tv/types";

export function TvAdmin() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-tv"], queryFn: () => adminListTvBroadcasts() });
  const [editing, setEditing] = useState<Partial<TvBroadcast> | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["admin-tv"] });
  const items = q.data?.ok ? q.data.items : [];
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl">Más TV Melillense</h2>
        <button
          type="button"
          className="h-9 rounded-md bg-accent px-3 text-sm text-bg"
          onClick={() => setEditing({ title: "", description: "", sourceUrl: "", published: true })}
        >
          Nueva emisión
        </button>
      </div>
      <p className="text-sm text-muted">
        Indica el partido y pega el enlace de YouTube (u otra web). En la página pública se carga el reproductor incrustado, no un simple enlace.
      </p>
      {editing ? (
        <Editor
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refresh();
          }}
        />
      ) : null}
      <div className="space-y-2">
        {items.map((b) => (
          <div key={b.id} className="flex items-center justify-between rounded-xl bg-surface p-3">
            <div className="min-w-0">
              <p className="font-medium">
                {b.title} {!b.published ? <span className="text-xs text-muted">(oculto)</span> : null}
              </p>
              <p className="truncate text-xs text-muted">{b.sourceUrl}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" className="h-8 rounded-md bg-surface-2 px-2 text-xs" onClick={() => setEditing(b)}>
                Editar
              </button>
              <DeleteButton id={b.id} onDone={refresh} />
            </div>
          </div>
        ))}
        {items.length === 0 ? <p className="text-sm text-muted">No hay emisiones. Crea la primera con el botón de arriba.</p> : null}
      </div>
    </div>
  );
}

function Editor({
  item,
  onClose,
  onSaved,
}: {
  item: Partial<TvBroadcast>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(item.title ?? "");
  const [description, setDescription] = useState(item.description ?? "");
  const [sourceUrl, setSourceUrl] = useState(item.sourceUrl ?? "");
  const [published, setPublished] = useState(item.published !== false);
  const [msg, setMsg] = useState("");
  const save = useMutation({
    mutationFn: () =>
      adminSaveTvBroadcast({
        data: { id: item.id, title, description, sourceUrl, published },
      }),
    onSuccess: (res) => {
      if (res.ok) onSaved();
      else setMsg(res.error);
    },
  });
  return (
    <form
      className="space-y-3 rounded-xl bg-surface-2 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setMsg("");
        save.mutate();
      }}
    >
      <label className="block text-xs uppercase tracking-wider text-muted">
        Partido / título
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. CV Melilla – CD Cisneros · Challenge Cup"
          className="mt-1 h-10 w-full rounded-md bg-surface px-3 text-sm"
          required
        />
      </label>
      <label className="block text-xs uppercase tracking-wider text-muted">
        Nota corta (opcional)
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ida, 19:00, Tenerife…"
          className="mt-1 h-10 w-full rounded-md bg-surface px-3 text-sm"
        />
      </label>
      <label className="block text-xs uppercase tracking-wider text-muted">
        Enlace YouTube u otra web
        <input
          value={sourceUrl}
          onChange={(e) => setSourceUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=… o youtu.be/…"
          className="mt-1 h-10 w-full rounded-md bg-surface px-3 text-sm"
          required
        />
      </label>
      <p className="text-[11px] text-muted">
        Acepta enlaces normales de YouTube, Twitch o Vimeo. Se transforman en reproductor embebido en la web.
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Visible en Más TV
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={save.isPending} className="h-9 rounded-md bg-accent px-3 text-sm text-bg">
          {save.isPending ? "Guardando…" : "Guardar"}
        </button>
        <button type="button" className="h-9 rounded-md bg-surface px-3 text-sm" onClick={onClose}>
          Cancelar
        </button>
        {msg ? <span className="text-xs text-muted">{msg}</span> : null}
      </div>
    </form>
  );
}

function DeleteButton({ id, onDone }: { id: string; onDone: () => void }) {
  const del = useMutation({
    mutationFn: () => adminDeleteTvBroadcast({ data: { id } }),
    onSuccess: () => onDone(),
  });
  return (
    <button
      type="button"
      className="h-8 rounded-md bg-surface-2 px-2 text-xs text-muted"
      onClick={() => {
        if (confirm("¿Borrar esta emisión?")) del.mutate();
      }}
    >
      Borrar
    </button>
  );
}

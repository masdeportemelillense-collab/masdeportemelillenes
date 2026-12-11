export type TvBroadcast = {
  id: string;
  title: string;
  description?: string;
  /** Original URL pasted by admin (watch, share, embed…). */
  sourceUrl: string;
  /** Resolved embed URL for iframe. */
  embedUrl: string;
  published: boolean;
  createdAt: number;
  updatedAt: number;
};

/** Turn a watch/share URL into an embeddable player URL when possible. */
export function toEmbedUrl(raw: string): string | null {
  const input = raw.trim();
  if (!input) return null;

  // Already an embed URL or generic iframe target
  try {
    const u = new URL(input.startsWith("http") ? input : `https://${input}`);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();

    // YouTube
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname.startsWith("/embed/")) return u.toString();
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      const parts = u.pathname.split("/").filter(Boolean);
      // /live/ID /shorts/ID /v/ID
      if (parts.length >= 2 && ["live", "shorts", "v"].includes(parts[0])) {
        return `https://www.youtube.com/embed/${parts[1]}`;
      }
    }

    // Twitch channel or video (parent must match site host in production)
    if (host === "twitch.tv" || host === "www.twitch.tv" || host === "m.twitch.tv") {
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0] === "videos" && parts[1]) {
        return `https://player.twitch.tv/?video=${parts[1]}&parent=masdeportemelillense.com&parent=localhost&autoplay=false`;
      }
      if (parts[0]) {
        return `https://player.twitch.tv/?channel=${parts[0]}&parent=masdeportemelillense.com&parent=localhost&autoplay=false`;
      }
    }

    // Vimeo
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      if (host === "player.vimeo.com") return u.toString();
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }

    // Generic https URL — use as iframe src (admin responsibility)
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
  } catch {
    return null;
  }
  return null;
}

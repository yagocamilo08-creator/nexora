// Pesquisa de vídeos no YouTube Data API v3. A chave nunca sai do servidor.
import type { YoutubeSearchRequest, YoutubeSearchResponse, YoutubeVideo } from "../shared/schemas.js";
import { UpstreamError } from "./ai.js";

const API = "https://www.googleapis.com/youtube/v3";

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

async function call<T>(path: string, params: Record<string, string>): Promise<T> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new UpstreamError("YouTube não configurado: defina YOUTUBE_API_KEY no .env do servidor.", 503);
  const qs = new URLSearchParams({ ...params, key });
  const res = await fetch(`${API}/${path}?${qs}`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) {
    const status = res.status === 403 ? 429 : 502; // 403 = cota esgotada na maioria dos casos
    throw new UpstreamError(`YouTube respondeu ${res.status}: ${(await res.text()).slice(0, 200)}`, status);
  }
  return res.json() as Promise<T>;
}

type SearchItem = { id: { videoId?: string }; snippet: { title: string; channelTitle: string } };
type StatusItem = { id: string; status: { embeddable: boolean; privacyStatus: string; uploadStatus: string } };

/** IDs que não existem mais, ficaram privados ou não permitem incorporação. */
async function unavailable(ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const data = await call<{ items: StatusItem[] }>("videos", { part: "status", id: ids.join(",") });
  const ok = new Set(
    data.items
      .filter((i) => i.status.embeddable && i.status.privacyStatus !== "private" && i.status.uploadStatus === "processed")
      .map((i) => i.id),
  );
  return ids.filter((id) => !ok.has(id));
}

export async function searchVideos(req: YoutubeSearchRequest): Promise<YoutubeSearchResponse> {
  const exclude = new Set(req.excludeIds);
  const [search, unavailableIds] = await Promise.all([
    call<{ items: SearchItem[] }>("search", {
      part: "snippet",
      type: "video",
      q: req.query,
      maxResults: String(Math.min(25, req.count + exclude.size + 4)),
      relevanceLanguage: "pt",
      regionCode: "BR",
      videoEmbeddable: "true",
      safeSearch: "moderate",
    }),
    unavailable(req.checkIds),
  ]);
  const videos: YoutubeVideo[] = search.items
    .filter((i) => i.id.videoId && !exclude.has(i.id.videoId))
    .slice(0, req.count)
    .map((i) => ({ youtubeId: i.id.videoId!, title: decode(i.snippet.title), channel: decode(i.snippet.channelTitle) }));
  return { videos, unavailableIds };
}

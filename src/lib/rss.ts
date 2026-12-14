import { getRss, type FeedItem } from "@braydev/venus-rss";
import {
  SOURCES,
  USER_AGENT,
  type Category,
  type NewsItem,
} from "../config/newsConfig";
import { slugForItem } from "./slug";

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const FEED_OPTIONS = {
  concurrency: 5,
  timeout: 8_000,
  mode: "lenient",
  headers: { "User-Agent": USER_AGENT },
} as const;

// fullText es el texto que trae el feed; sirve para resumir y no se guarda.
export type FetchedItem = NewsItem & { fullText: string };

const toFetchedItem = (
  item: FeedItem,
  sourceName: string,
  category: Category,
  regional?: boolean,
): FetchedItem | null => {
  // Sin fecha válida no se puede saber si la noticia es actual.
  const published = new Date(item.pubDate ?? "");
  if (!item.link || Number.isNaN(published.getTime())) return null;
  if (Date.now() - published.getTime() > MAX_AGE_MS) return null;

  const fullText = (item.content || item.description || "")
    .replace(/<[^>]*>?/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  const title = (item.title || "Sin título").trim();

  return {
    fullText,
    title,
    link: item.link,
    pubDate: published.toISOString(),
    contentSnippet: fullText.slice(0, 160) + (fullText.length >= 160 ? "..." : ""),
    category,
    ...(regional ? { regional: true } : {}),
    sourceName,
    thumbnail: item.image || null,
    slug: slugForItem(title, item.link),
  };
};

export const fetchAllNews = async (): Promise<FetchedItem[]> => {
  const sources = Object.entries(SOURCES).flatMap(([category, list]) =>
    list.map((source) => ({ ...source, category: category as Category })),
  );

  // Un feed caído no frena a los demás; los que fallan se reintentan una vez.
  const outcomes = new Map<number, Awaited<ReturnType<typeof getRss>>["results"][number]>();
  let missing = sources.map((_, index) => index);

  for (let attempt = 0; attempt < 2 && missing.length > 0; attempt++) {
    const { results } = await getRss(
      missing.map((index) => sources[index].url),
      FEED_OPTIONS,
    );
    missing = missing.filter((index, position) => {
      outcomes.set(index, results[position]);
      return !results[position].ok;
    });
  }

  return sources.flatMap((source, index) => {
    const outcome = outcomes.get(index);
    if (!outcome?.ok || !outcome.data) {
      console.warn(`[NewsService] RSS failed for ${source.name}: ${outcome?.error?.message}`);
      return [];
    }
    return outcome.data.items.flatMap(
      (item) => toFetchedItem(item, source.name, source.category, source.regional) ?? [],
    );
  });
};

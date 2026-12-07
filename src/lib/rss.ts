import { getRss, type VenusRssItem } from "@braydev/venus";
import { SOURCES, type NewsItem, type Category } from "../config/newsConfig";
import { slugForItem } from "./slug";

const MAX_CONCURRENT_FETCHES = 5;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const fetchWithConcurrencyLimit = async <T, R>(
  items: T[],
  limit: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> => {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (nextIndex < items.length) {
        const currentIndex = nextIndex++;
        results[currentIndex] = await mapper(items[currentIndex]);
      }
    },
  );

  await Promise.all(workers);
  return results;
};

// fullText es el texto que trae el feed; sirve para resumir y no se guarda.
export type FetchedItem = NewsItem & { fullText: string };

const transformItem = (
  item: VenusRssItem,
  sourceName: string,
  category: Category,
): FetchedItem | null => {
  // Sin fecha válida no se puede saber si la noticia es actual.
  const published = new Date(item.pubDate ?? "").getTime();
  if (!item.link || Number.isNaN(published)) return null;
  if (Date.now() - published > MAX_AGE_MS) return null;

  const htmlContent = item.content || item.description || "";

  const rawSnippet = htmlContent
    .replace(/<[^>]*>?/gm, "")
    .replace(/\s+/g, " ")
    .trim();

  const link = item.link;

  return {
    fullText: rawSnippet,
    title: (item.title || "Sin título").trim(),
    link,
    pubDate: item.pubDate!,
    contentSnippet:
      rawSnippet.slice(0, 160) + (rawSnippet.length >= 160 ? "..." : ""),
    category,
    sourceName,
    thumbnail: item.image || null,
    slug: slugForItem(item.title || "Sin título", link),
  };
};

const fetchNewsForSources = async (): Promise<FetchedItem[]> => {
  const selectedSources = Object.entries(SOURCES).flatMap(([cat, srcs]) =>
    srcs.map((s) => ({ ...s, category: cat as Category })),
  );

  const newsGroups = await fetchWithConcurrencyLimit(
    selectedSources,
    MAX_CONCURRENT_FETCHES,
    async (source) => {
      const { ok, data, error, errorCode } = await getRss(source.url, {
        timeout: 8000,
        rssMode: "lenient",
        retry: { attempts: 2, backoffMs: 500, maxBackoffMs: 3000 },
      });

      if (!ok || !data?.items?.length) {
        if (!ok) {
          console.warn(
            `[NewsService] RSS failed for ${source.name} (${errorCode}): ${error}`,
          );
        }

        return [];
      }

      return data.items.flatMap(
        (item) => transformItem(item, source.name, source.category) ?? [],
      );
    },
  );

  return newsGroups.flat();
};

export const fetchAllNews = async (): Promise<FetchedItem[]> =>
  fetchNewsForSources();

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { fetchAllNews, type FetchedItem } from "../src/lib/rss";
import { SOURCES, type NewsItem } from "../src/config/newsConfig";
import { createPool, type ArticleInput } from "./lib/providers";
import { extractArticle, MIN_BODY_CHARS } from "./lib/extract";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SNAPSHOT_PATH = join(ROOT, "src", "data", "news-snapshot.json");

// Subir este número obliga a regenerar los resúmenes hechos con un método anterior.
const SUMMARY_VERSION = 2;
const BATCH_SIZE = 3;
// Máximo de noticias pendientes; las resumidas se conservan hasta MAX_SUMMARIZED.
const MAX_ITEMS = 300;
const MAX_SUMMARIZED = 3000;
const MAX_ATTEMPTS = 2;
// Las publicadas duran 30 días; las pendientes, 7.
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const PENDING_MS = 7 * 24 * 60 * 60 * 1000;

// Con la cuota limitada se resume primero lo que más falta en el sitio.
const CATEGORY_PRIORITY = ["regional", "politica", "deportes", "general", "finanzas", "tecnologia"];

const loadEnv = () => {
  const envPath = join(ROOT, ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match) {
      const value = match[2].replace(/^["']|["']$/g, "").trim();
      if (!(match[1] in process.env)) process.env[match[1]] = value;
    }
  }
};

const readSnapshot = (): { generatedAt?: string; items: NewsItem[] } => {
  if (!existsSync(SNAPSHOT_PATH)) return { items: [] };
  try {
    return JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8"));
  } catch {
    return { items: [] };
  }
};

const byDate = (a: NewsItem, b: NewsItem) =>
  new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime();

// Alterna categorías (lo más reciente primero) para que la cuota no deje secciones vacías.
const interleaveByCategory = (items: NewsItem[]) => {
  const groups = new Map<string, NewsItem[]>();
  for (const item of [...items].sort(byDate)) {
    const key = item.regional ? "regional" : item.category;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const queues = CATEGORY_PRIORITY.map((category) => groups.get(category)).filter(
    (queue): queue is NewsItem[] => Boolean(queue),
  );
  const longest = Math.max(0, ...queues.map((q) => q.length));
  return Array.from({ length: longest }, (_, i) =>
    queues.flatMap((q) => (q[i] ? [q[i]] : [])),
  ).flat();
};

// Solo se recortan las pendientes: borrar una resumida rompería su página publicada.
const persist = (items: NewsItem[]) => {
  const summarized = items
    .filter((item) => item.resumen)
    .sort(byDate)
    .slice(0, MAX_SUMMARIZED)
    // El extracto del feed ya no se muestra: no hace falta guardarlo.
    .map((item) => ({ ...item, contentSnippet: "" }));
  const pending = interleaveByCategory(items.filter((item) => !item.resumen));
  const capped = [...summarized, ...pending.slice(0, MAX_ITEMS)].sort(byDate);
  writeFileSync(
    SNAPSHOT_PATH,
    JSON.stringify({ generatedAt: new Date().toISOString(), items: capped }, null, 2),
    "utf8",
  );
  return capped.length;
};

const mergeItems = (fresh: FetchedItem[], previous: NewsItem[]) => {
  const prevByLink = new Map(previous.map((item) => [item.link, item]));
  const merged = new Map<string, NewsItem>();
  const rssText = new Map<string, string>();

  for (const { fullText, ...item } of fresh) {
    const prev = prevByLink.get(item.link);
    // Una noticia que sigue en el feed conserva el resumen que ya tenía.
    if (prev?.resumenVersion === SUMMARY_VERSION) {
      item.resumen = prev.resumen;
      item.tags = prev.tags;
      item.resumenVersion = prev.resumenVersion;
      item.intentos = prev.intentos;
    }
    merged.set(item.link, item);
    rssText.set(item.link, fullText);
  }

  const activeSources = new Set(
    Object.values(SOURCES).flatMap((list) => list.map((s) => s.name)),
  );
  const now = Date.now();
  for (const old of previous) {
    // Snapshots antiguos: la categoría "local" pasó a ser una marca de fuente.
    const item: NewsItem =
      (old.category as string) === "local" ? { ...old, category: "general", regional: true } : old;
    if (
      merged.has(item.link) ||
      !activeSources.has(item.sourceName) ||
      now - new Date(item.pubDate).getTime() >
        (item.resumen ? RETENTION_MS : PENDING_MS)
    ) {
      continue;
    }
    if (item.resumenVersion !== SUMMARY_VERSION) {
      delete item.resumen;
      delete item.tags;
    }
    merged.set(item.link, item);
  }

  return { items: [...merged.values()], rssText };
};

const run = async () => {
  loadEnv();

  const pool = createPool();
  if (pool.size === 0) {
    throw new Error(
      "Sin API keys. Define OPENROUTER_API_KEY o GEMINI_API_KEY (ver .env.example).",
    );
  }
  console.log(`[Summarize] Prioridad de IA: ${pool.describe()}.`);

  console.time("[Summarize] fetchRSS");
  const fresh = await fetchAllNews();
  console.timeEnd("[Summarize] fetchRSS");
  console.log(`[Summarize] ${fresh.length} noticias frescas obtenidas.`);

  const { items, rssText } = mergeItems(fresh, readSnapshot().items);
  const pending = interleaveByCategory(
    items.filter((item) => !item.resumen && (item.intentos ?? 0) < MAX_ATTEMPTS),
  ).slice(0, MAX_ITEMS);
  console.log(`[Summarize] ${items.length} totales, ${pending.length} por resumir.`);

  let ok = 0;
  let discarded = 0;
  let noText = 0;
  let next = 0;

  while (next < pending.length && pool.hasAvailable()) {
    const batch: Array<{ item: NewsItem; input: ArticleInput }> = [];

    while (batch.length < BATCH_SIZE && next < pending.length) {
      const item = pending[next++];
      const feedText = rssText.get(item.link) ?? "";
      const body =
        (await extractArticle(item.link)) ??
        (feedText.length >= MIN_BODY_CHARS ? feedText.slice(0, 4_000) : null);

      if (!body) {
        // Sin texto real no se resume: la IA tendría que inventar.
        item.intentos = (item.intentos ?? 0) + 1;
        item.resumenVersion = SUMMARY_VERSION;
        noText++;
        continue;
      }
      batch.push({ item, input: { title: item.title, body } });
    }
    if (batch.length === 0) break;

    const results = await pool.summarize(batch.map((b) => b.input));
    if (!results) continue;

    results.forEach((result, i) => {
      if (!result) return;
      const { item } = batch[i];
      item.resumenVersion = SUMMARY_VERSION;
      if (!result.resumen) {
        item.intentos = (item.intentos ?? 0) + 1;
        discarded++;
        return;
      }
      item.resumen = result.resumen;
      item.tags = result.tags;
      ok++;
    });

    console.log(
      `[Summarize] ${next}/${pending.length} revisadas (${ok} resumidas, ${discarded} descartadas, ${noText} sin texto).`,
    );
    // Solo se guarda progreso si ya hay resultados: así un fallo total no pisa el snapshot.
    if (ok > 0) persist(items);
  }

  pool.report();

  if (pending.length > noText && ok === 0) {
    throw new Error("No se generó ningún resumen. Revisa las claves y los modelos.");
  }

  const total = persist(items);
  console.log(
    `[Summarize] Snapshot escrito (${total} items, ${items.filter((i) => i.resumen).length} con resumen).`,
  );
};

run().catch((err) => {
  console.error("[Summarize] Error fatal:", err);
  process.exit(1);
});

// Descarga la nota original y extrae su texto principal. El texto solo se usa para
// resumir: nunca se guarda en el snapshot ni se publica.
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

const TIMEOUT_MS = 10_000;
const MAX_CHARS = 4_000;
const MAX_HTML_CHARS = 3_000_000;
export const MIN_BODY_CHARS = 600;

export const USER_AGENT =
  "Mozilla/5.0 (compatible; IndeXarioBot/1.0; +https://news.braydev.xyz)";

const decodeBody = async (res: Response): Promise<string> => {
  const buffer = await res.arrayBuffer();
  const charset =
    res.headers.get("content-type")?.match(/charset=([\w-]+)/i)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(buffer);
  } catch {
    return new TextDecoder().decode(buffer);
  }
};

export const extractArticle = async (url: string): Promise<string | null> => {
  if (!/^https?:\/\//i.test(url)) return null;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok || !res.headers.get("content-type")?.includes("html")) return null;

    const html = await decodeBody(res);
    if (html.length > MAX_HTML_CHARS) return null;

    const { document } = parseHTML(html);
    const text = new Readability(document as any)
      .parse()
      ?.textContent?.replace(/\s+/g, " ")
      .trim();

    return text && text.length >= MIN_BODY_CHARS ? text.slice(0, MAX_CHARS) : null;
  } catch {
    return null;
  }
};

export type Category =
  | "general"
  | "tecnologia"
  | "deportes"
  | "politica"
  | "finanzas";

export interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
  contentSnippet: string;
  category: Category;
  sourceName: string;
  thumbnail?: string;
  slug: string;
  resumen?: string;
  regional?: boolean;
  tags?: string[];
  resumenVersion?: number;
  intentos?: number;
}

type CategoryInfo = {
  label: string;
  short: string;
  seoTitle: string;
  description: string;
  intro: string;
  color: string;
};

// Única fuente de los nombres de categoría. El orden es el de los menús.
export const CATEGORIES: Record<Category, CategoryInfo> = {
  general: {
    label: "General",
    short: "General",
    seoTitle: "Noticias de Colombia y el mundo hoy",
    description: "La actualidad de Colombia y el mundo.",
    intro:
      "Recopilamos historias de medios reconocidos y te ofrecemos un resumen claro de cada una, con enlace a la fuente original.",
    color: "text-slate-600 dark:text-slate-400",
  },
  politica: {
    label: "Política",
    short: "Política",
    seoTitle: "Noticias de política en Colombia",
    description: "El panorama político nacional y regional.",
    intro:
      "Decisiones del Gobierno, el Congreso y los temas que marcan la agenda, con enlace a cada fuente.",
    color: "text-red-700 dark:text-red-400",
  },
  finanzas: {
    label: "Economía",
    short: "Economía",
    seoTitle: "Noticias de economía y finanzas en Colombia",
    description: "Economía, mercados y negocios.",
    intro:
      "El dólar, la inflación, las tasas de interés y los negocios que mueven la economía colombiana.",
    color: "text-amber-700 dark:text-amber-400",
  },
  deportes: {
    label: "Deportes",
    short: "Deportes",
    seoTitle: "Noticias de deportes en Colombia y el mundo",
    description: "El deporte colombiano y mundial.",
    intro:
      "Resultados, fichajes e historias del deporte nacional e internacional en resúmenes breves.",
    color: "text-orange-700 dark:text-orange-400",
  },
  tecnologia: {
    label: "Tecnología",
    short: "Tecnología",
    seoTitle: "Noticias de tecnología e inteligencia artificial",
    description: "Inteligencia artificial, dispositivos y cultura digital.",
    intro:
      "Lanzamientos, software y las tendencias que están cambiando cómo vivimos y trabajamos.",
    color: "text-blue-700 dark:text-blue-400",
  },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

// "General" no tiene página propia: su contenido es la portada (/).
export const CATEGORY_PAGES = CATEGORY_KEYS.filter((key) => key !== "general");

// Identificación que usa el sitio al pedir feeds y notas.
export const USER_AGENT =
  "Mozilla/5.0 (compatible; IndeXarioBot/1.0; +https://news.braydev.xyz)";

interface Source {
  name: string;
  url: string;
  // Medios de Montería y Córdoba: se muestran según la cercanía del lector.
  regional?: boolean;
}

export const SOURCES: Record<Category, Source[]> = {
  general: [
    { name: "Chicanoticias", url: "https://www.chicanoticias.com/feed/", regional: true },
    { name: "GS Noticias", url: "https://gsnoticias.com/feed/", regional: true },
    { name: "Montería Radio 38", url: "https://www.monteriaradio.com/feed/", regional: true },
    { name: "Zenu Radio", url: "https://zenuradio.com/feed/", regional: true },
    {
      name: "El Espectador",
      url: "https://www.elespectador.com/arc/outboundfeeds/discover/?outputType=xml",
    },
    { name: "El Tiempo", url: "https://www.eltiempo.com/rss/colombia.xml" },
    { name: "BBC Mundo", url: "https://feeds.bbci.co.uk/mundo/rss.xml" },
    {
      name: "El País (América)",
      url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/america/portada",
    },
    { name: "DW Actualidad", url: "https://rss.dw.com/rdf/rss-sp-all" },
    { name: "France 24", url: "https://www.france24.com/es/rss" },
    { name: "La Republica", url: "https://www.larepublica.co/rss" },
    {
      name: "portafolio",
      url: "https://www.portafolio.co/rss/internacional.xml",
    },
  ],
  tecnologia: [
    { name: "Xataka", url: "https://www.xataka.com/feedburner.xml" },
    { name: "Applesfera", url: "https://www.applesfera.com/index.xml" },
    { name: "Genbeta", url: "https://www.genbeta.com/index.xml" },
    {
      name: "Wired Tech",
      url: "https://www.wired.com/feed/category/gear/latest/rss",
    },
    { name: "The Verge", url: "https://www.theverge.com/rss/index.xml" },
    { name: "Hipertextual", url: "https://hipertextual.com/feed" },
  ],
  deportes: [
    { name: "Marca", url: "https://e00-marca.uecdn.es/rss/portada.xml" },
    { name: "ESPN", url: "https://www.espn.com.co/espn/rss/news" },
    {
      name: "El Tiempo Deportes",
      url: "https://www.eltiempo.com/rss/deportes.xml",
    },
  ],
  politica: [
    {
      name: "El Espectador Política",
      url: "https://www.elespectador.com/arc/outboundfeeds/discover/category/politica/?outputType=xml",
    },
    { name: "La Silla Vacía", url: "https://www.lasillavacia.com/feed/" },
  ],
  finanzas: [
    { name: "Portafolio", url: "https://www.portafolio.co/rss/economia.xml" },
    {
      name: "Portafolio",
      url: "https://www.portafolio.co/rss/economia/finanzas.xml",
    },
    {
      name: "Portafolio",
      url: "https://www.portafolio.co/rss/negocios.xml",
    },
    { name: "La República", url: "https://www.larepublica.co/rss" },
    {
      name: "Semana Economía",
      url: "https://www.semana.com/arc/outboundfeeds/rss/category/economia/?outputType=xml",
    },
  ],
};

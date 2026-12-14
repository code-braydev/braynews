import type { APIRoute } from "astro";

export const prerender = false;

const MONTERIA = { lat: 8.7479, lon: -75.8814 };
// Distancia máxima (km) de cada nivel de cercanía.
const TIERS = [
  { tier: 3, km: 60 },
  { tier: 2, km: 250 },
  { tier: 1, km: 600 },
];

const distanceKm = (lat: number, lon: number) => {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const a =
    Math.sin(rad(lat - MONTERIA.lat) / 2) ** 2 +
    Math.cos(rad(MONTERIA.lat)) * Math.cos(rad(lat)) * Math.sin(rad(lon - MONTERIA.lon) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
};

// Devuelve solo un nivel de cercanía. Ni la IP ni las coordenadas salen de aquí.
export const GET: APIRoute = ({ request }) => {
  const h = request.headers;
  // Detrás del proxy de Cloudflare, los encabezados de Vercel describen a Cloudflare, no al lector.
  const behindCloudflare = h.has("cf-ray");
  const lat = Number(h.get("cf-iplatitude") ?? (behindCloudflare ? "" : h.get("x-vercel-ip-latitude")) ?? "");
  const lon = Number(h.get("cf-iplongitude") ?? (behindCloudflare ? "" : h.get("x-vercel-ip-longitude")) ?? "");

  const known = Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0);
  const km = known ? distanceKm(lat, lon) : Infinity;
  const tier = TIERS.find((t) => km <= t.km)?.tier ?? 0;

  return new Response(JSON.stringify({ tier }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
  });
};

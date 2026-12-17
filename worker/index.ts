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

// Worker: atiende /api/geo; lo demás son los archivos estáticos de dist/.
type Env = { ASSETS: { fetch: (request: Request) => Promise<Response> } };
type GeoRequest = Request & { cf?: { latitude?: string; longitude?: string } };

// Devuelve solo un nivel de cercanía. Ni la IP ni las coordenadas salen de aquí.
const geo = (request: GeoRequest) => {
  const h = request.headers;
  const lat = Number(request.cf?.latitude ?? h.get("cf-iplatitude") ?? "");
  const lon = Number(request.cf?.longitude ?? h.get("cf-iplongitude") ?? "");
  const known = Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0);
  const km = known ? distanceKm(lat, lon) : Infinity;
  const tier = TIERS.find((t) => km <= t.km)?.tier ?? 0;

  return new Response(JSON.stringify({ tier }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
  });
};

export default {
  fetch(request: GeoRequest, env: Env) {
    return new URL(request.url).pathname === "/api/geo" ? geo(request) : env.ASSETS.fetch(request);
  },
};

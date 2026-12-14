<div align="center">

<img src="public/logo.svg" alt="Logo de IndeXario" width="96" />

# IndeXario

**Las noticias de Córdoba, Colombia y el mundo, en un solo índice.**

Un portal que reúne medios reconocidos en resúmenes breves:<br />
política, economía, deportes y tecnología.

[**news.braydev.xyz**](https://news.braydev.xyz)

[![Resúmenes](https://github.com/code-braydev/braynews/actions/workflows/summarize.yml/badge.svg)](https://github.com/code-braydev/braynews/actions/workflows/summarize.yml)
![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-2563EB)](LICENSE)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/portada-oscura.png" />
  <img src="docs/portada-clara.png" alt="Portada de IndeXario" width="900" />
</picture>

</div>

## Qué hace

- **Resúmenes propios.** Lee la nota original y redacta un resumen en español, con enlace a la fuente. Solo se publica lo que ya tiene resumen.
- **Intereses.** La portada se reordena según las categorías que cada persona prefiere, sin cuentas ni registro.
- **Un toque local.** A quien lee desde cerca de Montería, la portada le sube algunas noticias de Córdoba.
- **Archivo de 30 días.** Las noticias se organizan en cinco secciones.
- **SEO.** Páginas prerenderizadas, datos estructurados `NewsArticle`, Open Graph y sitemap con fechas.
- **Tema claro y oscuro.**

## Secciones

| Sección | Alcance |
| --- | --- |
| General (portada) | Colombia y el mundo, con noticias de Córdoba |
| Política | Nacional |
| Economía | Nacional |
| Deportes | Colombia y el mundo |
| Tecnología | Global |

## Cómo funciona

```mermaid
flowchart LR
    A[Feeds RSS<br />venus-rss] --> B[Extracción de la nota<br />Readability]
    B --> C[Resumen<br />OpenRouter · Gemini · Groq]
    C --> D[news-snapshot.json]
    D --> E[Sitio estático<br />Astro en Vercel]
    E --> F[Portada personalizada<br />en el navegador]
```

Un flujo de [GitHub Actions](.github/workflows/summarize.yml) se ejecuta cada 6 horas, resume lo nuevo y guarda el resultado en el repositorio.

- **Sin inventar.** Si no se consigue texto suficiente de la nota, no se resume. Los resúmenes no se revisan uno a uno, así que pueden contener errores.
- **Con respaldo.** Si un proveedor agota su cuota o falla, se pasa al siguiente.
- **Retención.** Las noticias publicadas se conservan 30 días.

### Privacidad

Los intereses se guardan en el navegador del lector. Para la cercanía, [`/api/geo`](src/pages/api/geo.ts) responde únicamente un nivel de 0 a 3: ni la IP ni las coordenadas salen del servidor. El sitio usa además Vercel Web Analytics y Google AdSense, descritos en la [política de privacidad](https://news.braydev.xyz/privacidad).

## Empezar

Requiere **Node.js 22.12 o superior**.

```bash
git clone https://github.com/code-braydev/braynews.git
cd braynews
npm install
npm run dev
```

El sitio abre en `http://localhost:4321` con las noticias ya incluidas en el repositorio. No hacen falta claves para verlo.

### Generar resúmenes

```bash
cp .env.example .env   # pega al menos una clave
npm run summarize
```

| Variable | Uso |
| --- | --- |
| `OPENROUTER_API_KEY` | Proveedor principal |
| `GEMINI_API_KEY` | Respaldo |
| `GROQ_API_KEY` | Opcional |
| `PUBLIC_ADSENSE_CLIENT` | Opcional, ID de AdSense |

Para automatizarlo en un fork, agrega las claves en **Settings → Secrets and variables → Actions**.

### Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila para producción |
| `npm run summarize` | Recoge y resume noticias |
| `npm run clean` | Borra la caché y reinstala dependencias |

## Estructura

```text
├── scripts/          Recolección y resumen de noticias
├── src/
│   ├── components/   Tarjetas, cabecera, pie y UI
│   ├── config/       Categorías y fuentes RSS
│   ├── data/         Snapshot con los resúmenes
│   ├── layouts/      Plantilla y metadatos SEO
│   ├── lib/          Lectura de feeds y consultas
│   └── pages/        Rutas del sitio y /api/geo
└── public/           Logo e imágenes
```

Para añadir o quitar un medio, edita `SOURCES` en [`src/config/newsConfig.ts`](src/config/newsConfig.ts).

## Autor

Hecho en Montería por **[BrayDev](https://braydev.xyz)**, estudiante de Licenciatura en Informática y Medios Audiovisuales de la Universidad de Córdoba.

## Licencia

El código se distribuye bajo la [licencia MIT](LICENSE). Las noticias, imágenes y marcas de terceros pertenecen a sus respectivos medios y no están cubiertas por esta licencia.

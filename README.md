<div align="center">

<img src="public/logo.svg" alt="Logo de IndeXario" width="96" />

# IndeXario

**Las noticias de Córdoba, Colombia y el mundo, en un solo índice.**

Un portal que reúne medios reconocidos en resúmenes breves:<br />
política, economía, deportes y tecnología.

[**news.braydev.xyz**](https://news.braydev.xyz)

[![CI](https://github.com/code-braydev/Indexario/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/code-braydev/Indexario/actions/workflows/ci.yml)
[![Resúmenes](https://github.com/code-braydev/Indexario/actions/workflows/summarize.yml/badge.svg)](https://github.com/code-braydev/Indexario/actions/workflows/summarize.yml)
![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?logo=cloudflareworkers&logoColor=white)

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
    A[Feeds RSS] --> B[Resumen] --> C[Sitio en Astro] --> D[Tu portada]
```

Las notas se leen con [venus-rss](https://www.npmjs.com/package/@braydev/venus-rss) y Readability, y se resumen con OpenRouter, Gemini o Groq. Un flujo de [GitHub Actions](.github/workflows/summarize.yml) se ejecuta cada 6 horas, resume lo nuevo y guarda el resultado en el repositorio.

- **Sin inventar.** Si no se consigue texto suficiente de la nota, no se resume. Los resúmenes no se revisan uno a uno, así que pueden contener errores.
- **Con respaldo.** Si un proveedor agota su cuota o falla, se pasa al siguiente.
- **Retención.** Las noticias publicadas se conservan 30 días.

### Privacidad

Los intereses se guardan en el navegador del lector. Para la cercanía, [`/api/geo`](worker/index.ts) responde únicamente un nivel de 0 a 3: ni la IP ni las coordenadas salen del servidor. El sitio usa además Cloudflare Web Analytics y Google AdSense, descritos en la [política de privacidad](https://news.braydev.xyz/privacidad).

## Estructura

```text
├── worker/           Worker de Cloudflare para /api/geo
├── scripts/          Recolección y resumen de noticias
├── src/
│   ├── components/   Tarjetas, cabecera, pie y UI
│   ├── config/       Categorías y fuentes RSS
│   ├── data/         Snapshot con los resúmenes
│   ├── layouts/      Plantilla y metadatos SEO
│   ├── lib/          Lectura de feeds y consultas
│   └── pages/        Rutas del sitio
└── public/           Logo e imágenes
```

Para añadir o quitar un medio, edita `SOURCES` en [`src/config/newsConfig.ts`](src/config/newsConfig.ts).

## Flujo de trabajo

- Los cambios se hacen en `dev` y llegan a `main` con un pull request.
- Cloudflare Workers publica el sitio con cada cambio en `main`.
- El bot de resúmenes escribe directo en `main`.

## Autor

Hecho en Montería por **[BrayDev](https://braydev.xyz)**, estudiante de Licenciatura en Informática y Medios Audiovisuales de la Universidad de Córdoba.

© 2026 BrayDev. Todos los derechos reservados. Las noticias, imágenes y marcas de terceros pertenecen a sus respectivos medios.

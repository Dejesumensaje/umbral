# ADR-003 — Herramientas de desarrollo (assets y capturas)

> **Nota (2026-12-06, rebase del render sobre `main`).** Este ADR nació en la rama del render como «ADR-002» y se renumera para no chocar con el [ADR-002 de `main`](ADR-002-herramientas-y-generacion.md), que ya admite `sharp`, `playwright` y `@types/node` como dependencias de desarrollo. Los dos se solapan: queda para que William revise si este texto se absorbe en ADR-002 o se mantiene como ADR-003.

**Estado:** Propuesto
**Fecha:** 2026-12-05
**Decisores:** Mario (Desarrollo)

## Contexto

R-03 necesita un pipeline de assets (recorte, reducción a píxel, cuantización a paleta, empaquetado de atlas) y capturas de evidencia reproducibles del render. ADR-001 prohíbe dependencias de runtime nuevas; las de desarrollo se listan al fijarse.

## Decisión

Se añaden **sólo como `devDependencies`**; no entran en el bundle:

| Paquete | Uso |
|---|---|
| `sharp` | Códec y E/S de imagen (lee WebP/JPEG/PNG, da RGBA crudo, escribe PNG). Cada decisión de píxel se toma en TypeScript propio. |
| `playwright` | Como librería (no como runner): capturas, hojas de contacto, medición de rendimiento y parpadeo. |
| `@types/node` | Tipos para `scripts/` y `vite.config.ts`. Major alineada con Node de `.nvmrc`. |

Los scripts de `scripts/` se ejecutan con Node 24 (tipos borrables nativos), sin `tsx` ni `ts-node`.

## Alternativas descartadas

- `pngjs`: sin publicaciones desde 2023 y sólo lee PNG.
- `jimp`: más lento, formatos limitados.
- Puppeteer: sin las herramientas de captura multi-perfil de Playwright.
- `tsx` / `ts-node`: innecesarios con Node 24 y dependen de la API de TypeScript, ausente en TS 7.

## Consecuencias

- `sharp` trae binarios nativos: el lockfile debe cubrir darwin-arm64 y linux-x64.
- Playwright necesita descargar navegadores (`npx playwright install chromium`); no forma parte de `build` ni de `test`.
- Si se rechaza, el pipeline de assets y las capturas quedan como herramientas locales fuera del repo.

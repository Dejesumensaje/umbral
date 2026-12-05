# ADR-001 — Stack de lenguaje y renderer

**Estado:** aceptada (las versiones exactas se fijan durante R-01)
**Fecha:** 2026-12-05
**Decisores:** responsable del proyecto (harness v0.3)

## Contexto

El GDD y el harness v0.2 mencionaban «Fable 5.2» como tecnología. El harness v0.3 aclara que **Claude Fable 5.2 es el agente de IA que escribe el código**, no el lenguaje ni el compilador (no se usa F#/Fable ni .NET).

Necesidades: juego 2D de píxel en navegador, móvil horizontal primero, capa de luz (máscara/gradiente o filtro), núcleo de reglas testeable sin DOM, publicación en Netlify con previews por PR.

## Decisión

| Pieza | Elección |
|---|---|
| Lenguaje | TypeScript en modo `strict` |
| Build/dev server | Vite |
| Renderer 2D | PixiJS (WebGL, con fallback que PixiJS ofrezca) |
| Pruebas | Vitest |
| Node | versión LTS fijada en `.nvmrc` y `engines` |
| Gestor de paquetes | se fija en R-01 con lockfile versionado |
| CI | GitHub Actions: `typecheck`, `test`, `build` |
| Publicación | Netlify, deploy previews por PR |

Reglas:
- El núcleo `src/Game/` no importa PixiJS ni APIs del DOM. Se verifica con una regla de lint o un test de importaciones.
- PixiJS sólo dibuja el modelo de presentación. Si el spike de R-01/R-03 muestra problemas de rendimiento en el móvil objetivo, se cambia el renderer con un ADR nuevo sin tocar el núcleo.
- **No se añaden dependencias de runtime fuera de esta lista sin un ADR nuevo.** Dependencias de desarrollo (lint, formato) se listan aquí al fijarse en R-01.

## Versiones fijadas

_Se completan en R-01:_

| Paquete | Versión |
|---|---|
| node | |
| typescript | |
| vite | |
| pixi.js | |
| vitest | |

## Consecuencias

- Sin .NET en máquinas ni CI; Netlify compila con Node directamente.
- Los tests de reglas corren en Node con Vitest, rápidos y sin navegador.
- El bundle incluye PixiJS; QA vigila tiempo de carga inicial (GDD §9: < 2 s hasta el primer movimiento tras pulsar `Jugar`).

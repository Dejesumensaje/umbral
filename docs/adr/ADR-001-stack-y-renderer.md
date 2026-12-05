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
| Renderer 2D | PixiJS, **sólo WebGL** (enmienda del 2026-12-05, abajo) |
| Pruebas | Vitest |
| Node | versión LTS fijada en `.nvmrc` y `engines` |
| Gestor de paquetes | se fija en R-01 con lockfile versionado |
| CI | GitHub Actions: `typecheck`, `test`, `build` |
| Publicación | Netlify, deploy previews por PR |

Reglas:
- El núcleo `src/Game/` no importa PixiJS ni APIs del DOM. Se verifica con una regla de lint o un test de importaciones.
- PixiJS sólo dibuja el modelo de presentación. Si el spike de R-01/R-03 muestra problemas de rendimiento en el móvil objetivo, se cambia el renderer con un ADR nuevo sin tocar el núcleo.
- **No se añaden dependencias de runtime fuera de esta lista sin un ADR nuevo.** Dependencias de desarrollo (lint, formato) se listan aquí al fijarse en R-01.

## Enmienda 2026-12-05 — sólo WebGL

**Estado:** propuesta (Mario); se acepta al aprobarse esta PR.

- **Antes:** «PixiJS (WebGL, con fallback que PixiJS ofrezca)».
- **Ahora:** el juego se renderiza sólo con WebGL. No se usan los renderers de WebGPU ni de Canvas de PixiJS.
- **Por qué:** la luz de R-03 se escribe en GLSL (mapa de luz con oclusión, escalado *sharp-bilinear*). Mantener un segundo camino de render duplicaría los shaders y las pruebas, y el de Canvas no puede ejecutarlos.
- **Cómo se fuerza:** según las [notas de render](../design/research/render-notas-tecnicas.md) (hallazgo 2), en `pixi.js` 8.23 la opción `preference: 'webgl'` sólo reordena; excluir los otros renderers exige la forma de lista, que lanza un error si no hay WebGL. Esto está leído en los tipos, no ejecutado: se confirma al implementarlo en R-03.
- **Si no hay WebGL:** se muestra un aviso legible en lugar de un canvas vacío (R-03 AC-11). El texto va en `content/text/`.
- **Sin decidir:** si se exige WebGL 2. Las notas de render proponen WebGL 2 con GLSL ES 3.00. Se decide con el primer render en el dispositivo Primario; hasta entonces R-03 no debe depender de algo que sólo exista en WebGL 2 sin anotarlo.
- **R-01 no cambia de alcance:** su canvas ya usa WebGL. La exclusión explícita de los otros renderers y el aviso entran con R-03.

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

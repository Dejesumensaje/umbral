# R-01 — Base publicable

**Estado:** propuesta
**Responsable:** Desarrollo (agente Fable)   **Revisor:** QA (persona u otra sesión)
**Casos de uso GDD:** — (habilita CU-01)

**Objetivo:** cualquier commit en una PR produce un build reproducible y una preview de Netlify que muestra un canvas PixiJS de diseño 1280×720 adaptado al viewport horizontal.

**Historia:** Como equipo, queremos un build y una preview automáticos para que cada receipt posterior se pueda verificar en un enlace, sin máquinas especiales.

## Alcance
- Scaffold Vite + TypeScript (`strict: true`) + PixiJS + Vitest, según [ADR-001](../adr/ADR-001-stack-y-renderer.md).
- Completar la tabla «Versiones fijadas» de ADR-001; `.nvmrc`, `engines` y lockfile versionados.
- Carpetas de `src/` y `content/` del harness §8 (con `content/balance/` aunque esté casi vacío).
- Scripts npm: `dev`, `build`, `preview`, `test`, `typecheck`. Documentados en `README.md` y `AGENTS.md`.
- Comprobación de que `src/Game/` no importa `pixi.js` ni usa APIs del DOM (regla de lint o test).
- CI en GitHub Actions (`.github/workflows/ci.yml`): instalar, `typecheck`, `test`, `build` en cada PR y en `main`.
- `netlify.toml`: comando de build, directorio `dist`, versión de Node y deploy previews por PR.
- Aplicación PixiJS con canvas lógico 1280×720 escalado por letterbox al viewport; fondo oscuro y el texto «Umbral» como marcador.
- En vertical, aviso para girar el dispositivo (sin afectar a escritorio).
- Versión visible (sha corto inyectado en build) en una esquina en modo debug y en consola.
- Un test unitario trivial del núcleo puro.

## Fuera de alcance
- Movimiento, entrada, sprites, audio, luz (R-02/R-03).
- Dominio propio, analítica, PWA, service worker.

## Contrato de datos/API
- Scripts npm: `dev`, `build`, `preview`, `test`, `typecheck`.
- `content/balance/display.json`: `designWidth: 1280`, `designHeight: 720`.

## Criterios de aceptación
1. **AC-01** — Given un clon limpio y la versión de Node de `.nvmrc`, When se ejecuta la instalación con lockfile y `npm run build`, Then termina sin errores y produce `dist/`.
2. **AC-02** — Given una PR abierta, When termina CI, Then `typecheck`, `test` y `build` pasan y Netlify publica una deploy preview enlazada en la PR.
3. **AC-03** — Given la preview en un móvil horizontal (dispositivo definido por QA), When carga, Then el canvas 16:9 ocupa el máximo posible sin deformarse ni provocar scroll.
4. **AC-04** — Given la preview en escritorio, When se redimensiona la ventana, Then el canvas se reajusta manteniendo 16:9 sin desbordar.
5. **AC-05** — Given un móvil en vertical, When carga, Then aparece el aviso de girar; al girar, desaparece y se ve el canvas.
6. **AC-06** — Given la preview, When se inspecciona la consola, Then aparece el sha corto del build.
7. **AC-07** — Given un archivo en `src/Game/` que importe `pixi.js`, When corre CI, Then falla.

## Casos límite
- Barra de direcciones del móvil que aparece/desaparece (`dvh`/`visualViewport`).
- Notch y áreas seguras (`env(safe-area-inset-*)`).
- DPR alto: resolución del renderer limitada para no degradar rendimiento.
- Refresh directo en la URL de preview.

## Evidencia esperada
- Salida de CI enlazada; URL de preview; capturas en móvil horizontal, vertical y escritorio; ADR-001 con versiones completas.

## Dependencias y riesgos
- ADR-001 aceptada.
- Conectar el repo a Netlify requiere acceso de un humano a la cuenta; el agente prepara `netlify.toml` y documenta el paso.

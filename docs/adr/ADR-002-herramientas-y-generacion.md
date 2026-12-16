# ADR-002 — Herramientas de desarrollo y servicio de generación para el lenguaje visual

**Estado:** aceptada ([PR #8](https://github.com/Dejesumensaje/umbral/pull/8), 2026-12-05). Enmienda del 2026-12-15 propuesta (al final)
**Fecha:** 2026-12-05
**Decisores:** Mario (Desarrollo); revisa William (Visual)
**Origen:** [G0 de la enmienda de R-03](../qa/g0-R-03-enmienda.md), hallazgo B-3

## Contexto

La enmienda de R-03 necesita tres cosas que [ADR-001](ADR-001-stack-y-renderer.md) no cubre:

1. Procesar las imágenes del kit: ajustarlas a la rejilla y a la paleta fijada, y verificar que cada asset las cumple.
2. Capturar evidencia del render (capturas reproducibles para los críticos y para los receipts).
3. Generar imágenes de referencia con un servicio externo de pago, que William ya usa y registra en [rondas/FAL.md](../qa/rondas/FAL.md).

ADR-001 prohíbe añadir dependencias sin un ADR. Las tres son de desarrollo: ninguna llega al navegador del jugador.

## Decisión

### Dependencias de desarrollo admitidas

| Paquete | Para qué | Condición |
|---|---|---|
| `sharp` | Leer y escribir imágenes (códec y E/S). Las decisiones de píxel se toman en TypeScript propio sobre búferes crudos, para que el resultado sea determinista | Sólo en `scripts/assets/`. Ampliado por la enmienda del 2026-12-15 |
| `playwright` | Captura de evidencia del render, usado como librería | Sólo en `scripts/capture/`. La captura registra la cadena del renderer y aborta si es por software |
| `@types/node` | Tipos de Node para scripts, tests y configuración | Ya fijada en R-01 (ADR-001, «Versiones fijadas») |

Reglas:

- Van en `devDependencies`, con versión exacta. La versión se fija al instalarlas y se anota en la tabla de ADR-001; este ADR no fija números.
- **Los cambios de `package.json` y del lockfile los hace Mario.** William los pide en su PR en borrador.
- Nada de `src/` las importa. El build de producción no las necesita. (`npm test` sí necesita `sharp` desde la enmienda del 2026-12-15.)
- CI no descarga navegadores de Playwright para `typecheck`, `test` y `build`. Si la captura entra en CI, es un trabajo aparte y se decide entonces.
- Riesgo conocido: `sharp` trae un binario nativo por plataforma. Si falla en CI o en Netlify, se mueve a `optionalDependencies` o se saca del lockfile de producción; se anota aquí.

### Servicio externo de generación

- Se admite el uso del servicio registrado en [rondas/FAL.md](../qa/rondas/FAL.md) para generar **imágenes de referencia y assets del kit**.
- **Tope de gasto: 75 USD**, el ya acordado. Cada tanda se anota en `FAL.md` con modelo, coste y resultado.
- **No entra ningún SDK del servicio en `package.json`.** Las llamadas se hacen fuera del repo.
- **Las claves no se guardan en el repo**, ni en `.env` versionado, ni en CI, ni en Netlify.
- Lo generado que entre en `assets/` lleva en `assets/manifest.json` autor, fuente (modelo y tanda) y `placeholder: true` hasta que se decidan las licencias (AGENTS.md).

### Fuera de este ADR

- **Vídeo.** La referencia de movimiento en vídeo y la animación procedural salen de R-03 y van como spike después del vertical slice (resolución del G0). Ese spike necesitará su propio ADR para el descodificador de vídeo. Hasta entonces no entra ninguna herramienta de vídeo ni se generan más clips; los cuatro de la tanda V1 se conservan como referencia.
- **Lint y formato.** No se añaden aquí. Las notas de render avisan de que TypeScript 7 no trae API programática y las herramientas que dependen de ella no funcionan.

## Consecuencias

- William puede construir las herramientas de assets y captura en borrador en cuanto este ADR esté aceptado y Mario haya instalado las dos dependencias.
- El repo sigue con una sola dependencia de runtime, `pixi.js`.
- Queda una decisión pendiente para más adelante: las licencias de los assets generados, antes de R-09 (nada con `placeholder: true` en producción).

## Enmienda 2026-12-15 — herramientas del render (absorbe ADR-003)

**Estado:** propuesta (Mario). Se acepta al aprobarla William en su PR.
**Origen:** revisión de Mario para adoptar la [PR #9](https://github.com/Dejesumensaje/umbral/pull/9) ([comentario](https://github.com/Dejesumensaje/umbral/pull/9#issuecomment-7747202368)).

### Contexto

La rama del render (#9) trae un ADR-003 en estado «Propuesto» con las mismas tres dependencias que este ADR: `sharp`, `playwright` y `@types/node`. Además, su código usa `sharp` fuera de las condiciones de arriba y trae herramientas de vídeo que este ADR deja fuera.

### Decisión

1. **ADR-003 se retira y no entra en `main`.** Lo único que añadía se incorpora aquí: los scripts de `scripts/` se ejecutan con Node 24 y sus tipos borrables nativos, sin `tsx` ni `ts-node`.
2. **`sharp` amplía sus condiciones.** Se puede usar en:
   - `scripts/assets/` (como antes);
   - `assets/source/tools/`, los scripts de generación del kit (rol Visual);
   - los tests de `tests/` que leen PNG del repo. Hoy son dos: `tests/unit/render/lampLens.test.ts` y `tests/unit/tools/assets-manifest.test.ts` (a través de `scripts/assets/lib/verify.ts`).

   Por eso `npm test` necesita `sharp`. `npm ci` instala en CI el binario de linux-x64, y CI pasa en verde en #9. `src/` sigue sin importarla y el build de producción no la necesita. Si el binario falla en CI o en Netlify, los tests que la usan salen de `npm test`; la dependencia no pasa a runtime.
3. **`playwright` no cambia:** sólo en `scripts/capture/`. Usa el Chromium de Playwright. Si falta, prueba otros navegadores instalados y, como último recurso, el canal `msedge` (Edge del sistema). CI no descarga navegadores.
4. **El vídeo sigue fuera** (§ «Fuera de este ADR» y regla B-1 del harness §10). `scripts/video/` y los scripts `video:frames` y `video:medir` de #9 no entran en `main`; quedan como herramienta local. `ffmpeg` no es dependencia del repo.
5. **Versiones:** `sharp` 0.35.6 y `playwright` 1.65.2 se anotan en la tabla de [ADR-001](ADR-001-stack-y-renderer.md) en la misma PR en que entran en `package.json` (#9), como pide la regla de arriba.

### Consecuencias

- #9 puede entrar en `main` sin un ADR propio en cuanto esta enmienda esté aceptada y se cumplan los puntos 1, 4 y 5 en su rama.
- Quien clone el repo necesita una plataforma con binario de `sharp` para pasar `npm test`. El lockfile de #9 trae los de macOS, Linux (glibc y musl) y Windows, además de wasm32.

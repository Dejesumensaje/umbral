# ADR-002 — Herramientas de desarrollo y servicio de generación para el lenguaje visual

**Estado:** propuesta (se acepta al aprobarse esta PR)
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
| `sharp` | Leer y escribir imágenes (códec y E/S). Las decisiones de píxel se toman en TypeScript propio sobre búferes crudos, para que el resultado sea determinista | Sólo en `scripts/assets/` |
| `playwright` | Captura de evidencia del render, usado como librería | Sólo en `scripts/capture/`. La captura registra la cadena del renderer y aborta si es por software |
| `@types/node` | Tipos de Node para scripts, tests y configuración | Ya fijada en R-01 (ADR-001, «Versiones fijadas») |

Reglas:

- Van en `devDependencies`, con versión exacta. La versión se fija al instalarlas y se anota en la tabla de ADR-001; este ADR no fija números.
- **Los cambios de `package.json` y del lockfile los hace Mario.** William los pide en su PR en borrador.
- Nada de `src/` las importa. El build de producción y `npm test` no las necesitan.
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

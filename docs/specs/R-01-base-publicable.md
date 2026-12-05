# R-01 — Base publicable

**Estado:** propuesta
**Responsable:** Desarrollo   **Revisor:** QA
**Casos de uso GDD:** — (habilita CU-01)

**Objetivo:** cualquier commit en una PR produce un build reproducible y una preview de Netlify que muestra un canvas de diseño 1280×720 adaptado al viewport horizontal.

**Historia:** Como equipo, queremos un build y una preview automáticos para que cada receipt posterior se pueda verificar en un enlace, sin máquinas especiales.

## Alcance
- ADR-001 aceptado (stack y renderer).
- Scaffold del proyecto según ADR-001, con las carpetas de `src/` del harness §8.
- Un comando de instalación, uno de desarrollo, uno de build y uno de test documentados en `README.md`.
- Versiones de toolchain fijadas (lockfile, `global.json`/`.nvmrc` o equivalente).
- CI en GitHub Actions: instalar, build y test en cada PR.
- `netlify.toml`: build, directorio publicado, deploy previews por PR.
- Pantalla con canvas lógico 1280×720 escalado por letterbox al viewport; color de fondo y el texto «Umbral» como marcador.
- En vertical, un aviso pide girar el dispositivo (sin bloquear escritorio).
- Versión visible (sha corto) en una esquina o en la consola.
- Un test unitario trivial del núcleo puro que corre en CI.

## Fuera de alcance
- Movimiento, entrada, sprites, audio, luz (R-02/R-03).
- Dominio propio, analítica, PWA.

## Contrato de datos/API
- Scripts: `install`, `dev`, `build`, `test` (nombres exactos según ADR-001, documentados en README).
- Constantes de diseño: `DESIGN_WIDTH = 1280`, `DESIGN_HEIGHT = 720`.

## Criterios de aceptación
1. **AC-01** — Given un clon limpio y la toolchain documentada, When se ejecutan install y build, Then el build termina sin errores y produce el directorio publicable.
2. **AC-02** — Given una PR abierta, When termina CI, Then build y test pasan y Netlify publica una deploy preview enlazada en la PR.
3. **AC-03** — Given la preview en un móvil horizontal (QA define dispositivo), When carga, Then el canvas 16:9 ocupa el máximo posible sin deformarse ni provocar scroll.
4. **AC-04** — Given la preview en escritorio, When se redimensiona la ventana, Then el canvas se reajusta manteniendo 16:9 sin desbordar.
5. **AC-05** — Given un móvil en vertical, When carga, Then aparece el aviso de girar; al girar, desaparece y se ve el canvas.
6. **AC-06** — Given la preview, When se inspecciona, Then el sha corto del build es visible.

## Casos límite
- Barra de direcciones del móvil que aparece/desaparece (usar `dvh`/`visualViewport`).
- Notch y áreas seguras (`env(safe-area-inset-*)`).
- Refresh directo en la URL de preview.

## Evidencia esperada
- Salida de CI enlazada; URL de preview; capturas en móvil horizontal, vertical y escritorio.

## Dependencias y riesgos
- **Bloqueante:** ADR-001. Si el stack es Fable (F#), CI y Netlify necesitan .NET SDK; verificar que el build de Netlify lo soporta o compilar en GitHub Actions y publicar el artefacto.

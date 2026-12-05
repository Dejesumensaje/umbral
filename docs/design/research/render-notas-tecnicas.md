# Notas técnicas de render — propuesta para R-03

> Informe de un agente de planificación (2026-12-05), sólo lectura. «Verificado» significa leído en los tipos y el código publicados de `pixi.js@8.23.0`, en el registro de npm, en el código de Playwright 1.65.2 o en documentación oficial. **No se instaló ni se ejecutó nada**; la lista de lo no verificado está al final.
> Es una propuesta de Visual para el render en borrador (`feat/R-03-camara-luz`). Las decisiones técnicas son de Mario y se fijan por ADR.

## Cuatro hallazgos que cambian decisiones

1. **ADR-001 contradice «sólo WebGL».** Dice «PixiJS (WebGL, con fallback que PixiJS ofrezca)». Si el equipo quiere sólo WebGL, hay que enmendar el ADR.
2. **`preference: 'webgl'` no fuerza WebGL.** En 8.23 la cadena sólo reordena; WebGPU y Canvas siguen como alternativa. Sólo la forma de array `preference: ['webgl']` los excluye, y lanza un error si no hay WebGL.
3. **La escala fraccionaria es el caso normal en móvil.** Un teléfono de 2400×1080 con la barra del navegador deja unos 934 px físicos de alto: K ≈ 2,59. Escalar sólo a enteros desperdiciaría un 23 % del alto.
4. **TypeScript 7.0 no trae API programática** y cambia valores por defecto (`types: []`, `rootDir: ./`). Las herramientas que dependen de la API (typescript-eslint y similares) no funcionan.

## 1. Pipeline (PixiJS 8.23, WebGL2, GLSL ES 3.00)

**Arranque** (nombres de opción verificados):

- `TextureSource.defaultOptions.scaleMode = 'nearest'` antes de crear cualquier textura (el valor por defecto es `'linear'`).
- `app.init({ canvas, preference: ['webgl'], preferWebGLVersion: 2, resolution: 1, autoDensity: false, antialias: false, roundPixels: true, powerPreference: 'high-performance', backgroundColor, autoStart: false, sharedTicker: false })`, sin `resizeTo`.
- Tras el arranque, comprobar `renderer.type === RendererType.WEBGL` y `renderer.context.webGLVersion === 2`; si no, pantalla de «no compatible» (spec R-03, AC-11).
- No pasar `devicePixelRatio` a Pixi: las unidades del renderer son píxeles físicos y se llama a `renderer.resize(devW, devH)` a mano.

**Pasadas.** Cada una tiene su raíz sin padre y una llamada `renderer.render({ container, target, clear, clearColor })`. Los destinos internos son `RenderTexture.create({ width: 642, height: 362, resolution: 1, antialias: false, scaleMode })`; el margen de 1 px sirve a la cámara subpíxel.

| # | Destino | Contenido | Clases |
|---|---|---|---|
| 0 (al cargar sala) | `floorRT`, `wallTopRT`, `staticLightRT` (tamaño de sala) | Tiles horneados; luces estáticas horneadas con sombras | `Sprite` por lotes a `RenderTexture` |
| 1 | `albedoRT` (nearest) | Suelo y caras de muro horneados; entidades y props ordenados en Y (`sortableChildren`, `zIndex = pies`); remates de muro; partículas iluminadas (vapor, niebla, lluvia) | `Sprite`, `Container`, `ParticleContainer` |
| 2 | `lightRT` (642×362; nivel bajo 321×181 lineal) | Limpiar al color ambiente (azul marino); lightmap estático; luces con parpadeo (malla en caché, sólo cambia un uniforme de intensidad); polígono del jugador para halo y cono; `blendMode: 'add'` | `Mesh` + `Geometry` + `Shader` (`GlProgram`) |
| 3 | `sceneRT` (lineal; sólo la muestrea la pasada 5) | Quad de composición; después sprites emisivos, brasas y la capa de legibilidad sin iluminar | `Mesh` con dos texturas, `Sprite`, `ParticleContainer` |
| 4 (si cambia) | `uiRT` 640×360 | HUD, prompts, stick y botones | `BitmapText`, `Sprite` |
| 5 | canvas | Escalado *sharp-bilinear* de `sceneRT` (con la fracción de cámara) y `uiRT` (sin desplazamiento) en un solo shader | `Mesh` |

**Shader de composición (pasada 3), en orden:**

1. Muestrear la luz.
2. Suelo de legibilidad: `L = max(L, uAmbientMin)`, y después `max` contra hasta cuatro balizas `vec4(x, y, radio, luzMínima)` para el jugador, el interactuable seleccionado y las salidas. Las balizas no tienen sombra ni parpadeo por construcción.
3. Cuantizar la luminancia de la luz en N bandas con Bayer 4×4, indexado por `píxelRT + camInt` para que el patrón quede pegado al mundo y no se arrastre.
4. `albedo * luz`.
5. Gradación paramétrica por piso (lift/gain, tinte de sombras y luces, saturación; uniformes).
6. Viñeta con oscurecimiento limitado.
7. Grano; estático o apagado con `Reducir parpadeo`.

Los sprites emisivos y de legibilidad se dibujan después, así que ni la gradación ni la viñeta pueden ocultarlos.

**Parpadeo.** La envolvente es una función pura en `src/Game/Systems/flicker.ts` de (semilla, tiempo de simulación, `reduceFlicker`). Vitest comprueba los límites con tests de propiedades; Render sólo lee `intensity(t)`.

**Suelo de tiles: `RenderTexture` horneadas, no una malla con textura de índices.** Una sala de 30×17 son 960×544 px, unos 2 MB por capa y un quad por frame. Se vuelve a hornear al cambiar una puerta, la tabla o el fuego (unos 500 sprites, menos de 1 ms). Los tiles animados van en una capa de sprites encima. Trocear sólo si una sala supera 2048 px.

**Por qué mallas y no `Filter`.** La composición necesita dos entradas explícitas, y los filtros miden límites y renderizan a texturas de un pool. `Filter` + `GlProgram` sirve para efectos sueltos.

**`RenderLayer` y `ParticleContainer`.** Los dos siguen marcados como experimentales en 8.23. `RenderLayer` no cruza llamadas `render()` separadas: no usarlo. `ParticleContainer` necesita `boundsArea`, una sola fuente de textura, `addParticle` y `update()` tras cambios estáticos. Presupuesto: unas 300 partículas (100 en el nivel bajo); la alternativa son sprites por lotes.

**Trampas de v7 a v8 (verificadas):**

- `render()` muta el objeto de opciones. Pasar un literal nuevo en cada llamada y mover un contenedor «cámara» hijo, no la raíz.
- `GlProgram` usa `mediump` por defecto en el fragmento y sólo trata el shader como ES3 si contiene literalmente `#version 300 es`. Declarar `precision highp float;`.
- Las texturas son recursos, no uniformes: `uTex: texture.source`; el sampler es `texture.source.style`. Los uniformes van tipados: `{ value, type: 'f32' | 'vec2<f32>' | 'mat3x3<f32>' }`.
- Los shaders de `Mesh` reciben `uProjectionMatrix`, `uWorldTransformMatrix`, `uTransformMatrix`, `uColor`, `uRound`, `uResolution`; atributos `aPosition` y `aUV`.
- Sólo `Container` puede tener hijos. `cacheAsTexture` es lineal por defecto. `SCALE_MODES` está obsoleto. `settings.*` ya no existe. `app.view` ahora es `app.canvas`.
- `Text` rasteriza con Canvas2D antes de subir la textura; para quedarse en WebGL, `BitmapText` (la fuente necesita á é í ó ú ñ ü ¿ ¡).
- Con una CSP estricta sin `unsafe-eval` hace falta `import 'pixi.js/unsafe-eval'`.
- Los destinos horneados se pierden si se pierde el contexto WebGL; hornear de nuevo en `webglcontextrestored`.

## 2. Sombras y oclusión

**Por defecto: polígonos de visibilidad en CPU contra segmentos de muro.**

- Segmentos y trazado de rayos en TS puro (`src/Game/Systems/visibility.ts`), para que la línea de visión del Vigía los reutilice.
- Las luces estáticas se hornean una vez por sala. Las que parpadean guardan su polígono y sólo cambian la intensidad.
- Halo y cono comparten origen (el jugador): un polígono por frame.
- Coste estimado, no medido: 20–60 segmentos cercanos, 7.000–22.000 pruebas de rayo, 0,05–0,25 ms en un móvil de gama media si no hay reservas de memoria.
- Los impactos se extienden dentro del muro un valor `wallBleedPx` de `content/balance/light.json`, para que caras y remates reciban luz.

**Nivel barato: sin sombras duras dinámicas.** Halo y cono pasan a ser sprites de gradiente sumados a un `lightRT` a media resolución. El lightmap estático conserva sus sombras. Es también el primer paso correcto para R-03, cuya spec dice «gradiente precalculado primero»: es un subconjunto del pipeline.

**Mapas de sombra 1D: descartados** (dos pasadas extra por luz y una marcha de 64–128 lecturas; caro en GPUs móviles).

**Artefacto conocido.** El lightmap está en el plano del suelo: los sprites altos junto a un muro pueden quedar con la cabeza oscura. Para el MVP bastan el sangrado y el suelo de legibilidad; más adelante, teñir cada entidad con la luz muestreada en sus pies.

## 3. Escalado y cámara

**640×360 con tiles de 32 px: se mantiene.** Es el único tamaño 16:9 que llega a 720p, 1080p, 1440p y 4K a escala entera. Dos ajustes: *sharp-bilinear* es un camino de primera clase, y 1280×720 queda como espacio de maquetación de la interfaz (diseño = 2 × interno).

**Ajuste (función pura en `src/Client/viewport.ts`):**

- Tamaño físico desde `devicePixelContentBoxSize` de `ResizeObserver` cuando exista; si no, `round(css * dpr)` con `visualViewport`.
- `Kmax = min(devW/640, devH/360)`. Usar `floor(Kmax)` si la pérdida lineal es de un 8 % como mucho; si no, `Kmax` fraccionario.
- Limitar el búfer a unos 2,1 MP. Por encima, renderizar a `K/d` con `d` entero y dejar que CSS escale exactamente por `d` con `image-rendering: pixelated`.
- Centrar dentro de las áreas seguras. `100dvh` con `100vh` de respaldo. Escuchar `visualViewport.resize`, `resize`, `orientationchange` y una media query de DPR.

**Cámara:**

- El mundo se renderiza en `camInt = floor(cam + 0.5)`; la fracción `cam - camInt` se aplica sólo en la pasada 5 como desplazamiento de UV dentro del margen de 1 px.
- Las entidades se dibujan en píxeles de mundo redondeados tras interpolar.
- Un seguimiento exponencial deja un retraso no entero que hace temblar a Daniel 1 px. Se evita definiendo `cam = jugador + round(retrasoSuavizado)`, limitado por eje a los bordes de la sala.
- La interfaz se compone sin el desplazamiento.

**Sharp-bilinear** (origen con muestreo lineal, highp):

```glsl
vec2 px = vUV * uViewSize + 1.0 + uFrac;   // espacio de texel, margen de 1 px
vec2 tx = floor(px) + 0.5;
vec2 uv = (tx + clamp((px - tx) * uScale, -0.5, 0.5)) / uSrcSize;
```

Con `uScale` entero equivale exactamente a nearest.

## 4. Captura de evidencia (Playwright como librería)

**Gancho en la app** (`src/Client/debug/captureHook.ts`, sólo con `?debug&capture=1`): detiene el bucle y expone `window.__capture` con `ready`, `info()` (sha, versión de Pixi, cadena del renderer, versión de WebGL, tamaño del búfer), `load(escenario)`, `set(ajustes)`, `input(comandos)`, `step(n)` a dt fijo, `pixels('scene'|'albedo'|'light'|'final')` vía `renderer.extract.pixels`, `luma()`, `describe()` (cámara, rejilla sólida, rectángulos de jugador, interactuable y salida) y `startPerf()`/`stopPerf()`.

Los escenarios son datos: `ambient-only`, `halo`, `lamp-cone-{N,E,S,W}`, `emergency-flicker`, `emergency-flicker-reduced`, `worst-case-dark`, `high-contrast`, y uno por gradación de piso.

**Perfiles de lanzamiento:**

- **GPU (macOS, visual y rendimiento):** primero `headless: false`; alternativa `channel: 'chromium'` con `--use-angle=metal --ignore-gpu-blocklist`.
- **CI (fotos y parpadeo deterministas):** el headless por defecto.
- **Control:** Playwright 1.65.2 pasa `--enable-unsafe-swiftshader`, así que el WebGL por software funciona en silencio. Leer `WEBGL_debug_renderer_info` en cada ejecución, escribirlo en el JSON de evidencia y abortar el perfil GPU si aparece `SwiftShader|llvmpipe|Software`.

**Modos:**

- **Fotos:** cargar, 30 pasos de calentamiento, PNG interno exacto de 640×360 y una vista ×4 nearest, más `page.screenshot` a 844×390@3, 915×412@2,625 y 1280×720@1.
- **Hojas de contacto:** `step(k)` N veces, recorte alrededor del sujeto, rejilla etiquetada con frame y tiempo.
- **Rendimiento:** bucle real, entrada guionizada, 3 s de calentamiento y 20 s medidos. p50/p95/p99, % de frames sobre 20 ms, ms de CPU por pasada, llamadas de dibujo. Repetir con `Emulation.setCPUThrottlingRate` a ×1, ×4 y ×6.
- **Parpadeo:** `step(1)` durante 20 s de simulación, registrando luminancia relativa del cuadro y de bloques de unos 213×160 px. Comprobar ≤ 3 destellos por segundo deslizante, episodios ≤ 2 s y cero destellos con `reduceFlicker`.
- **Legibilidad:** en `worst-case-dark`, usar las máscaras de `describe()` para comprobar el contraste de jugador, muros a 3 tiles, interactuable y salida.

**Lo que no es fiable en escritorio o headless:** FPS con GL por software; tasa de relleno, temperatura y coste de cambios de framebuffer en GPUs móviles (la limitación de CPU sólo frena JavaScript); artefactos de `mediump` (el escritorio lo trata como highp); Safari de iOS, barras reales y notch; brillo del panel (AC-01); pérdida de contexto. **La evidencia de AC-06 tiene que salir del teléfono objetivo.**

## 5. Pipeline de assets

**`sharp`, sólo como códec y E/S.** Está mantenido, trae sus tipos, lee el WebP/JPEG que emiten los generadores y da RGBA crudo. `pngjs` 7.0.0 no se publica desde febrero de 2023 y sólo lee PNG. Cada decisión de píxel se toma en nuestro TypeScript sobre búferes crudos, para que el resultado sea determinista. Pega: binario nativo; el lockfile debe llevar los paquetes de darwin-arm64 y linux-x64.

**Etapas** (`scripts/assets/`, con el borrado de tipos nativo de Node 24):

1. **Recorte** desde un JSON adjunto: rectángulo, celda destino, ancla y paleta.
2. **Estimación de rejilla:** autocorrelación de energía de bordes por eje; con ajuste manual.
3. **Reducción por cuantizar y votar:** mapear el 60 % central de cada celda a la paleta y tomar el color mayoritario. Nunca promediar.
4. **Alfa:** eliminación de fondo por relleno, umbral a 0 o 255 y RGB a cero en los transparentes.
5. **Cuantización** a la paleta fijada por distancia euclídea en OKLab. Sin tramado por defecto; Bayer opcional sólo en superficies grandes; nunca difusión de error.
6. **Limpieza:** quitar píxeles huérfanos e islas mínimas; forzar contorno de 1 px donde se marque.
7. **Empaquetado:** determinista, extrusión de 1 px y 2 px de separación, atlas de 2048 px como máximo. JSON en formato TexturePacker (`frames`, `animations`, `meta`), que coincide con `SpritesheetData` de Pixi.

**Carga:** `new Spritesheet(texture, data)` y `parse()`, con el PNG importado vía `?url` y el JSON como módulo.

**Verificador (`scripts/assets/check.ts`, en CI):** manifiesto y archivos coinciden en ambos sentidos; tamaños de celda; pertenencia a la paleta; alfa en {0, 255}; regla de contorno; aviso de costuras en tiles; frames del atlas dentro de límites y sin solapes; hash de píxeles; nada con `placeholder: true` en producción.

**Condición para dirección de arte:** el albedo se pinta con luz plana, sin brillos ni sombras proyectadas. Las láminas llevan la luz pintada, que se duplicaría con el lightmap. Conviene contar con un repaso manual de casi todo lo generado.

## 6. Toolchain

- Versiones confirmadas en npm: pixi.js 8.23.0, vite 8.4.1, typescript 7.0.2, vitest 5.1.2. Vite 8 pide Node `^20.19 || >=22.12`; Vitest 5 pide `^22.12 || ^24 || >=26`.
- **tsconfig con TS 7, todo explícito:** `strict`, `target`, `module: "esnext"`, `moduleResolution: "bundler"`, `isolatedModules`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `skipLibCheck`, `resolveJsonModule`; `types: ["vite/client"]` en la app y `types: ["node"]` en scripts; sin `baseUrl` y sin enums.
- Evitar lo que necesite la API de TS (typescript-eslint, plugins de comprobación o de `.d.ts`, ts-node). En Vite 8, `build.rolldownOptions`, no `rollupOptions`.
- **Frontera del núcleo sin linter, en dos capas:** `tsconfig.game.json` con `lib: ["ES2023"]` y `types: []` sobre `src/Game`, más un test de Vitest (`tests/unit/boundaries.test.ts`) que lee cada `src/Game/**/*.ts` y falla si algún import no es relativo o sale de `src/Game`. Cumple R-01 AC-07.
- **ADR nuevo** para las dependencias de desarrollo: `playwright`, `sharp`, `@types/node`.

## 7. Riesgos

| Riesgo | Primera señal | Mitigación |
|---|---|---|
| TS 7 rompe tipos o herramientas | Primer `tsc --noEmit` | tsconfig explícito; volver a TS 6 por ADR |
| Coste de GPU en móvil | p95 > 20 ms en el teléfono | Niveles: límite de búfer, luz a media resolución, presentación por CSS |
| Artefactos de precisión sólo en teléfonos | Rayas o temblor en la primera captura real | highp explícito; tramado entero anclado al mundo |
| Temblor a escala fraccionaria | K ≈ 2,6 en el teléfono | Sharp-bilinear, cámara subpíxel |
| El ajuste rompe la legibilidad | Falla el contraste en `worst-case-dark` | Balizas por construcción; capa sin iluminar; comprobación automática |
| Luz de plano de suelo sobre muros ¾ | Primeras fotos de lámpara junto a un muro | `wallBleedPx`; más adelante, tinte por pies |
| Assets generados que no se dejan ajustar | Los cinco primeros tiles piden repintar más del 50 % | Prompts con luz plana; presupuesto de repaso manual; placeholders |
| Evidencia headless tomada como real | La cadena del renderer dice SwiftShader | Control automático; prueba en teléfono |

## 8. Estructura propuesta

```text
src/Game/Systems/       visibility.ts, flicker.ts, rng.ts
src/Game/Presentation/  buildPresentation.ts, camera.ts, legibility.ts, particlesSim.ts
src/Render/             createRenderer.ts, Pipeline.ts
src/Render/passes/      AlbedoPass, LightPass, CompositePass, UiPass, PresentPass
src/Render/shaders/     *.vert / *.frag (importados con ?raw)
src/Render/world/       RoomBaker.ts, EntityLayer.ts, LightMeshes.ts, ParticleLayer.ts
src/Client/             main.ts, loop.ts, viewport.ts, viewportDom.ts, debug/captureHook.ts
scripts/assets/         pixelize.ts, quantize.ts, outline.ts, pack-atlas.ts, check.ts
scripts/capture/        capture.ts, launch.ts, flickerAnalysis.ts, contactSheet.ts
tests/unit/             boundaries.test.ts, visibility, flicker, camera, viewport
```

El tamaño de tile se lee de datos; no se escribe 32 en el código.

## No verificado

- Que TS 7.0.2 compruebe los tipos de `pixi.js` 8.23 sin errores, y que un build de producción de Vite 8 con Pixi no tenga problemas con Rolldown.
- Que `--use-angle=metal` dé WebGL por hardware en el headless nuevo de Chromium en macOS (de ahí el control de la cadena del renderer).
- Lanzar el script de rendimiento en un Android real por `adb` + `connectOverCDP`.
- Todas las cifras de rendimiento son estimaciones.
- Los umbrales de destello de WCAG y el bloque de 213×160 están citados de memoria.
- Que `Assets.load` devuelva un `Spritesheet` directamente desde JSON; el camino verificado es el constructor manual.

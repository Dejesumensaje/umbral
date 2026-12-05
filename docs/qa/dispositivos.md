# Dispositivos de prueba — Umbral

> Define el «dispositivo móvil objetivo» que exigen el [GDD §9](../design/gdd.md#9-métricas-de-aceptación-del-diseño) y el [harness §14](../harness.md#14-próxima-acción). Los gates G2/G3 se validan en los dispositivos marcados como **bloqueantes**.
>
> Dueño: Mario. Insumo de R-01 (AC-03, AC-05, AC-08, AC-09, AC-11), R-02 (AC-05…AC-08) y R-03 (AC-01, AC-06).

## 1. Dispositivos

| Rol | Dispositivo | Navegador / modo | Bloqueante | Para qué |
|---|---|---|---|---|
| **Primario** | Samsung Galaxy S23 | Chrome y Samsung Internet | Sí | Piso de rendimiento (≥ 55 fps), tacto y legibilidad. Los dos navegadores bloquean |
| **Compatibilidad iOS** | iPhone 14 | Safari en pestaña **y** abierto desde la pantalla de inicio; los dos modos bloquean ([P-02](#5-preguntas-abiertas), cerrada) | Sí | Rarezas de Safari: barras, gestos, audio y modo standalone |
| Referencia | iPhone 18 Pro Max (el de Mario), iPhone 14 Pro Max y Google Pixel 8 | Safari (iPhone) y Chrome (Pixel) | No | Pantallas grandes y anchas, DPR alto; detectar problemas de escala |
| Escritorio | Portátil del equipo | Chrome y Firefox | Sí (teclado) | Controles de teclado, redimensionado de ventana |

**Política de soporte (decisión de Mario, 2026-12-05):** Android de gama S23 o superior e iPhone 14 o superior. Los dispositivos inferiores no se prueban y no bloquean receipts. El juego no promete rendimiento por debajo de esa gama.

**Por qué el S23 es el primario:** es el piso de la política de soporte, no un gama media; el riesgo principal del juego (rendimiento de la luz y legibilidad en la oscuridad) se mide contra ese piso. Un móvil más modesto queda fuera por política, no por resolución.

## 2. Registro de dispositivos

**Cómo registrar un dispositivo:** modelo exacto, versión de Android/iOS, versión del navegador y resolución física en horizontal. Se anota una vez aquí y cada receipt lo cita por su rol («Primario», «Compatibilidad iOS»). **Un AC que cita un rol se cumple en todos los navegadores y modos de ese rol** (Primario: Chrome y Samsung Internet; Compatibilidad iOS: pestaña y pantalla de inicio), salvo que el AC nombre uno.

Los modelos están registrados (P-04, cerrada). Las versiones de sistema y navegador, la resolución, el DPR y el refresco se toman de la captura del modo `?debug` en cada dispositivo y se rellenan al capturarlas; mientras una celda diga `pendiente`, el AC que dependa de ella no puede pasar G2/G3. Si cambia el SO o el navegador de forma mayor, se actualiza la fila y la fecha.

| Rol | Modelo exacto | SO y versión | Navegador y versión | Resolución física (horizontal) | DPR | Tasa de refresco | Registrado (fecha) |
|---|---|---|---|---|---|---|---|
| Primario | Samsung Galaxy S23 | pendiente (captura `?debug`) | Chrome pendiente · Samsung Internet pendiente | pendiente | pendiente | pendiente | modelo 2026-12-05 |
| Compatibilidad iOS | iPhone 14 | pendiente (captura `?debug`) | Safari pendiente (pestaña y pantalla de inicio) | pendiente | pendiente | pendiente | modelo 2026-12-05 |
| Referencia | iPhone 18 Pro Max | pendiente (el user agent de Safari no da la versión real de iOS; leerla en Ajustes) | Safari 27.2, en pestaña | 2868 × 1320 | 3 | pendiente | 2026-12-05, captura `?debug` en producción (`e92425a`) |
| Referencia | iPhone 14 Pro Max | pendiente (captura `?debug`) | Safari pendiente | pendiente | pendiente | pendiente | modelo 2026-12-05 |
| Referencia | Google Pixel 8 | pendiente (captura `?debug`) | Chrome pendiente | pendiente | pendiente | pendiente | modelo 2026-12-05 |
| Escritorio | pendiente | pendiente | Chrome pendiente · Firefox pendiente | pendiente (ventana) | pendiente | pendiente | — |

**Disponibilidad (2026-12-05):** el único móvil que Mario tiene a mano es el iPhone 18 Pro Max. No hay todavía un Samsung Galaxy S23 ni un iPhone 14 disponibles.

**Las capturas de otros dispositivos no deben ser bloqueantes (decisión de Mario, 2026-12-05).** Mientras el S23, el iPhone 14 y los demás modelos de la tabla no estén disponibles, sus capturas no bloquean G2 ni G3 de ninguna receipt: se añaden cuando haya dispositivo y se anotan como pendientes en el receipt. Los AC que citan un rol se verifican en el dispositivo disponible, hoy el iPhone 18 Pro Max (Safari en pestaña y desde la pantalla de inicio). Esta decisión manda sobre la columna «Bloqueante» de §1 y sobre la matriz de §4 hasta que cambie la disponibilidad.

Lo que queda sin cubrir con esta decisión, para que conste: nada se prueba en Android (Chrome ni Samsung Internet) ni en el piso de la política de soporte, y el umbral de 55 fps de §3 se mide en el Primario, que no está disponible. Cómo se mide el rendimiento sin él se decide antes del G2 de R-03.

**Medición en el iPhone 18 Pro Max** (Safari en pestaña, horizontal, barras visibles): viewport 956 × 330 px CSS, DPR 3, área 2868 × 990 px físicos, escala ×2,75 fraccionaria, ancho lógico 800, búfer 2200 × 990.

DPR y tasa de refresco se leen en el propio navegador (`window.devicePixelRatio`; refresco en ajustes de pantalla). Sirven para interpretar capturas nítidas (R-03, DPR 3) y lecturas de FPS.

## 3. Umbral de FPS y cómo se mide

**Umbral:** ≥ 55 fps sostenidos en el **Primario**. Compatibilidad iOS y Referencia se miden y se anotan, pero sólo bloquea el Primario. Confirmado por Mario (2026-12-05); la spec de R-03 usa el mismo valor ([P-01](#5-preguntas-abiertas), cerrada).

**Condiciones de la medición** (todas se anotan en el receipt):

| Condición | Valor |
|---|---|
| Build | Preview de Netlify de la PR (build de producción), no `npm run dev` |
| Orientación | Horizontal, pantalla completa del navegador, sin otras pestañas abiertas |
| Brillo | 50 % (el mismo de R-03 AC-01) |
| Batería | ≥ 50 %, sin cargar, modo ahorro **desactivado** |
| Navegador | Chrome y Samsung Internet en el Primario; cada uno es una medición y los dos deben cumplir |
| Lectura | Contador de FPS del modo debug (alcance de R-03) |
| Duración | 10 s de calentamiento sin registrar + 60 s registrados |
| Durante los 60 s | Mover a Daniel de forma continua por toda la sala, incluidos los bordes (cámara en movimiento) |
| Registro | FPS mínimo y medio de la ventana de 60 s, más captura del contador |

**Criterio de «sostenido» (confirmado, [P-03](#5-preguntas-abiertas)):** FPS medio ≥ 55 y ningún valor mostrado por debajo de 55 durante más de 1 s seguido, medido 60 s en el dispositivo Primario.

**Medición informativa, no bloqueante:** repetir con modo ahorro activado (caso límite de R-03) y anotar el resultado.

**Cuándo se mide:**

| Receipt | Escena | Qué se anota |
|---|---|---|
| R-03 (AC-06) | Sala de prueba con todas las luces: ambiente, halo, cono y emergencia parpadeando | FPS mínimo y medio |
| R-05 | Sala con luces y Vigía patrullando | FPS mínimo y medio |
| R-06 | Cambio de piso | Que no haya caída visible durante el fundido; FPS mínimo en los 5 s posteriores |
| R-09 | Recorrido completo; carga inicial | FPS por piso; tiempo hasta primer movimiento < 2 s ([GDD §9](../design/gdd.md#9-métricas-de-aceptación-del-diseño)) |

## 4. Matriz de entrada

Controles según [GDD §3](../design/gdd.md#3-acciones-y-controles). Teclado y tacto emiten los mismos comandos de dominio; la matriz comprueba ambos lados.

| Qué se prueba | Primario | Compat. iOS | Referencia (los dos) | Escritorio | Origen |
|---|---|---|---|---|---|
| Stick: Daniel sigue la más cercana de las 8 direcciones al arrastre; dentro de la zona muerta no se mueve | B | B | I | — | R-02 AC-05 |
| Arrastre, pellizco, doble toque, deslizar desde arriba y pulsación larga: sin scroll, zoom ni recarga | B | B | I | — | R-02 AC-06 |
| Gestos del sistema (barras de Safari, deslizar desde el borde) no roban el stick ni los botones | I | B | — | — | Rol iOS |
| Botones táctiles fuera del centro de la escena; icono + verbo, nunca sólo icono | B | B | I | — | GDD §3, §7 |
| Horizontal: escala y ancho lógico según visual-style §2, sin scroll | B | — | I | — | R-01 AC-03 |
| Vertical: aviso de girar; al girar, canvas visible | B | B | I | — | R-01 AC-05 |
| Pestaña de Safari con las barras visibles: canvas entero, se recalcula al ocultarse | — | B | — | — | R-01 AC-08 |
| Abierto desde la pantalla de inicio: sin barras del navegador | — | B | — | — | R-01 AC-09 |
| Viewport CSS en horizontal registrado en el receipt (mínimo soportado) | B | B | — | — | R-01 AC-11 |
| WASD y flechas; diagonal con dos teclas | — | — | — | B (Chrome y Firefox) | R-02 AC-01…03 |
| Perder el foco con teclas pulsadas: Daniel se detiene | — | — | — | B | R-02 AC-07 |
| Pausa (Esc o icono) detiene el núcleo; un segundo `Pause` reanuda | B | B | — | B | R-02 AC-08 |
| Redimensionar ventana o cambiar el zoom: la escala se recalcula sin deformar ni desbordar | — | — | — | B (Chrome y Firefox) | R-01 AC-04 |
| Prompts enlazados a ID de acción, no a tecla escrita en el texto | B | B | — | B | AGENTS.md |

**B** = bloqueante para G2/G3 de la receipt de origen. **I** = informativo: se anota, no bloquea. **—** = no aplica. La columna Referencia cubre el iPhone 14 Pro Max y el Pixel 8, cada uno en su navegador de §1; por la política de soporte nunca bloquea. La pantalla ancha la cubre el Primario (S23, 19,5:9).

Las acciones que aún no existen (interactuar, lámpara, empuje, bitácora) se añaden a esta matriz cuando su receipt tenga spec (R-04, R-05).

## 5. Preguntas abiertas

| ID | Pregunta | Quién decide | Antes de |
|---|---|---|---|
| P-01 | **Umbral de FPS — cerrada (2026-12-05, decisión de Mario).** ≥ 55 fps en el Primario. La spec de R-03 AC-06 se alinea a 55 (antes proponía 50). | Mario | Cerrada |
| P-02 | **Modo de prueba en iOS — cerrada (2026-12-05, decisión de Mario).** Los dos modos son bloqueantes y cada uno tiene su AC en la spec de R-01: pestaña de Safari con las barras visibles, y abierto desde la pantalla de inicio sin barras. Motivo: quien llega por un enlace no instala el juego. R-01 añade lo mínimo para el modo de pantalla de inicio; service worker y uso sin conexión siguen fuera de alcance. | Mario | Cerrada |
| P-03 | **Definición de «sostenido» — cerrada (2026-12-05, decisión de Mario).** Media ≥ 55 y ninguna caída por debajo de 55 durante más de 1 s, medido 60 s en el Primario. Misma definición en R-03 AC-06. | Mario | Cerrada |
| P-04 | **Modelos de dispositivo — cerrada (2026-12-05, decisión de Mario).** Primario: Galaxy S23 (Chrome y Samsung Internet). Compatibilidad iOS: iPhone 14 (Safari en pestaña y pantalla de inicio). Referencia: iPhone 14 Pro Max y Pixel 8. Versiones de sistema y navegador, desde `?debug`. | Mario | Cerrada |

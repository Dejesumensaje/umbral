# Validación técnica de la escala — tile 32 px, 640 × 360

> **Fecha:** 2026-12-05 · **Autor:** Mario (Desarrollo)
> **Qué valida:** la escala de [visual-style.md](../design/visual-style.md) v0.3 §1–§2, que William dio por resuelta en VS-16 a falta de esta validación.
> **Resultado:** **validada por cálculo; la medición en el dispositivo queda pendiente** y no bloquea R-01 ni R-02. VS-16 se reabre sólo si R-03 AC-06 no llega a 55 fps en el Primario.

## 1. Lo que ya está validado

**La aritmética de §2 es correcta.** Recalculé las ocho filas de la tabla de ejemplos con la regla escrita (`K = min(alto / 360, ancho / 640)`; `⌊K⌋` si pierde ≤ 8 %; ancho lógico `min(800, ⌊ancho / escala⌋)`). Escala, ancho lógico y sobrante coinciden en todas.

| Área disponible | K | Pérdida de `⌊K⌋` | Escala | Ancho lógico | Búfer de salida |
|---|---|---|---|---|---|
| 1280 × 720 | 2,000 | 0 % | ×2 | 640 | 0,92 MP |
| 1920 × 1080 | 3,000 | 0 % | ×3 | 640 | 2,07 MP |
| 2400 × 1080 | 3,000 | 0 % | ×3 | 800 | 2,59 MP |
| 2532 × 1170 | 3,250 | 7,7 % | ×3 | 800 | 2,59 MP |
| 2400 × 900 | 2,500 | 20,0 % | ×2,5 | 800 | 1,80 MP |
| 1334 × 750 | 2,083 | 4,0 % | ×2 | 667 | 0,96 MP |
| 1366 × 768 | 2,133 | 6,2 % | ×2 | 683 | 0,98 MP |
| 2732 × 2048 | 4,269 | 6,3 % | ×4 | 683 | 3,93 MP |

El caso de §8.2 (533 × 300 px CSS, DPR 3) también cuadra: 1599 × 900 px físicos dan K = 2,498.

**El tile de 32 px no es lo que decide el rendimiento.** El búfer interno pasa de 57 600 px (320 × 180) a 230 400 px (640 × 360), o 288 000 con ancho 800. Es cuatro veces más, pero sigue siendo entre 4 y 16 veces menor que el búfer de salida de la tabla, que es idéntico con cualquiera de las dos escalas. El coste que puede bajar de 55 fps está en las pasadas de R-03 a resolución interna (mapa de luz con oclusión, partículas, niebla), no en el tamaño del tile.

**Un cambio de escala no obliga a rehacer R-01 ni R-02.** Las dos specs leen tile, resolución lógica y hitbox de `content/balance/` y de la sala; no llevan cifras propias. Si VS-16 se reabre, cambian datos y arte, no la función de viewport ni la colisión.

## 2. Hallazgo para William

**El límite de 2,1 MP choca con dos filas de la tabla.** [render-notas §3](../design/research/render-notas-tecnicas.md) limita el búfer a unos 2,1 MP y, por encima, pide renderizar a `K / d`. Con ancho lógico 800:

- 2400 × 1080 (el Android 20:9 más habitual) y 2532 × 1170 dan 2,59 MP a ×3. Superan el límite, y `K / d` con `d = 2` es ×1,5: la pantalla más común dejaría de usar la escala entera que la tabla le asigna.
- 2732 × 2048 da 3,93 MP a ×4; con `d = 2` queda en ×2, entero, sin problema.

Hay que decidir una de tres: subir el límite a unos 2,6 MP, bajar el ancho máximo (a ×3, 720 px lógicos dan 2,33 MP y 640 dan 2,07), o aceptar ×1,5 en esos móviles. Depende de VS-01 (ancho 640–800), que sigue abierta. R-01 lo deja como dato de `display.json`, no como cifra en el código.

## 3. Lo que falta medir y cuándo

| Qué | Con qué | Cuándo | Depende de |
|---|---|---|---|
| Modelos de Primario y Compatibilidad iOS (P-04) | Captura del overlay `?debug` de R-01: viewport CSS, DPR, escala, ancho lógico y user agent | Primera preview de R-01 (AC-11) | Que Mario abra la preview en los dos móviles |
| Escala fraccionaria sin temblor ni píxeles desiguales (VS-17) | Patrón de prueba de 1 px lógico de R-01; después, arte real | R-01 (patrón) y R-03 (arte) | P-04 |
| ≥ 55 fps sostenidos en el Primario | R-03 AC-06, según [dispositivos.md §3](dispositivos.md) | R-03, con todas las luces, partículas y niebla | P-04, P-03 y la escena de medición |

**Orden que se sigue:** R-01 no necesita los modelos para empezar; los registra. R-02 los necesita para sus AC táctiles. La condición de 55 fps de VS-16 se comprueba en R-03, que es la primera receipt con algo que medir.

## 4. Condición de reapertura

Si R-03 AC-06 no llega a 55 fps en el Primario, el orden de retirada es: nivel de calidad bajo de R-03, límite de búfer con divisor entero, y sólo después reabrir VS-16. Bajar a 16 px reduce el búfer interno, que es la parte pequeña del coste, así que es la última opción.

# Informe — Movimiento — Ronda 3
**Veredicto:** aprobado con hallazgos
**Build / commit:** 8681388 (`info().sha` de mi propia build; `feat/R-03-camara-luz`)   **Comparado con:** ronda 2 (`docs/qa/rondas/ronda-2/movimiento.md`, build 0f5dc4c)

La evidencia es mía y está fuera del repo. Hice la build con `vite build --outDir /private/tmp/claude-501/critica-r3-movimiento/dist` desde el árbol del render, sin tocar `dist/`. Usé Chromium de Playwright con ANGLE Metal (Apple M5), `?debug&capture=1` y el gancho `window.__capture`. Los scripts y las salidas están en `/private/tmp/claude-501/critica-r3-movimiento/` (`walk.mjs`, `trace.mjs`, `cam.mjs`, `cam2.mjs`, `wob.mjs`, `wobcanvas.mjs`, `frac.mjs`, `cells.mjs`, `slipE.mjs`, `slipNS2.mjs`, `eng.mjs`, `engNS.mjs`, `cmp.mjs`, `best.mjs`, `cone.mjs`, `env.ts`, `veto2.ts`, `flick.mjs`, `flickan.mjs`, `parts.mjs`; los datos y las hojas, en `out/`).

`artifacts/ronda-3/` sigue sin evidencia de movimiento. La única hoja es `hojas/ambient-only.png`, con Daniel quieto. `metricas.json` no trae `movimiento` ni `camara`, así que M10 y M11 no están, y `noDisponible` es `[]`: no avisa de que faltan. Todo lo que sigue sobre M10 y M11 lo he medido yo.

**Secuencias capturadas.** Escenario `camara-seguimiento`: recorrido guionizado a 80 px/s y 60 Hz, 1600 pasos consecutivos, una pasada sin lámpara y otra con lámpara. En cada paso guardo la celda, `flipX`, los pies, la cámara y un recorte de 80×80 de `final` y de la capa `base`. La segmentación sale en `seg.mjs`.

| Dirección | Sin lámpara (pasos consecutivos) | Con lámpara |
|---|---|---|
| E | 108–299 (192), 336–431 (96) | ídem |
| O (espejo de E) | 659–850 (192), 1041–1160 (120) | ídem |
| N | 0–70 (71), 887–1004 (118) | ídem |
| S | 563–622 (60), 1197–1314 (118), 1411–1482 (72) | ídem |
| Paradas / arranques | 7 y 7 por vuelta | ídem |

Hojas en `out/`: `startE.png`, `startElamp.png`, `startW.png`, `startN.png`, `startNlamp.png`, `startS.png`, `startSlamp.png`, `stopE.png`, `stopElamp.png` y `stopWlamp.png`. La hoja del N con lámpara es `sheet-Nlamp-12.png`. Las celdas del atlas a ×8 o ×12 están en `cells-{e,le,n,ln,s,ls,idle}.png`, `z-ln.png` y `z-startNS.png`. El cono en las cuatro direcciones, parado y caminando, sin y con lámpara, está en `cone-4dir.png`.

**Métodos.** Los métodos acordados para esta ronda de contraste, brillo al 50 %, M3 y M4 no se aplican a este crítico.
- **M10 por celda**, igual que en la ronda 2. Combino la geometría de las celdas del atlas `daniel` (ancla [16,46]) con el avance por celda de `animacion-daniel.json` (`cyclePx` 21 → 2,625 px; `cyclePxBy.walk.N` y `walkLamp.N` 15 → 1,875 px).
  - E/O: tramos de contacto en la fila 46. En pie plano mido el centro; en el despegue, la punta.
  - N/S: fondo de cada pierna. El pie de apoyo es el que se desplaza en la celda lo que avanza el cuerpo. No cuento los relevos en los que un pie queda oculto (2 de 8 al N, como en la ronda 2).
  - Lo compruebo en el motor con la posición en mundo del contacto en la capa `base`, paso a paso.
- **M11**: desviación típica de la segunda diferencia de la cámara en `trace(4800)` (80 s, tres vueltas), sin los 45 primeros pasos de cada tramo.
- **Daniel en pantalla**: `k·(round(jugador) − camInt − snap(frac, k))` para k = 1, 2 y 3. Lo contrasto en el canvas presentado a 800×360 @3 correlando la cabeza.
- **Parpadeo**:
  - Envolvente con `flicker.ts` ejecutado en Node: 600 s a 240 Hz con 6 semillas (incluida la 7331).
  - Veto: petición sostenida desde cada instante de una variación (pasos de 0,01 s durante 300 s), con `stepFlickerVeto` y `vetoedFlickerIntensity`, evaluada con el detector del propio repo `abruptTransitions`.
  - En pantalla: luminancia relativa WCAG del búfer `final` durante 60 s por modo, en una zona de 160×100 centrada en la luz (`describe().luces`, (320,74) en pantalla). Cuento como episodio la zona más de un 2 % por debajo de su mediana.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| V1 | Ciclo de caminar/reposo | 7 | +1 (6 → 7) |
| V2 | Deslizamiento de pies | 6 | +1 (5 → 6) |
| V3 | Cámara | 8 | +1 (7 → 8) |
| V4 | Cadencia del parpadeo | 8 | = (8) |
| V5 | Partículas y niebla | 8 | = (8) |
| V6 | Vigía | n/a (no hay criaturas en el motor) | = |
| V7 | Sombra | n/a | = |
| V8 | Ana | n/a | = |

**V1 = 7.** Quedan corregidos MV-102 (reposo con lámpara y espejo al O), MV-104 (el cono sale de la lámpara) y MV-105 (lente y cara al S), y el arranque al E y al O (MV-103). Sigue el salto de piernas al arrancar al N y al S, en cada arranque (MV-103 parcial). Siguen siendo 4 direcciones de sprite.

**V2 = 6.** Cumple al N (también con lámpara) y con el pie plano al E y al O. Falla al S, con y sin lámpara (1,96 px de media), y en el despegue al E y al O (4,38 px).

**V3 = 8.** M2 da 100 % con la cámara en fracción a ×2 y a ×3, y AC-02 se cumple. Queda el bamboleo de Daniel de 2 px físicos (MV-7, menor).

**V4 = 8.** M8 0,604 s y M9 2/s. El veto en modo reducido ya tarda ≤ 0,5 s, pero su rampa cae justo en el umbral de cambio brusco (MV-201, menor).

## Medidas
| ID | Métrica | Valor ronda 3 | Ronda 2 | Objetivo | Fuente |
|---|---|---|---|---|---|
| M10 N | deslizamiento del pie de apoyo por celda | media 0,71, máx 1,13 | 0,71 / 1,13 | ≤ 1 | `slipNS2.mjs`. Motor, pasos 892–897: el pie izquierdo queda en y 257, 256, 255, 255, 256, 256 |
| M10 N con lámpara | ídem | **0,71 / 1,13** (piernas iguales a `caminar_n`; `walkLamp.N` 15) | ≈ 2,2 / 2,63 | ≤ 1 | `slipNS2.mjs`. En el motor, pasos 887–905 idénticos a los de sin lámpara (`engNS.mjs`) |
| M10 S | ídem | 1,96 / 2,63 | 1,96 / 2,63 | ≤ 1 | Motor, pasos 1197–1204: el pie derecho avanza 116 → 123 (7 px) mientras el cuerpo avanza 116 → 125 |
| M10 S con lámpara | ídem | 1,96 / 2,63 (piernas iguales a `caminar_s`) | 1,79 / 2,63 | ≤ 1 | `slipNS2.mjs` |
| M10 E/O, pie plano | ídem | 0,63 / 1,38 (celdas `caminar_e_*` sin cambios: diff de atlas 0 px) | 0,63 / 1,38 | ≤ 1 | `slipE.mjs` |
| M10 E/O, despegue | punta del pie trasero | 3→4: 2,38; 7→0: 4,38. En el motor la punta retrocede 4 px al E (pasos 117→119: 272 → 268) y 6 px al O (pasos 669→671: 621 → 627) | ídem | ≤ 1 | `eng.mjs` |
| M10 E/O con lámpara | pie plano / despegue | 0,71 (máx 1,38) / 4,38 y 4,38 (pasos 117→119 y 125→127: la punta retrocede 4 px) | ídem | ≤ 1 | `slipE.mjs`, `eng.mjs` |
| M10 O | espejo | Espejo exacto de E, medido en el motor (pasos 659–680) | ídem | — | `eng.mjs` |
| Cadencia (MV-3, sin puntuar) | pasos/s a 80 px/s | E/O/S, con y sin lámpara: 7,62 (0,131 s/paso). N **y N con lámpara**: 10,67 (0,094 s/paso) | N con lámpara: 7,62 | clip 0,50–0,77 s/paso | `animacion-daniel.json` |
| M11 | sd de la aceleración de cámara | 0,110 px/paso² (n 1911, máx 1,27). Con la cámara libre en marcha estable, 0,000 (n 767) | 0,110 | ≤ 0,5 | `cam.mjs`, `cam2.mjs` |
| AC-02 | límites | centro de la cámara x 320–448, y 180–268; encuadre 0–768 × 0–448 = la sala exacta | ídem | no ver el exterior | 4800 pasos |
| MV-6 | pasos con cámara fraccionaria | 1176 / 4800 (24,5 %); fracción máx 0,467 | ídem | — | `cam.mjs` |
| M2 con fracción ≠ 0 | bloques uniformes en el canvas | **100 % en 14 de 14** fotogramas (10 con fracción ±1/3) a 1280×720 (×2), 844×390 @3 y 800×360 @3 | ×2: 61,6–64,9 % | ≥ 99 | `frac.mjs` |
| MV-7 | Daniel frente a la pantalla en marcha estable | 0,80–0,93 px lógicos; a ×2 y a ×3, **2 px físicos** en diente de sierra de 3 pasos (20 Hz). En el canvas a 800×360 @3, pasos 203–211, la cabeza se desplaza 0, +2, −2 px físicos | 0,80–0,93 | estable | `wob.mjs`, `wobcanvas.mjs` |
| Giros | retrocesos de cámara | 2 de 0,67 px (pasos 1042 O y 3675 S) | ídem | — | `cam.mjs` |
| Paradas | asentamiento de la cámara | 0,02–0,57 s, recorrido ≤ 14,3 px, sin rebote | ídem | — | `cam.mjs` |
| M8 normal (envolvente) | variación continua máxima | 0,604 s; un episodio cada 7,1–8,6 s | 0,604 | ≤ 2 | `env.ts`, 6 semillas |
| M9 normal (envolvente) | transiciones ≥ 0,1 en 1 s | 2 | 2 | ≤ 3 | ídem |
| M8 reducido (envolvente) | duración de la variación | 2,00 s (1,59 s por encima del 2 %); pendiente 0,314 /s; 0,077 en 0,25 s | ídem | ≤ 2, suave | ídem |
| Veto, modo normal | retraso | inmediato (vuelve a la base en el paso de la petición) | inmediato | «nunca en transición» | `env.ts` |
| Veto, modo reducido | retraso hasta la base | **≤ 0,500 s** (semillas 7331, 1 y 42); pendiente 0,400 /s; **cambio máx en 0,25 s: 0,100000** | 2,00 s | ídem, suave | `env.ts`, `veto2.ts` |
| En pantalla, normal | zona de la luz, 60 s | 5 episodios; máx 0,57 s; ≤ 2 saltos/s; **caída máx 30,4 %**; ΔL ≥ 0,1 en ≤ 0,70 % del cuadro por paso | 5,9 % / 0,40 % | WCAG 2.3.1 | `flick.mjs`, `flickan.mjs` |
| En pantalla, `Reducir parpadeo` | ídem | 5 episodios; máx 1,48 s por encima del 2 %; 0 saltos; caída máx 12,0 %; 5,3 % en 0,25 s; ΔL ≥ 0,1 en el 0,02 % | 1,00 s / 3,6 % | suave | ídem |
| Veto en pantalla | `emergency-flicker-veto`, los dos modos | 60 s constantes (zona 0,1208–0,1210, sólo grano) | ídem | luz base | ídem |
| Arnés (MV-10) | `metricas.json › parpadeo` | `episodio_max` 0,40 y `destellos_s` 2 (zona de la luz, 20 s). Modo reducido: `zonaLuz.episodioMaxS` **0,017 s** | 0 / 0 | ve el parpadeo | `artifacts/ronda-3/metricas.json` |
| Partículas | quads por fotograma | piso 1: 177 · 2: 100 · 3: 0 · 4: 0 · 5: 144 (96 en reducido); niebla en los pisos 3–5 | idénticos | ≤ 300 | `parts.mjs` |

## Hallazgos
| Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|
| **MV-201** V4 / AC-04: con `Reducir parpadeo`, la rampa del veto cae justo en el umbral de cambio brusco del propio repo | menor | `flicker.reduced.vetoRampPerS` 0,4 = `limits.flashDelta` / `limits.abruptS`. Con la semilla 7331, 7392 peticiones dentro de una variación. La luz cambia 0,100000 en 0,25 s, y `abruptTransitions` (con `≥ flashDelta`) marca una transición brusca en 3254 de ellas (44 %) a 60 Hz, 3289 a 120 Hz y 3304 a 240 Hz (`veto2.ts`). La pendiente del veto (0,400 /s) supera la del modo reducido que corrige (0,314 /s) | `flicker.reduced.vetoRampPerS` 0,3: 0,075 en 0,25 s, por debajo de la pendiente del modo reducido. Desde la profundidad 0,2 llega a la base en ≤ 0,67 s |
| **MV-103** V1: salto de piernas al arrancar al N y al S (sigue de la ronda 2, parcial) | menor | `startCell` sólo tiene E/O. Al N y al S el ciclo arranca en la celda 0 desde un reposo de piernas abiertas (`daniel_reposo_n/s`, fila 46: 9–13 y 18–22). Las piernas coinciden con la celda 0 en un 39 % al N y un 52 % al S (IoU, filas 36–46), y la cabeza salta (1, −1) al N. Ninguna celda de caminar pasa del 47 % (N) o del 53 % (S) frente al reposo (`best.mjs`). Imagen: `out/z-startNS.png` | Redibujar las filas 36–46 de `daniel_reposo_n`, `daniel_reposo_s`, `daniel_lampara_n` y `daniel_lampara_s` con los pies juntos de la celda de paso (`daniel_caminar_n_2`, `daniel_caminar_s_3`), y poner `startCell` N 2 y S 3 |
| **MV-2 / MV-101** V2 / M10: el pie patina al S, con y sin lámpara (siguen, parciales) | mayor | `daniel_caminar_s_*` y `daniel_caminar_lampara_s_*` tienen las mismas piernas. Fondo del pie de apoyo por celda: 46, 46, 45, 44 (sube 0–1 px cuando el cuerpo avanza 2,625): media 1,96 y máx 2,63. En el motor el pie avanza 7 px con el cuerpo en una pisada (pasos 1197–1204) | Redibujar las piernas de `daniel_caminar_s_{0…7}` para que el pie de apoyo suba 2–3 px por celda (fondo 46, 43, 41, 38 en 0–3 y el espejo en 4–7) y copiarlas a `lampara_s` |
| **MV-1** V2 / M10: despegue al E y al O (sigue, parcial) | menor | La punta del pie trasero retrocede 4,38 px en 7→0 y 2,38 en 3→4 (con lámpara 4,38 y 4,38). En el motor, 4 px al E (pasos 117→119) y 6 al O (669→671) | En `daniel_caminar_e_0` llevar la punta del pie trasero a x 16 (hoy 12) y en `daniel_caminar_e_4` a x 16 (hoy 14). Lo mismo en las de lámpara (x 10 → 16 y x 9 → 16) |
| **MV-7** V3: bamboleo de Daniel en pantalla (sigue) | menor | Daniel se dibuja en px enteros (`RoomView.update`, `Math.round(frame.player.x)`) y la presentación desplaza el RT con la fracción de la cámara. A ×2 y a ×3 oscila 2 px físicos con periodo de 3 pasos (`wob.mjs`; en el canvas, `wobcanvas.mjs`, pasos 203–211) | Mientras la cámara sigue a Daniel, hacerla entera: en `cameraStep`, `x: clampAxis(Math.round(target.x) + Math.round(lagX), …)` (y lo mismo en y). Así `fracX = 0` en marcha y Daniel queda fijo; el suelo avanza en pasos de 1-1-2 px lógicos |
| **MV-10** arnés: el modo reducido y el movimiento no se miden (sigue, parcial) | menor | `metricas.json › parpadeo.emergency-flicker-reduced.zonaLuz.episodioMaxS` = 0,017 s, cuando la variación real dura 2,00 s (1,48 s por encima del 2 % en pantalla). El episodio se mide de transición brusca a transición brusca, y una variación suave no tiene ninguna. Sólo 20 s de muestra (2 episodios; la envolvente da 0,604, el arnés 0,40). `movimiento` y `camara` no existen y `noDisponible` no lo dice | En `scripts/capture/flickerAnalysis.ts`, medir también la duración continua con la zona más de un 2 % por debajo de su mediana y usarla en `episodio_max` |

## Estado de los hallazgos de las rondas 1 y 2
| ID | Estado | Cifra |
|---|---|---|
| MV-1 (E: patina) | **sigue parcial** | Celdas sin cambios: pie plano 0,63 (máx 1,38); despegue 2,38 y 4,38 |
| MV-2 (N/S) | **sigue parcial** | N 0,71 / 1,13 (corregido); S 1,96 / 2,63 |
| MV-3 (cadencia) | **abierto, decisión de personas** (no lo puntúo) | 7,62 pasos/s al E, O y S; 10,67 al N, y ahora también al N con lámpara (era 7,62) |
| MV-6 (cámara fraccionaria) | **corregido** a escala entera | M2 100 % con fracción ±1/3 a ×2 (antes 61,6–64,9 %) y a ×3. No medí 2,625 (sharp-bilinear a propósito) |
| MV-7 (bamboleo) | **sigue abierto** | 0,80–0,93 px lógicos; 2 px físicos a ×2 y a ×3; dos retrocesos de 0,67 al girar |
| MV-8 (qué es un destello) | **abierto, decisión de personas** (dato) | Igual en la envolvente: un apagón de 0,22–0,60 s por episodio. En pantalla se ve más: la zona cae un 30,4 % (antes 5,9 %) y cambia ΔL ≥ 0,1 en el 0,70 % del cuadro (antes 0,40 %). Sigue en ≤ 2 transiciones/s |
| MV-10 (arnés) | **parcial** | Ve el modo normal (0,40 s, 2/s); el reducido no (0,017 s frente a 2,0) y faltan M10 y M11. Ver arriba |
| MV-101 (lámpara N/S) | **parcial** | N con lámpara 0,71 / 1,13 (corregido; era 2,2). S con lámpara 1,96 / 2,63 (era 1,79): copia las piernas de S, que tampoco cumplen |
| MV-102 (reposo con lámpara) | **corregido** | `daniel_lampara_e` tiene las piernas y la cabeza de `daniel_reposo_e` (IoU 1,00 en las dos): encender parado no desplaza nada. `daniel_lampara_o` es el espejo exacto de `lampara_e` (IoU 1, 0 colores distintos) con lente en x 1. Al parar hacia el O la lámpara sigue al pecho (`out/stopWlamp.png`) |
| MV-103 (pop al arrancar) | **parcial** | E/O corregido: celda 2, piernas al 87 % (con lámpara 80 %), cabeza sin desplazamiento (`out/startE.png`). N/S sin cambios |
| MV-104 (origen del cono) | **corregido** | E [13,−21] = lente (29, 24–27) de las celdas de caminar; O, el espejo; N [11,−27] = (27,19), mano derecha; S [8,−15] = (24,31). En el motor el cono sale de la lámpara al E y al O, del hombro derecho al N y de la cadera derecha al S, bajo el cuerpo (`out/cone-4dir.png`). Restos de 1–2 px: la lente del reposo E está en x 30 y la de `lampara_o` en x 1 |
| MV-105 (lente y cara al S) | **corregido** | La lente `W3` está en la mano derecha (x 23–25, y 27–31) en las 8 celdas y no queda `W3` en ojos ni nariz. Detalle sin peso en el motor: al N hay un segundo punto `W3` en la mano izquierda ((3,25)/(4,24)) en 7 de 8 celdas y la lente derecha falta en `_2` y `_5`. En el motor no se distingue (`out/sheet-Nlamp-12.png`) |
| MV-106 (veto reducido 2 s) | **corregido** en el retraso | ≤ 0,500 s (era 2,00). El efecto colateral es MV-201 |
| MV-9, MV-4, MV-5, MV-11 | siguen corregidos | — |

## Regresiones
- M10 S con lámpara: media 1,79 → 1,96 px (máx igual, 2,63). Está dentro del margen de +0,25, pero lo anoto porque al copiar las piernas de S no se corrigió nada.
- Cadencia al N con lámpara (dato de MV-3, no es métrica del §7): 7,62 → 10,67 pasos/s.
- Parpadeo en pantalla, modo normal (dato de MV-8; M8 y M9 no cambian): la caída de la zona de la luz pasa de 5,9 % a 30,4 % y el área con ΔL ≥ 0,1 por paso, de 0,40 % a 0,70 %. En modo reducido el episodio visible pasa de 1,00 a 1,48 s y la caída de 3,6 % a 12,0 %, dentro del tope de 2 s.
- No baja ninguna nota. M11 sigue en 0,110 y M8 en 0,604.

## Lo que no pude verificar
- **Diagonales:** el puente sólo mueve por ejes.
- **Movimiento con entrada real (R-02) y a 90 o 120 Hz:** todo sale del recorrido guionizado a 60 Hz con `alpha` 1. No medí la interpolación de `render(alpha)`.
- **El veto en modo reducido dentro del motor:** el gancho no deja pedir el veto a mitad de un episodio (`flickerVetoRequested` sólo se fija al cargar el escenario). Lo verifiqué con las funciones puras que usa `lightIntensity.ts`, y en pantalla sólo el veto sostenido desde el inicio. No hay transiciones de sala (R-06).
- **M2 a escala fraccionaria (915×412 @2,625) y en móvil real:** sólo en el canvas de Chromium.
- **Relevos de apoyo con un pie oculto** (2 de 8 transiciones por ciclo al N): no se pueden medir en la celda.
- **Semillas en pantalla:** sólo la 7331 durante 60 s por modo; la envolvente, con 6 semillas.
- **V6–V8:** no hay criaturas en el motor.

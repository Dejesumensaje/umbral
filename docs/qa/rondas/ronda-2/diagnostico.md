# Diagnóstico — Ronda 2

**Fecha:** 2026-12-06 · **Orquestador:** sesión de Mario · **Build evaluado:** render `0f5dc4c` (kit `a613de5`, medición `4b80cb9`)

Hallazgos uno a uno, con estado y destino: [HALLAZGOS.md](../HALLAZGOS.md). Diagnóstico anterior: [ronda-1/diagnostico.md](../ronda-1/diagnostico.md).

## Resultado

**La ronda 2 no pasa** (rúbrica §9.1): cuatro bloqueantes de tres críticos. Pero los bloqueantes son otros: los dos de la ronda 1 (DL-1 y DL-2) están corregidos, de los hallazgos de la ronda 1, 28 pasan a `corregido` y 12 a `parcial`.

| Crítico | Veredicto | Bloqueantes | Mayores | Menores | Notas < 8 (Δ) |
|---|---|---|---|---|---|
| Estilo | **rechazado** | ES-103 | 1 | 4 | E2 7 (+1), E3 7 (+1), E4 7 (+2), E5 6 (=), E6 7 (+1), **E7 6 (−2)** |
| Diseño y lectura | **rechazado** | DL-101, DL-107 | 3 | 3 | D2 7 (+2), D5 6 (−1), **D6 5** (primera nota), **D7 5 (−2)** |
| Movimiento | aprobado con hallazgos | 0 | 1 | 5 | V1 6 (+1), V2 5 (+2), V3 7 (=) |
| Rendimiento | aprobado con hallazgos | 0 | 3 | 8 | P1 6 (+2), P2 5 (=), P6 6 (=), P7 5 (+2) |
| Accesibilidad y código | **rechazado** | AC-103 | 1 | 7 | A6 7 (+1), A8 6 (=), **A9 7 (−1)** |

Suben 17 notas, bajan 4 (E7, D5, D7, A9). D4 pasa de 6 a 8 y D2 de 5 a 7.

## Los cuatro bloqueantes

| ID | Qué pasa | Coste del arreglo |
|---|---|---|
| **AC-103** | 7 piezas dibujadas por código en la ronda 2 declaran «Generación asistida» como autor en el manifiesto | Trivial: corregir `author` en 7 entradas |
| **ES-103** (= DL-108, MV-6) | Con la cámara parada en fracción de píxel, la imagen final sale interpolada: M2 17,15 % en `interactuable-en-cono`. Lo vieron tres críticos | Pequeño: redondear el desplazamiento subpíxel a píxeles físicos enteros en la presentación, `image-rendering: pixelated` (ES-104) y una escena de captura con fracción en los dos ejes |
| **DL-101** | El lado oeste del sillón se separa de la alfombra oscura sólo por el tono (1,70–1,90). La luz no lo arregla: el albedo de la alfombra es oscuro | Pequeño: línea de contacto doble (`N0` + 1 px claro del lado del suelo cuando el suelo queda por debajo del mínimo) |
| **DL-107** (AC-10) | En gris, los pisos 1 y 4 no se distinguen y el 3 y el 5 sólo por la lluvia. Las cinco gradaciones van sobre la misma sala | **Grande**: una sala de muestra por piso con su mini-kit y su luz, que es alcance de la spec («mini-kit de los pisos 2–5», «sala de muestra definida como datos») y aún no existe. Ver «Qué no cabe en la ronda 3» |

## El aprendizaje de esta ronda: la lectura no se compra con luz

La ronda 2 resolvió DL-1 iluminando el suelo: una luz de lectura fría con meseta de 116 px y borde a ~176 px. Cumple el invariante a brillo pleno, pero tres críticos coinciden en el precio:

- **Estilo (ES-101):** es un disco plano de foco de seguimiento, el 21,7 % del cuadro; ninguna referencia tiene nada así.
- **Diseño (DL-105, DL-106):** la escena deja de ser oscura y tensa (72–77 % de oscuridad frente al 93 % de la referencia; L > 0,1 en el 19–27 % del cuadro frente al 2,9 %), y el disco frío domina sobre lo cálido.
- **Movimiento (MV-8):** el parpadeo de emergencia apenas se ve junto a Daniel (el suelo cercano varía un 2,5–5,9 %).

Y no basta: con brillo al 50 % los obstáculos siguen bajo 3:1 (DL-104), y el sillón sobre la alfombra falla igual (DL-101) porque su problema es el albedo, no la luz.

**Dirección para la ronda 3:** la lectura de los obstáculos sale de los **bordes**, no del suelo iluminado.

1. Línea de contacto doble en muros y obstáculos, y contorno de oclusión doble (`N7` + `N0`, DL-103): separan por valor con cualquier luz.
2. La luz de lectura se reduce a lo que pide Daniel: meseta ≤ 48 px, caída en 4–5 bandas de tramado y radio exterior ≤ 100 px (ES-101); suelo en torno a luminancia 0,06 a 96 px (DL-105).
3. La baliza de salida no suma luz donde ya hay una fuente que cumple el mínimo, y su radio baja a ≤ 16 px (DL-106).
4. Objetivos que se miden juntos: peor obstáculo ≥ 3:1 a ≤ 3 tiles (y lo más cerca posible al 50 %), oscuridad del cuadro dentro del rango que se fije para M4 (ver abajo), L > 0,1 en ≤ 8 % del cuadro, y el parpadeo de emergencia visible en pantalla.

Si los bordes no bastan para el 3:1 con la luz reducida, **manda el invariante**, como en la ronda 2; pero el constructor debe probar los bordes antes de volver a subir la luz.

## La regresión de la cadencia es de este orquestador

En la ronda 2 el orquestador fijó `cyclePx` en 21 (15 al norte) para que el pie no patinara con las celdas nuevas. El deslizamiento mejoró (N 0,71 px; E con pie plano 0,63), pero a 80 px/s Daniel da ahora **7,6 pasos/s (10,7 al norte)**, frente a 3,4 en la ronda 1 y 1,3–2 en los clips; al girar entre N y E la cadencia cambia un 40 %. Con estas celdas, la cadencia del clip pide unos **21 px/s**.

La velocidad de Daniel (MV-3) es ahora la decisión que más pesa en el movimiento, y no es de los constructores:

| Opción | Velocidad | Qué implica |
|---|---|---|
| A. Cadencia del clip | ≈ 21–30 px/s (≈ 0,7–1 tile/s) | Paso de caminar realista; Daniel cruza la sala de muestra (24 tiles) en ~25–35 s. Puede sentirse lento para un juego |
| B. Velocidad de juego con zancada larga | 60–80 px/s | Hay que redibujar los ciclos con zancada de ≈ 40 px, que no cabe bien en 32 × 48; o aceptar que el pie patine |
| C. Compromiso | ≈ 40–48 px/s | Propuesta del crítico de la ronda 1 (48 px/s). Cadencia ~2× la del clip; deslizamiento medio ~1 px con las celdas actuales |

Mientras no se decida, la ronda 3 no toca `walkSpeedPxPerS` ni `cyclePx`, salvo `cyclePxBy.walkLamp.N` = 15 (MV-101), que es coherencia con el caminar sin lámpara.

## Qué se corrige en la ronda 3

| Frente | Hallazgos | Rama |
|---|---|---|
| Kit: manifiesto | **AC-103**, AC-104 (versionar los scripts de dibujo en `assets/source/tools/`) | `visual/R-03-kit-piso-1` |
| Kit: Daniel con lámpara | MV-101 (piernas de `lampara_n/s`), MV-102 (reposo con lámpara y `lampara_o`), MV-105 (lente al S y `W3` en la cara) | ídem |
| Kit: arquitectura | ES-7 (cara de la columna con `N5` dominante) | ídem |
| Render: rejilla | **ES-103**, ES-104, DL-108 | `feat/R-03-camara-luz` |
| Render: lectura por bordes y luz reducida | **DL-101**, DL-103, DL-104, ES-101, ES-102, DL-105, DL-106 | ídem |
| Render: datos de la sala | DL-102 (colisión de la U del mostrador, carro y fregona) | ídem |
| Render: color por piso | ES-106 (piso 2 frío como su referencia; piso 3 neutro y cálido) | ídem |
| Render: parpadeo | MV-106 / AC-106 (veto con rampa ≤ 0,5 s), AC-101 (test que une ajuste y luz), AC-102 / MV-10 (el arnés vuelve a ver el parpadeo), AC-109 | ídem |
| Render: animación | MV-103 (`startCell`), MV-104 (origen del cono en la lámpara), `cyclePxBy.walkLamp.N` | ídem |
| Render: efectos | RD-104 (pisos 3 y 4 sin partículas en `perf-peor-caso`) | ídem |
| Render: textos | AC-9 («Gira el dispositivo» a `content/text/sistema.json`) | ídem |
| Medición | RD-101, RD-102, RD-103, RD-105, RD-109, RD-110 (antes de que Mario pruebe en el móvil) | ídem |

Menores con destino «ronda 4» o sin frente: RD-106, RD-108, RD-111 y los abiertos de la ronda 1 que no cambian (RD-4, RD-5, RD-6, RD-9, RD-11, AC-8, AC-10, AC-12…AC-16, ES-10…ES-13, MV-7).

## Qué no cabe en la ronda 3 sin decidir antes

- **DL-107 / AC-10 — una sala de muestra por piso.** Necesita un mini-kit por piso (suelo, muro, tres props; spec R-03) y cinco salas como datos. Los assets de los pisos 2–5 no existen; hacerlos exige generación con referencias fijadas (servicio de generación, que lleva William, con el tope de 75 USD) o dibujo por código, como se hizo con los props de la ronda 2. Hay que decidir el método y si entra en R-03 o se mueve a otra receipt. Mientras, AC-10 no puede pasar.
- **ES-4 — abrigo del Vigía.** Necesita cuatro colores nuevos en la paleta (`#2E3A3A`, `#4F6262`, `#667A7A`, `#7D9191`), y la paleta es de Visual. Además, el ciclo de caminar del Vigía tendría que volver a cortarse del clip (ahora se puede: los fotogramas se extraen con AVFoundation).
- **ES-105 — señal de salida.** El crítico de Estilo propone otro dibujo (marco `N6`, panel `G1`, flecha `G2`); el de Diseño la da por buena para la lectura. Decide Visual, y el cambio no debe bajar el 3:1 del marco.

## Qué se revierte

**Nada.** Las cuatro notas que bajan tienen causa identificada y se corrigen hacia delante: E7 por la cámara fraccionaria (ES-103), D5 y D7 por la luz de lectura (sección anterior) y A9 por el autor del manifiesto (AC-103). Revertir la luz de lectura reabriría DL-1, que era bloqueante.

## Métricas

| Métrica | Ronda 1 → 2 | Nota |
|---|---|---|
| M2 rejilla | 100 → 17,15 % | Regresión por ES-103; las otras 22 escenas, 100 % |
| M4 oscuridad | 94,2 → 76,6 % | Fuera del margen (±5); intencionado por DL-1 y criticado por DL-105 |
| M5 contraste de Daniel | 3,33 → 5,48 (3,54 al 50 %) | Pasa |
| M6 interactuable | 8,12 / 4,10 → siempre ≥ 3 / 4,18 reforzado | El reforzado sigue bajo el 4,5 propuesto |
| M8 / M9 parpadeo | 0,60 s / 2 transiciones por s (envolvente) | Cumple; el arnés de captura dejó de verlo (AC-102) |
| M10 deslizamiento | E 2,39, N 5,47, S 6,10 → N 0,71, E 0,63 con pie plano (1,32 en el ciclo), S 1,96 | A costa de la cadencia (MV-3) |
| M14 draw calls | 10 → 12–13 | Fuera del margen (+10 %) por partículas, niebla y viñeta; lejos de 60 |
| M15 memoria | 6,65 → 7,32 MB | En el margen; canvas de móvil medido: 18,3 MB (1 búfer) a 40,9 MB (3) |

**Desacuerdo sobre M4 que hay que fijar (William, rúbrica):** el diagnóstico de la ronda 1 propuso 85–95 % midiendo `lobby-luz.jpg` entera (93 %). El crítico de Estilo de la ronda 2 mide sólo el suelo de la sala de la referencia (el 48 % de la imagen es exterior) y obtiene 81,2 %, y propone 75–85 % para interiores. El de Diseño pide ≥ 85 %. Propuesta del orquestador: medir la referencia sólo en el interior (81 %) y fijar **78–88 %** junto con **L > 0,1 en ≤ 8 % del cuadro**, que es lo que de verdad separa «oscuro con focos» de «iluminado».

## Pendiente de las personas

| Qué | Hallazgo | Quién |
|---|---|---|
| **Velocidad de Daniel** (tabla de opciones arriba) | MV-3 | William y Mario |
| Sala de muestra por piso: método (generación o código) y si entra en R-03 | DL-107 / AC-10 | William y Mario |
| Cuatro colores nuevos para el abrigo del Vigía | ES-4 | William |
| Rango de M4 y métrica de luz alta | — | William |
| Dibujo de la señal de salida | ES-105 | William |
| Rebase sobre `main` y enmienda de ADR-002 para `sharp` en `npm test` | AC-105 | Mario |
| ¿`medicion.html` y `particulas.html` se publican en la preview? | AC-107 | Mario |
| ¿`temblorLuz` cuenta como parpadeo? | AC-108 | William y Mario |
| Siguen abiertos de la ronda 1: Ana de frente (ES-3), qué es un destello (MV-8), salida fuera de cuadro (DL-3), mancha del suelo (DL-7, ahora más visible), control visible de ajustes (AC-2), dispositivo Primario y prueba con `medicion.html` (RD-3), resolución lógica (VS-01) | — | William y Mario |

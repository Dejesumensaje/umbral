# Diagnóstico — Ronda 1 (primera imagen)

**Fecha:** 2026-12-05 · **Orquestador:** sesión de Mario, por traspaso de William ([ESTADO.md](../ESTADO.md)) · **Commit evaluado:** render `6c243ae` / `e32aaa1`, kit `9ec3ff9`

Hallazgos uno a uno, con su destino: [HALLAZGOS.md](../HALLAZGOS.md).

## Resultado

**La ronda 1 no pasa** (rúbrica §9.1): el crítico de Diseño y lectura la rechaza con dos bloqueantes sobre invariantes de AGENTS.md y AC-01.

| Crítico | Veredicto | Bloqueantes | Mayores | Menores | Notas < 8 |
|---|---|---|---|---|---|
| Estilo | aprobado con hallazgos | 0 | 13 | 6 | E1 7, E2 6, E3 6, E4 5, E5 6, E6 6, E8 6 |
| Diseño y lectura | **rechazado** | **2** | 1 | 6 | D2 5, D4 6, D5 7, D7 7 |
| Movimiento | aprobado con hallazgos | 0 | 4 | 7 | V1 5, V2 3, V3 7 |
| Rendimiento | aprobado con hallazgos | 0 | 4 | 7 | P1 4, P2 5, P3 7, P4 7, P6 6, P7 3 |
| Accesibilidad y código | aprobado con hallazgos | 0 | 6 | 10 | A2 4, A3 7, A6 6, A8 6 |

Sin nota por falta de evidencia: D6 y D8, V5–V8. No cuentan como 8.

## Los dos bloqueantes

- **DL-1 — colisiones próximas.** En las escenas oscuras ningún obstáculo a ≤ 3 tiles se separa del suelo: columnas a 1,00–1,24 y muro norte a 1,44, cuando el mínimo propuesto es 3:1. La luz de lectura alrededor de Daniel se agota a 48–56 px y el invariante pide 96 px.
- **DL-2 — salida.** El panel de la señal (14 × 10 px) da 1,38 contra el muro. Sólo pasa la flecha de 5 × 6 px, y con el muro iluminado baja a 2,62. En grises, el panel depende del verde.

Los dos confirman la cifra de `metricas.json` para muros (1,03) y desmienten la lectura optimista de la silueta: la silueta de Daniel sí pasa (3,3–9,5), lo que falla es lo que le rodea.

## Tensión que hay que resolver en la ronda 2

Estilo pide oscurecer: sombra ambiente a casi negro (ES-16) y luz cálida por debajo del 10 % del cuadro (ES-17). Diseño y lectura pide más luz a 3 tiles (DL-1). No se contradicen si se separan dos cosas:

1. **Sombra lejana**: casi negra y azulada, como la referencia.
2. **Luz mínima de lectura** alrededor de Daniel: neutra o fría, hasta 96 px, sin contar como foco cálido. Los obstáculos se separan del suelo por valor (línea de contacto, borde), no por color.

Si las dos no caben a la vez, **manda el invariante** (AGENTS.md: la oscuridad nunca oculta colisiones próximas ni la salida) y Estilo se queda con seguimiento.

## Qué se corrige en la ronda 2

| Frente | Hallazgos | Rama |
|---|---|---|
| Render: lectura | DL-1, DL-2, DL-4, DL-5, DL-6, DL-8 | `feat/R-03-camara-luz` |
| Render: luz y color | ES-15, ES-16, ES-17, ES-18, ES-19 | ídem |
| Render: parpadeo | MV-9, AC-3, AC-4, MV-11 | ídem |
| Render: ajustes y tests | AC-1, AC-5, AC-6 (test del manifiesto), AC-7, AC-9 | ídem |
| Render: nivel `baja` y efectos | RD-7; enchufar partículas y niebla | ídem |
| Render: animación de Daniel por datos | MV-4, MV-5 (lado del motor) | ídem |
| Medición | RD-1, RD-2, RD-8, RD-10 | `wip/R-03-medicion` → `feat/R-03-camara-luz` |
| Kit: Daniel | MV-1, MV-2, MV-4, MV-5, ES-6 | `visual/R-03-kit-piso-1` |
| Kit: props, tiles y amenazas | ES-1, ES-2, ES-4, ES-5, ES-7, ES-8, ES-9, ES-14; línea de contacto de DL-1 | ídem |
| Docs | Medidas del Vigía v2 y de la Sombra en `amenazas.md`; `visual-style.md` §3 (8 + 56) | ídem (hecho, `c653f44`) |

Los menores sin frente asignado quedan con destino «ronda 3» en HALLAZGOS.md.

## Qué se revierte

**Nada.** Es la primera ronda con panel: no hay regresiones ni un cambio aislado que haya empeorado una métrica. Los bloqueantes vienen de valores de luz y del tamaño de la señal, y se corrigen hacia delante.

## Qué se recalibra

| Métrica | Problema | Propuesta | Decide |
|---|---|---|---|
| **M4** proporción de oscuridad | El objetivo es 55–80 % y la referencia fijada `lobby-luz.jpg` mide 93,0 % con la misma definición. El render da 94,2 % | Objetivo de 85–95 % en la escena más oscura, medido contra la referencia del piso. Pasa a ser una métrica de parecido, no de legibilidad: la legibilidad la cubren M5, M6 y las dos nuevas de abajo | William (rúbrica) |
| **M3** distancia de histograma | Sin calcular (`null`); el método no está fijado | Sustituirla por tres medidas que el crítico de Estilo ya usó y que se entienden: RGB medio de la sombra (L < 0,05), % de píxeles cálidos (R − B > 40 y L > 0,08) y ΔE76 medio entre pisos. Umbrales: sombra con R ≤ G < B y próxima a `#0F1019`; cálidos ≤ 10 %; ΔE76 ≥ 11 entre cualquier par de pisos | William (rúbrica) |
| **M5, M6** contraste de Daniel y del interactuable | `metricas.json` mide medias de rectángulo, que mezclan figura y fondo (DL-9) | Silueta por segmentación frente a banda contigua de 2–6 px; anillo como línea frente a sus píxeles adyacentes | William (rúbrica §10) |
| **Nuevas: obstáculos y salida** | D2 y D4 son invariantes y no tienen métrica | «Peor obstáculo a ≤ 3 tiles frente a suelo contiguo ≥ 3:1» y «señal de salida completa frente al muro ≥ 3:1», también en grises | William (rúbrica) |
| **Brillo al 50 %** | Sin definir (rúbrica §10) | El crítico usó luminancia lineal × 0,5. Vale como aproximación; no sustituye a la prueba en el móvil | William y Mario |

Las propuestas no se aplican a `RUBRICA.md` en esta ronda: la rúbrica es de William. Los críticos de la ronda 2 reciben el método nuevo en su encargo y lo declaran en el informe.

## Evidencia que faltó

- Las escenas `oclusion-columna` y `grade-piso-1` no salen de `npm run capture -- --ronda 1`. Se corrige en la ronda 2.
- Ninguna captura lleva controles táctiles (D8) ni hay más piso que el 1 en el motor (D6, AC-10).
- Sólo hay un interactuable en la sala y un único fotograma del pulso de contraste reforzado.
- Vigía, Sombra y Ana no están en el motor (V6–V8).
- Nada de rendimiento vale para AC-06: falta la medición en el dispositivo Primario.

## Pendiente de las personas (no se resuelve en código)

| Qué | Hallazgo | Quién |
|---|---|---|
| Velocidad de Daniel: 80 px/s da 0,29 s por paso y los clips 0,5–0,77 s. Propuesta del crítico: 48 px/s | MV-3 | William y Mario (GDD) |
| Ana de frente: retirar la celda o enseñar parte de la cara | ES-3 | William y Mario |
| Qué cuenta como «destello» en el parpadeo | MV-8 | William y Mario (GDD) |
| Salida fuera de cuadro: marca de borde o acotar AC-01 a «cuando está en cuadro» | DL-3 | William y Mario (spec) |
| Control visible de `Reducir parpadeo` y contraste fuera de `?debug`: es interfaz, y VS-15 está sin decidir. AC-04 y AC-05 no se dan por cerrados | AC-2 | William y Mario |
| Dispositivo Primario y prueba real con `medicion.html` | RD-3 | Mario |
| `visual-style.md`: §5.1, §6, §7.2 y VS-19 siguen describiendo el muro de 48 + 16 con cara `N3` tras la corrección de §3 | — | William |
| Resolución lógica y tile (VS-01): `STATUS.md` en `main` la da por pendiente entre 320 × 180 / 16 y 640 × 360 / 32. Todo el kit y el render de R-03 están a 32 px | — | William y Mario |

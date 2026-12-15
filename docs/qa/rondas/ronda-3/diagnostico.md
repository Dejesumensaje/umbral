# Diagnóstico — Ronda 3

**Fecha:** 2026-12-06 · **Orquestador:** sesión de Mario · **Build evaluado:** render `8681388` (render `455073d`, kit `207281d`, medición `d0b658f`)

Hallazgos uno a uno, con estado y destino: [HALLAZGOS.md](../HALLAZGOS.md). Diagnósticos anteriores: [ronda 1](../ronda-1/diagnostico.md), [ronda 2](../ronda-2/diagnostico.md).

## Resultado

**La ronda 3 no pasa, pero sólo por una decisión que no es de los constructores.** El único bloqueante abierto es DL-107 (AC-10: los cinco pisos se confunden en gris porque comparten la misma sala de muestra), que espera a William y Mario desde la ronda 2. Sin él, la ronda cumpliría la regla §9.1 (cero bloqueantes). Cuatro de cinco críticos aprueban con hallazgos, y el quinto rechaza sólo por DL-107.

| Crítico | Veredicto | Bloqueantes | Mayores nuevos | Menores nuevos | Notas < 8 (Δ frente a la ronda 2) |
|---|---|---|---|---|---|
| Estilo | aprobado con hallazgos | 0 | ES-201 | 3 | E1 6 (−2), E2 7 (=), E3 7 (=), E4 7 (=), E6 7 (=), E8 7 (−1) |
| Diseño y lectura | rechazado | DL-107 (pendiente de personas) | 0 | 2 | D5 7 (+1), **D6 5** (=, DL-107), D7 7 (+2) |
| Movimiento | aprobado con hallazgos | 0 | 0 | 1 | V1 7 (+1), V2 6 (+1) |
| Rendimiento | aprobado con hallazgos | 0 | 0 | 4 | P1 7 (+1), P6 6 (=), **P7 4 (−1)** |
| Accesibilidad y código | aprobado con hallazgos | 0 | 0 | 4 | A8 7 (+1) |

Suben 13 notas y bajan 3 (E1, E8, P7). Los cuatro invariantes de lectura (D1–D4) están en 8. Los bloqueantes de la ronda 2 AC-103, ES-103 y DL-101 están corregidos.

## Lo que ha funcionado

- **La lectura por bordes.** El cambio de estrategia que pedía el diagnóstico de la ronda 2 funciona: los obstáculos a ≤ 3 tiles dan 3,17–4,50 a brillo pleno (el sillón, 5,51–6,34) con la luz de lectura reducida a un charco de 100 px. La oscuridad del cuadro pasa del 76 % al 90 %, la sombra queda al nivel de la referencia (mediana 0,0164 frente a 0,0162) y el parpadeo de emergencia vuelve a verse junto a Daniel. D7 sube de 5 a 7.
- **La rejilla.** M2 al 100 % en todas las escenas y DPR, también con la cámara en fracción.
- **El manifiesto.** Los autores son fieles y los scripts de dibujo están versionados: un crítico regeneró las 28 piezas byte a byte.
- **La medición.** Fotogramas largos y perdidos sin el temblor del vsync; `medicion.html` sobrevive a recargas y a `localStorage` bloqueado.

## Lo que sigue mal y por qué

### La línea de contacto clara (ES-201 mayor, DL-201)

Es la pieza que hizo pasar DL-101, y dos críticos la señalan por separado: es 1 px claro **fuera** del contorno `N0`, sobre el suelo, a la luminancia del anillo de selección (0,61–0,70 frente a 0,68). En gris es el mismo trazo que el anillo, así que se lee como resaltado de interfaz y compite con D3. Además sube el coste de `baja` (RD-203: se evalúa en cada píxel de suelo en las dos calidades).

Las dos propuestas no se excluyen: el canto claro pasa **dentro** del objeto, del lado que mira a Daniel, con el color más claro de la rampa de su material (ES-201), y su luminancia máxima baja a ≈ 0,45 (DL-201; el crítico calcula que todo sigue ≥ 3,04:1). Hay que comprobar que DL-101 no se reabre.

### El nivel `baja` no es una salida creíble (P7 4, RD-107, RD-203)

Con canvas de móvil la presentación es casi la mitad del coste y `baja` no la toca; el ahorro ha bajado del 17–20 % al −4–14 %. Si el Primario no llega a 55 fps, hoy no hay plan B. Esto no bloquea la ronda (no hay medición real), pero es el riesgo técnico mayor de R-03 y se resuelve con la medición de Mario en el Primario: si sobra margen, `baja` puede quedarse como está.

### El pie al sur (MV-2, MV-101) y la cadencia (MV-3)

Al sur el pie sigue patinando 1,96 px con y sin lámpara, y la cadencia es de 7,6 pasos/s (10,7 al norte). Las dos cosas dependen de la decisión de velocidad, que sigue pendiente; con las celdas actuales no hay un valor de ciclo que arregle las dos a la vez.

## Coincidencias entre críticos

| Tema | Críticos | Hallazgos |
|---|---|---|
| Línea de contacto clara | Estilo, Diseño | ES-201, DL-201 (y RD-203 por coste) |
| Rampa del veto en el umbral de cambio brusco | Movimiento, Accesibilidad | MV-201, AC-201: los dos proponen `vetoRampPerS` 0,3 |
| Método de M4 | Estilo, Diseño | Tres propuestas en tres rondas (ver abajo) |

## Qué se corrige en la ronda 4

| Frente | Hallazgos |
|---|---|
| Render: lectura | ES-201 + DL-201 (canto dentro del objeto, ≤ 0,45), DL-202 (Daniel al 50 %), DL-106 (baliza con la lámpara encendida), DL-102 (carro y fregona) |
| Render: color y luz | ES-202 (hombro del cono), ES-203 (lente emisiva), ES-204 (saturación de sombras), ES-106 (pisos 2 y 3) |
| Render: parpadeo y tests | MV-201 / AC-201 (`vetoRampPerS` 0,3, test con los límites reales), AC-202, AC-203, MV-10 (modo reducido en el arnés) |
| Render: rendimiento | RD-203 (salida temprana de la línea de contacto), RD-108 (mallas del halo); RD-107 sólo tras medir en el Primario |
| Render: cámara | MV-7 (cámara entera mientras sigue a Daniel) |
| Kit | ES-7 (canto oeste de la columna), MV-103 (reposos N y S con los pies juntos), AC-204, ES-10 (contorno único) |
| Medición | RD-201 (reparto por ablación), RD-202, RD-204 (antes de la prueba de Mario) |

Es una ronda de pulido: ningún frente cambia la arquitectura. Puede hacerse con dos constructores (render y kit + medición) y un panel reducido a Estilo y Diseño, que son los que tienen notas que dependen de la línea de contacto.

## Qué se revierte

**Nada.** Las tres notas que bajan tienen causa identificada: E1 y E8 por la línea de contacto (se corrige hacia delante, sin perder DL-101) y P7 por el coste de esa misma línea y la presentación.

## Métricas

| Métrica | Ronda 2 → 3 | Nota |
|---|---|---|
| M2 rejilla | 17,15 → 100 % | Corregido |
| M4 oscuridad | 76,6 → 89,9 % | Fuera del rango propuesto 78–88 % por 1,9 pt; dentro de los otros dos rangos propuestos |
| L > 0,1 del cuadro | 18,9 → 3,7–6,6 % | Cumple ≤ 8 % |
| M5 Daniel | 5,48 → 4,78 (3,14 al 50 %) | Baja fuera de margen (DL-202), pero cumple ≥ 3 |
| M6 reforzado | 4,18 → 8,00 | Corregido |
| M8 / M9 | 0,40 s / 2 por s (captura) | Cumple; la captura vuelve a verlo |
| M10 deslizamiento | N 0,71 · E pie plano 0,63 · S 1,96 | S fuera de objetivo |
| M11 cámara | 0,110 | Cumple |
| M13 largos | 3–13 % → 0 % (60 Hz) | Definición nueva; falla a 90/120 Hz (RD-202) |
| M14 draw calls | 12–13 → hasta 14 (piso 4) | Por las partículas que antes no se dibujaban |
| ΔE76 mínimo entre pisos | 11,8 → 11,01 | En el límite |
| Cálidos | máx. 10,1 % (piso 3) | En el límite |

**M4 hay que fijarlo ya (William, rúbrica).** Tres rondas, tres propuestas: 85–95 % (ronda 1, con la referencia entera), 78–88 % (ronda 2, con la sala principal) y ahora 82–92 % para la escena más oscura frente al interior completo del edificio y 80–85 % para las escenas con lámpara frente al suelo de la referencia (Estilo), o 78–92 % con recorte fijo (Diseño). El render está en 89,9 %, dentro de dos de las tres. Lo que separa de verdad «oscuro con focos» de «iluminado» es L > 0,1 ≤ 8 %, que cumple; propuesta: fijar el recorte de la referencia en la rúbrica y el rango 80–92 %.

## Pendiente de las personas

| Qué | Hallazgo | Quién | Bloquea |
|---|---|---|---|
| **Sala de muestra por piso: método (generación o dibujo por código) y si entra en R-03** | DL-107 / AC-10 | William y Mario | **La salida de ronda** |
| Velocidad de Daniel | MV-3 (y MV-2) | William y Mario | — |
| Medición en el dispositivo Primario con `medicion.html` | RD-3, AC-06 | Mario | AC-06 y la decisión sobre `baja` |
| Método y rango de M4; M13 a 90/120 Hz | — | William | — |
| Cuatro colores para el abrigo del Vigía | ES-4 | William | — |
| Dibujo de la señal de salida | ES-105 | William | — |
| Rebase sobre `main` (27 commits por detrás; trae un ADR-002 propio «Propuesto») | AC-105 | Mario | Abrir la PR #9 a revisión |
| Páginas de QA en producción; `temblorLuz` | AC-107, AC-108 | William y Mario | — |
| Siguen de rondas anteriores: Ana de frente (ES-3), qué es un destello (MV-8), salida fuera de cuadro (DL-3), mancha del suelo (DL-7), control visible de ajustes (AC-2), resolución lógica (VS-01) | — | William y Mario | — |

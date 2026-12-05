# Registro de generación de imágenes

Tope acordado: 75 USD. Sólo el orquestador envía trabajos. Coste estimado por imagen: ≈ 0,05 USD a 1K, ≈ 0,07 USD a 2K.

Vídeo de referencia de movimiento: `minimax/h3-max/image-to-video`, 0,05 USD por segundo (un clip de 3–4 s a 480P ≈ 0,15–0,20 USD).

| Partida | Previsto |
|---|---|
| Imágenes de exploración y referencias fijadas | ≈ 25 USD |
| Clips de movimiento (unos 60, con repeticiones) | ≈ 12 USD |
| Assets del kit y correcciones entre rondas | ≈ 20 USD |
| Reserva | ≈ 18 USD |

**Gastado (estimado):** 0,40 USD (tanda 1)

| Tanda | Frente | Modelo | Imágenes | Coste est. | Salida | Elegida / descartada |
|---|---|---|---|---|---|---|
| 1 | Identidad piso 1 — lobby A (fiel a lámina) | `google/nano-banana-2.1/edit` | 1 | 0,05 | `01a246f7-9606…` | Descartada como arquitectura (salió isométrica). Se conserva sólo como nota de calidez de luz |
| 1 | Identidad piso 1 — lobby B (oscuro, una lámpara) | ídem | 1 | 0,05 | `01a246f7-95af…` | **Elegida**: proyección correcta, contraste cálido/frío |
| 1 | Piso 1 — base sin iluminar | ídem | 1 | 0,05 | `01a246f7-9617…` | **Elegida** como referencia de albedo plano |
| 1 | Piso 2 — pasillo | ídem | 1 | 0,05 | `01a246f7-965a…872a` | Descartada (isométrica); se repite en la tanda 2 |
| 1 | Piso 2 — interior de apartamento | ídem | 1 | 0,05 | `01a246f7-9662…` | **Elegida**: atmósfera del piso 2 |
| 1 | Vigía — hoja de diseño | ídem | 1 | 0,05 | `01a246f7-9657…` | **Elegida**: silueta vertical, sin equipo táctico |
| 1 | Sombra — hoja de diseño | ídem | 1 | 0,05 | `01a246f7-966a…` | **Elegida**: forma baja, violeta con borde claro |
| 1 | Ana en azotea | ídem | 1 | 0,05 | `01a246f7-965a…8728` | Parcial: silueta y halo frío de Ana elegidos; escena descartada (isométrica) |

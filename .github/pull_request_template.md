## R-XX — Título

**Modo:** ligero (R-02…R-08) / completo (R-01, R-09) — [harness §10](../docs/harness.md#gates-de-aceptación)
**Preview:** (Netlify la enlaza automáticamente)
**Cierra la receipt:** sí / no (si no, qué falta y en qué PR)

### Alcance (checklist de 5–10 líneas)
<!-- En modo ligero, esto es el receipt. En modo completo, enlaza la spec y el receipt:
**Spec:** docs/specs/R-XX-slug.md · **Receipt:** docs/receipts/R-XX/receipt.md -->
- **Entra:**
- **Queda fuera:**
- **CU o sección del GDD:**
- **Cómo se prueba:**

### Evidencia
- [ ] CI verde (`typecheck`, `test`, `build`)
- [ ] Captura o vídeo en móvil horizontal (si afecta a la experiencia)
- [ ] Prueba manual en escritorio (si afecta a la entrada)

### Prueba humana (la otra persona, 2–5 min en la preview)
<!-- Quién, dispositivo y navegador, qué vio. Sin esta línea no se fusiona. -->
-

### Checklist
- [ ] Sólo el alcance de arriba (o se actualizó en esta PR)
- [ ] Teclado y tacto usan los mismos comandos
- [ ] Valores de juego en `content/balance/`; textos en `content/`
- [ ] Assets nuevos en `assets/manifest.json`
- [ ] Texto visible revisado con `anti-slop-game`
- [ ] Sin dependencias nuevas fuera de un ADR aceptado
- [ ] `docs/STATUS.md` actualizado si la receipt cambia de estado
- [ ] Modo completo: receipt verificado por alguien distinto del autor (G3)

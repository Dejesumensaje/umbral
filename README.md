# Umbral

Survival horror 2D de exploración y puzles ambientales para navegador. Móvil en horizontal primero, teclado en escritorio. Partida completa de 25–35 minutos.

TypeScript · Vite · PixiJS · Vitest · Netlify. Construido con Claude Fable 5.2 siguiendo Spec-Driven Development.

Siete años después de un apagón, Daniel Reyes regresa a Umbral, el complejo de apartamentos donde desapareció su hermana Ana. Cinco pisos, cinco palabras, una puerta.

## Documentación

| Documento | Contenido |
|---|---|
| [docs/harness.md](docs/harness.md) | Proceso SDD, roles, arquitectura, gates y backlog |
| [docs/design/gdd.md](docs/design/gdd.md) | Diseño jugable (fuente de verdad) |
| [docs/design/narrative.md](docs/design/narrative.md) | Historia, personajes y finales |
| [docs/PLAN.md](docs/PLAN.md) | Plan de trabajo de Mario y William: asignación, ramas y orden |
| [docs/STATUS.md](docs/STATUS.md) | Estado de cada receipt |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Ramas, commits, PR y receipts |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes de IA |

## Ejecutar

Requiere Node 24 (`.nvmrc`).

```sh
npm install
npm run dev        # desarrollo
npm run build      # dist/
npm run preview    # sirve dist/
npm test           # Vitest
npm run typecheck  # proyecto + núcleo (src/Game sin DOM ni Pixi)
```

> Scaffold puente: sustituible por `feat/R-01-base`.

@AGENTS.md

## Notas para Claude Code

- Para trabajo por rol, delega en los subagentes `visual`, `desarrollo` o `qa` (`.claude/agents/`). La verificación la hace siempre alguien distinto de quien implementó: en modo ligero, la otra persona prueba la preview (el subagente `qa` es opcional); en modo completo (R-01, R-09), un agente `qa` distinto completa el receipt.
- Si gstack está disponible: `/review` antes de abrir PR, `/qa <url-preview>` para verificar la preview de Netlify.
- No hagas commit ni push sin que te lo pidan.
- Al empezar una sesión sin tarea concreta, al terminar una tarea o cuando algo se bloquee, consulta al subagente `project-manager` («¿con qué sigo?», «estado», «desbloquear …») antes de abrir rama nueva.

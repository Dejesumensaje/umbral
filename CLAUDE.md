@AGENTS.md

## Notas para Claude Code

- Para trabajo por rol, delega en los subagentes `visual`, `desarrollo` o `qa` (`.claude/agents/`). La verificación de un receipt la hace siempre un agente distinto del que implementó.
- Si gstack está disponible: `/review` antes de abrir PR, `/qa <url-preview>` para verificar la preview de Netlify.
- No hagas commit ni push sin que te lo pidan.

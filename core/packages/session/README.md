# @pelayo2010/session

Propietario semántico del dominio **Session**: el agregado raíz
`UniversalSession` (sesión de actividad, con métricas, eventos e insights).

No confundir con `CoreSession` (credencial de autenticación), cuyo propietario
es `@pelayo2010/authentication`.

Estado: **implementado (Nivel 7)**. Migrado desde Nokai Project
(`src/core/session/sessionModel.ts`, `sessionRepositoryPort.ts`) — ver
`core/docs/IMPLEMENTATION_SESSION_V1.md`. Sólo tipos: emisión JS nula.

- Exports públicos: `src/index.ts`
- Tests: `tests/`

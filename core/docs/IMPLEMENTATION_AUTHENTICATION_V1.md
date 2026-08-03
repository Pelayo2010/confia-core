# Implementación — Nivel 4 · `@pelayo2010/authentication`

> **Rango normativo:** Informe de implementación (no normativo) · **Estado:** Vigente · **Fecha:** 2026-07-27 · **Registro:** `DOCUMENT_REGISTRY.md`

Alcance: exclusivamente `core/packages/authentication`. No se ha tocado ningún
otro paquete, ADR, índice ni baseline.

## 1. Origen y trazabilidad

Origen canónico: **Nokai Project** (`104f5401-…`), lectura de solo lectura
autorizada por ADR-006 y documentada en `SOURCE_READ_N1_NOKAI_PROJECT.md`.
Fichero fuente único del dominio Authentication:
`src/core/identity/identityPort.ts` (60 líneas, sólo contratos).

| Elemento migrado | Origen (fichero · líneas) | Clasificación | Destino |
|---|---|---|---|
| `CoreSession` | `identityPort.ts` L20-25 | Entidad (sesión de autenticación) | `src/session.ts` |
| `AccessToken` | `identityPort.ts` L23 (`accessToken`) | Value object (credencial opaca) | `src/session.ts` |
| `SessionExpiry` | `identityPort.ts` L24 (`expiresAt`) | Value object | `src/session.ts` |
| `AuthenticationStatus` | derivado de `CoreSession \| null` (L32, L34) | Tipo estructural | `src/session.ts` |
| `EmailPasswordCredentials` | `identityPort.ts` L43-44 (`signIn`/`signUp`) | Value object | `src/credentials.ts` |
| `AuthIdentifier`, `AuthSecret` | ídem | Value object | `src/credentials.ts` |
| `SignUpMetadata` | `identityPort.ts` L37-39 | Value object | `src/credentials.ts` |
| `SignUpRequest` | `identityPort.ts` L44 (agrupación de parámetros) | Value object | `src/credentials.ts` |
| `AuthenticationErrorCode` / `AuthenticationError` | `identityPort.ts` L43-44 (`{ error: Error \| null }`) normalizado | Tipo estructural de error (ADR-004) | `src/errors.ts` |
| `CoreAuthenticationPort` | `identityPort.ts` L42-46 | Enlace de puerto (fija genérico) | `src/authentication-port.ts` |
| `SignUpPort` | `identityPort.ts` L44 | Enlace de puerto | `src/authentication-port.ts` |
| `SessionObserverPort` | `identityPort.ts` L32-34 (`getSession`, `onIdentityChange`) | Enlace de puerto | `src/authentication-port.ts` |

**No migrado por pertenecer a otro propietario semántico:** `CoreIdentity`,
`IdentityPort` (→ `identity`, ya implementados); `CoreRole`,
`AuthorizationPort` (→ `authorization`); `UniversalSession` y sus VOs
(→ `session`); adapters Supabase de `verticals/nokai` (→ `adapters`);
`framework/errors.ts` (jerarquía de excepciones, incompatible con ADR-004).

**Servicios de dominio y políticas:** el origen **no contiene ninguno** para
Authentication. `identityPort.ts` es un fichero exclusivamente de contratos:
la lógica de sesión vive en `useAuth` (React, host) y en los adapters de
Supabase, ambos fuera del Core por la regla de dependencia del origen
(`src/core/index.ts` L1-10). Por tanto este paquete no emite runtime alguno.

## 2. Resolución de la incidencia I-01 (`IMPLEMENTATION_IDENTITY_V1.md`)

**Decisión: `CoreSession` pertenece a `authentication`. I-01 queda CERRADA.**

Evidencia del origen, concluyente:

1. **Forma del modelo.** `identityPort.ts` L20-25: `CoreSession` está compuesta
   por `identity`, `accessToken` y `expiresAt`, con el comentario literal
   *«Sesión activa. El token es opaco para el Core.»* Es una credencial
   temporal de acceso: vocabulario de autenticación, no de dominio de sesión.
2. **Contraste con el paquete `session`.** El modelo homónimo del dominio
   `session` es `UniversalSession` en `src/core/session/sessionModel.ts` L55-70,
   rotulado en el origen como *aggregate root* con `engine`, `model`,
   `sport_id`, `user_id`: sesión de entrenamiento. No comparte ningún campo con
   `CoreSession`.
3. **Ausencia de acoplamiento cruzado.** Búsqueda del símbolo `CoreSession` en
   todo `src/core/**`: 7 coincidencias en 3 ficheros, y las únicas reales están
   en `identity/identityPort.ts`. Ninguna aparición en `src/core/session/**`.
   El módulo `session` del origen desconoce por completo `CoreSession`.
4. **Vecindad de declaración.** `CoreSession` se declara inmediatamente antes
   de `AuthenticationPort` y es el tipo de retorno de `getSession()` y el
   argumento de `onIdentityChange()`, ambas operaciones de ciclo de vida de
   autenticación.

Conclusión: la evidencia es suficiente y unívoca; no procede abrir una ADR
nueva. `CoreSession` se implementa aquí, referenciando la identidad mediante
`IdentityRef` de `@pelayo2010/identity` (arista descendente permitida por ADR-003)
en lugar de duplicar `CoreIdentity`.

## 3. Símbolos exportados (16, todos `export type`)

`CoreSession`, `AccessToken`, `SessionExpiry`, `AuthenticationStatus`,
`AuthIdentifier`, `AuthSecret`, `EmailPasswordCredentials`, `SignUpMetadata`,
`SignUpRequest`, `AuthenticationError`, `AuthenticationErrorCode`,
`CoreAuthenticationPort`, `SignUpPort`, `SessionObserverPort`.

(14 símbolos nombrados en 4 módulos internos: `session.ts`, `credentials.ts`,
`errors.ts`, `authentication-port.ts`.)

## 4. Verificaciones

| Verificación | Comando | Resultado |
|---|---|---|
| Typecheck incremental | `tsc -b packages/authentication --force` | **exit 0**, sin diagnósticos |
| Lint | `eslint packages/authentication` | **exit 0**, sin avisos |
| Emisión JS | inspección de `dist/*.js` | los **5** ficheros emiten únicamente `export {};` — cero runtime |
| Imports | inspección de todos los `import` de `src/**` | 4 imports, todos `import type`: `@pelayo2010/types` (×3), `@pelayo2010/ports` (×1), `@pelayo2010/identity` (×1) y relativos internos |

Confirmaciones expresas:

- **Cero imports externos.** Ninguna dependencia de npm, React, Supabase, DOM.
- **Sólo dependencias permitidas:** `@pelayo2010/types`, `@pelayo2010/ports`,
  `@pelayo2010/identity`, siempre por `import type`.
- **Sin ciclos:** las aristas son estrictamente descendentes
  `authentication → identity → ports → types`; ningún paquete de nivel inferior
  importa `authentication`.
- **Ningún modelo de otro dominio:** no hay `CoreIdentity`, `CoreRole`,
  `UniversalSession`, DTOs ni contratos compartidos.
- **Emisión:** todos los ficheros son exclusivamente de tipos y emiten
  `export {};`. No existe ningún fichero con emisión distinta, por lo que no
  procede justificación adicional.

## 5. Incidencias

- **I-01 (heredada) — CERRADA** en §2: `CoreSession` → `authentication`.
- **I-04 — Divergencia de firma entre origen y `@pelayo2010/ports`.** El origen
  declara `signIn(email, password): Promise<{ error: Error | null }>`; el puerto
  del Nivel 2 declara `signIn(credentials): PortResult<TSession>`. La
  divergencia es deliberada y exigida por ADR-004 (`Result<T, CoreError>`); se
  registra para que el adapter de Nokai la absorba en su capa. No es
  contradicción con ningún ADR.
- **I-05 — `signUp` y `onIdentityChange` no están en `AuthenticationPort`.** El
  puerto del Nivel 2 no los recoge. En lugar de modificar `@pelayo2010/ports`
  (fuera del alcance de este nivel), se declaran aquí como enlaces
  complementarios `SignUpPort` y `SessionObserverPort`. Si se decide
  consolidarlos en `ports`, procede una ADR aditiva.
- **I-02 / I-03 (heredadas):** resolución de especificadores internos por
  *project reference* + `paths`, y `vitest` no instalado en el workspace.

Ninguna incidencia constituye contradicción con un ADR aceptado; no se ha
detenido la implementación.

## 6. Conformidad con ADR-001 … ADR-007

- **ADR-001:** no se crea ni se anticipa `@pelayo2010/contracts`; sin DTOs.
- **ADR-002:** cero validación runtime y cero dependencias de runtime; la
  validación de credenciales queda para `adapters`.
- **ADR-003:** `authentication` es propietario único de `CoreSession` y del
  vocabulario de credenciales; sólo aristas descendentes hacia `identity`.
- **ADR-004:** los errores se expresan como `CoreErrorOf<…>` sobre
  `Result`/`PortResult`; no se migra ninguna jerarquía de excepciones.
- **ADR-005:** nada se ha elevado a `types`; el paquete no añade primitivos.
- **ADR-006:** toda la evidencia procede de la lectura de solo lectura del
  origen canónico N-1, citada con fichero y líneas.
- **ADR-007:** sin `dependencies` declaradas; versión `0.0.0` en lockstep
  Fase 0, nombre por paquete (`@pelayo2010/authentication`).
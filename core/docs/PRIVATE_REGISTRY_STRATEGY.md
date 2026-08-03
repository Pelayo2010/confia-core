# PRIVATE_REGISTRY_STRATEGY.md — Estrategia de registro privado de ConfÍA Core (B-4)

> **Rango normativo:** Normativo de proceso · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-28
- **Bloqueo cubierto:** **B-4** de `PACKAGING_RELEASE_READINESS_V1.md`
- **Pregunta pendiente de ADR-007 que responde:** la número 2 («¿qué registro privado se usará?»)
- **Alcance:** fijar por escrito la estrategia de registro. **No** publica, **no** crea
  credenciales, **no** cambia versiones (siguen en `0.0.0`), **no** toca código.

---

## 1. Restricción heredada

ADR-007 difirió el registro al momento del disparador «porque hoy no hay evidencia que lo
determine y elegirlo sería una hipótesis sin respaldo». Esta estrategia **no contradice**
esa decisión: no nombra un proveedor concreto como obligatorio, sino que fija los
**criterios, el orden de preferencia y el procedimiento** de elección. La instancia
concreta se materializa al activarse el disparador, exactamente como ADR-007 previó.

## 2. Criterios de aceptación de un registro

| ID | Criterio | Motivo |
| --- | --- | --- |
| C-1 | Soporte de scope privado `@pelayo2010/*` con `access=restricted` | `.npmrc` y `.changeset/config.json` ya fijan `access=restricted` |
| C-2 | Publicación de 18 paquetes en una sola release lockstep | ADR-007 Fase 1 |
| C-3 | Control de acceso por equipo/token con permisos de solo lectura para consumidores | Los consumidores no deben poder publicar |
| C-4 | Inmutabilidad de versiones publicadas | Un `0.1.0` no puede reescribirse |
| C-5 | Compatibilidad con el cliente npm estándar sin herramientas propietarias | El pipeline usa `npm pack` / `changeset publish` |
| C-6 | Nada obliga a publicar el nombre `@pelayo2010/core` | ADR-007 §2: abstención sobre ese nombre |

## 3. Orden de preferencia decidido

| Prioridad | Opción | Justificación | Coste de cambio |
| --- | --- | --- | --- |
| **1** | **Registro privado del proveedor donde ya vive el código fuente** (paquetes privados del alojador del repositorio) | Cumple C-1…C-6 sin infraestructura nueva; la identidad y los equipos ya existen; el token de CI es el mismo del repositorio | Bajo |
| 2 | Registro privado de npm bajo la organización `@pelayo2010` | Cumple C-1…C-6; requiere plan de pago y gestión de organización aparte | Medio |
| 3 | Registro autoalojado (Verdaccio u homólogo) | Cumple C-1…C-6 pero añade operación, copias de seguridad y disponibilidad propias | Alto |
| — | Registro público | **Descartado**. Incompatible con `access=restricted` y con `"private": true` de la Fase 0 | — |

**Estrategia elegida:** opción 1 como preferencia por defecto, con 2 y 3 como reservas
declaradas. La elección es **reversible**: como el `exports` publicado y el nombre de los
paquetes no dependen del registro, migrar de registro no altera ningún artefacto.

## 4. Procedimiento de activación (no se ejecuta hoy)

Al activarse el disparador de la Fase 1 de ADR-007, y sólo entonces:

1. Se emite el acta de disparador nombrando al consumidor que necesita el paquete.
2. Se instancia el registro según §3 y se registra su URL en este documento.
3. Se retira `"private": true` de los 18 `package.json` **en el mismo commit**.
4. Se fija la versión `0.1.0` en lockstep vía changesets (`fixed: [["@pelayo2010/*"]]`).
5. Se publica con `changeset publish` y `access=restricted`.

Ninguno de los cinco pasos se ha ejecutado. Los 18 paquetes siguen en `0.0.0` y con
`"private": true`.

## 5. Estado de B-4

**Cerrado documentalmente.** La estrategia de registro está escrita, justificada y
ordenada por preferencia, con procedimiento de activación y criterios de aceptación. B-4
deja de ser un hueco de decisión.

Lo que **no** cierra: la instanciación del registro y sus credenciales, que ADR-007 sitúa
en el momento del disparador.

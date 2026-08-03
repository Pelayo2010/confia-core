# CORE_BOOTSTRAP_PLAN.md — ConfÍA Core

> **Rango normativo:** Histórico de sprint (no normativo; §2, §4-§5 y §8 derogados por `docs/ARCHITECTURE_BASELINE_V1.md` y por ADR-003/ADR-007) · **Estado:** Congelado · **Registro:** `docs/DOCUMENT_REGISTRY.md`

Documento de arranque del repositorio **ConfÍA Core**, hogar definitivo del Core
técnico de ConfÍA Platform. Este sprint crea sólo el contenedor: no se copia
código, no se migran módulos, no se rediseña nada.

## 1. Arquitectura física del repositorio

```text
core/
├── package.json            # raíz privada del workspace (@pelayo2010/core-workspace)
├── tsconfig.base.json      # opciones TS compartidas
├── tsconfig.json           # project references (build incremental)
├── .npmrc                  # publicación restringida por defecto
├── docs/                   # documentación transversal del Core
├── CORE_BOOTSTRAP_PLAN.md
└── packages/
    ├── kernel/
    ├── runtime/
    ├── config/
    ├── event-bus/
    ├── metrics/
    ├── observability/
    ├── identity/
    ├── authentication/
    ├── authorization/
    ├── relationship-authorization/
    ├── session/
    ├── vision/
    ├── notifications/
    ├── storage/
    ├── realtime/
    ├── ports/
    └── adapters/
```

Cada paquete tiene la misma forma:

```text
packages/<nombre>/
├── package.json     # @pelayo2010/<nombre>, exports públicos
├── tsconfig.json    # extiende tsconfig.base.json
├── README.md
├── src/index.ts     # única superficie pública (hoy vacía)
└── tests/
```

## 2. Organización de paquetes

| Capa | Paquetes | Rol |
| --- | --- | --- |
| Núcleo | `kernel`, `runtime`, `config` | arranque, ciclo de vida, configuración |
| Infra transversal | `event-bus`, `metrics`, `observability` | mensajería y telemetría |
| Identidad y acceso | `identity`, `authentication`, `authorization`, `relationship-authorization`, `session` | quién es, qué puede, en qué contexto |
| Capacidades | `vision`, `notifications`, `storage`, `realtime` | servicios del Core |
| Frontera | `ports`, `adapters` | contratos y sus implementaciones externas |

Reglas de dependencia (a respetar en la migración, no a rediseñar):
`adapters → ports → capacidades → identidad → infra → núcleo`. Nunca al revés.
`ports` no depende de tecnología concreta; `adapters` es el único que la conoce.

## 3. Exports públicos

- Único punto de entrada por paquete: `src/index.ts` mediante el campo `exports`.
- Prohibido el deep import (`@pelayo2010/kernel/src/...`) desde verticales.
- Todo lo que no esté re-exportado en `index.ts` es interno y puede cambiar.

## 4. Estrategia de versionado

- SemVer estricto por paquete.
- Arranque en `0.0.0`; la primera migración completa publica `0.1.0`.
- `1.0.0` sólo cuando todas las verticales consuman el Core en producción.
- Versionado independiente por paquete, con release conjunta por lotes.
- Cambio de contrato en `ports` implica major en `ports` y en cada paquete afectado.

## 5. Estrategia de publicación

- Registro privado (scope `@pelayo2010`, `access=restricted`).
- Pipeline: `typecheck` → `lint` → `test` → `build` → `publish`.
- Publicación sólo desde `main` con tag; nada de publicaciones manuales locales.
- Canal `next` (prerelease `-rc.N`) para validar una migración antes de estable.

## 6. Cómo consumirán el Core las verticales

Nokai, Bipolar Tracking, PetMindAI, Aurum, BoltQI y futuras verticales:

1. Instalan los paquetes que necesiten: `@pelayo2010/kernel`, `@pelayo2010/authorization`, etc.
2. Importan sólo desde la raíz del paquete.
3. Inyectan sus implementaciones concretas a través de `@pelayo2010/ports`.
4. No hacen fork ni parchean el Core: toda necesidad nueva entra como cambio
   versionado en el Core.

Alternativa transitoria durante la migración: consumo por `workspace:*` o link
local, antes de que exista publicación estable.

## 7. Plan de migración desde Nokai

El Core ya está extraído, desacoplado, documentado y validado en Nokai. La
migración es **traslado literal**, no reescritura.

1. Congelar el Core dentro de Nokai (sin cambios durante el traslado).
2. Copiar cada módulo a su paquete conservando estructura interna y contratos.
3. Trasladar sus tests tal cual y verificar que pasan sin modificación.
4. Trasladar su documentación al `README.md` del paquete y a `docs/`.
5. Publicar prerelease del lote.
6. En Nokai, sustituir el módulo local por el paquete publicado.
7. Verificar Nokai en verde y eliminar el módulo local.
8. Repetir con el siguiente lote.

Regla de cierre por paquete: mismo código, mismos tests, mismo comportamiento.

## 8. Orden recomendado de migración

1. `ports` (contratos primero: fijan la frontera)
2. `kernel`
3. `config`
4. `runtime`
5. `event-bus`
6. `observability`
7. `metrics`
8. `identity`
9. `authentication`
10. `authorization`
11. `relationship-authorization`
12. `session`
13. `storage`
14. `notifications`
15. `realtime`
16. `vision`
17. `adapters` (al final: dependen de todo lo anterior)

Verticales, después del Core: Nokai (referencia) → Bipolar Tracking → PetMindAI
→ Aurum → BoltQI.

## 9. Riesgos

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Tentación de "mejorar" al copiar | Divergencia con lo validado | Traslado literal; refactor en sprints posteriores |
| Deriva entre Nokai y ConfÍA Core durante el traslado | Doble fuente de verdad | Congelar el Core en Nokai hasta cerrar el lote |
| Dependencias circulares al separar paquetes | Build irresoluble | Respetar la dirección de dependencias de la sección 2 |
| Fuga de detalle técnico a `ports` | Rompe la portabilidad | Sólo `adapters` conoce tecnología concreta |
| Deep imports desde verticales | Acoplamiento a internos | `exports` cerrado y revisión en PR |
| Versionado descoordinado | Combinaciones incompatibles | Release por lotes con changelog común |
| Tests acoplados al entorno de Nokai | Falsos rojos tras migrar | Aislar fixtures antes de mover el módulo |

## 10. Definición de hecho de este sprint

Existe la estructura oficial de ConfÍA Core, configurada y vacía, lista para
recibir el Core ya construido. Nokai, Bipolar Tracking y PetMindAI permanecen
intactos. La migración no ha comenzado.

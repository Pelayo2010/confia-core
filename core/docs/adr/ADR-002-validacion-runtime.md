# ADR-002 — ¿Se adopta validación runtime (Zod u otra) en el Core?

- **Identificador:** ADR-002
- **Estado:** **Aceptado** (alternativa E: validación obligatoria en frontera, elección de librería diferida con disparador objetivo)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-002.md`](../ADR_DECISION_REPORT_ADR-002.md)
- **Origen:** `CORE_PACKAGE_ARCHITECTURE.md` §8, decisión D-02
- **Fecha de apertura:** 2026-07-27

## Contexto

Hoy el Core no tiene ninguna dependencia externa. Los tipos de TypeScript se
borran en compilación, por lo que ningún dato entrante queda validado en runtime.
La arquitectura sólo contempla una concesión posible: un validador dentro de
`contracts`.

## Problema

No está decidido si el Core valida datos en runtime, con qué librería, y en qué
capa se ejecuta esa validación.

## Alternativas posibles

### A. Adoptar Zod (o similar) en `contracts`
- **Ventajas:** una fuente de verdad (esquema → tipo inferido); validación en la
  frontera exacta; ecosistema maduro.
- **Desventajas:** primera dependencia externa del Core; peso en el bundle;
  acopla el versionado del Core al de la librería.

### B. Validación runtime sin librería (guards escritos a mano)
- **Ventajas:** cero dependencias; control total; superficie mínima.
- **Desventajas:** código repetitivo y propenso a desincronizarse del tipo;
  mensajes de error pobres; coste de mantenimiento creciente.

### C. Sin validación en el Core; responsabilidad de `adapters`
- **Ventajas:** Core puro; cada adaptador valida con la herramienta de su tecnología.
- **Desventajas:** validación duplicada e inconsistente; el Core confía en datos
  no verificados; difícil de auditar.

### D. Validación opcional por inyección (puerto `ValidatorPort`)
- **Ventajas:** el Core define la necesidad, no la implementación; sigue sin dependencias.
- **Desventajas:** indirección adicional; pierde la inferencia esquema→tipo.

### E. (Añadida en el análisis de resolución) Política de validación en frontera con elección de mecanismo diferida

Combinación disciplinada de C y B, con reserva normativa al estilo de ADR-001:

1. **Política de dependencias:** los niveles 1 y 2 del grafo (`types`, `ports` y
   el futuro `contracts`) mantienen **cero dependencias externas de runtime**.
2. **Obligación de validar:** todo dato que entra al Core desde fuera del
   proceso (red, almacenamiento, entrada de usuario, terceros) **debe validarse
   en la frontera** antes de convertirse en un tipo del Core. Ningún paquete
   interno puede asumir datos validados por confianza implícita.
3. **Lugar de ejecución:** hoy esa frontera sólo puede ser `adapters` (y
   `contracts` cuando ADR-001 dispare su creación). Nunca `types`.
4. **Forma del fallo:** un fallo de validación se representa con el
   `CoreError` serializable aceptado en ADR-004; no se propaga la forma de error
   de ninguna librería concreta al interior del Core.
5. **Elección de librería diferida:** la adopción de Zod u otra librería queda
   **reservada** y se decide en el momento en que exista la primera frontera
   real de datos documentada, con medición en el runtime objetivo (Worker/edge).
   Hasta entonces no se añade ninguna dependencia.
6. **Prohibición explícita:** mientras no exista esa decisión, no se introduce
   validación ad hoc duplicada en varios adaptadores para el mismo dato ni se
   suben guards a `types`/`ports`.

- **Ventajas:** decide lo decidible hoy (política, obligación, lugar y forma del
  error) sin inventario de origen; preserva `types` como hoja pura; evita atarse
  a una librería antes de conocer los datos reales y el coste en edge; deja el
  criterio de elección objetivo y trazable.
- **Desventajas:** no resuelve todavía la ergonomía esquema→tipo; exige revisar
  esta ADR (por sustitución) cuando se dispare la elección de mecanismo.

## Riesgos

- Adoptar una librería y quedar atado a sus breaking changes.
- No adoptar ninguna y descubrir corrupción de datos tarde, en producción.
- Divergencia entre el tipo declarado y la validación real.

## Impacto sobre el Core

Rompe o mantiene la regla de "cero dependencias externas". Afecta al tamaño del
build, a la política de publicación y a la definición de `types` como hoja pura.

## Paquetes afectados

`contracts` (si se crea), `ports`, `config`, `adapters`, y todos los paquetes con
entrada de datos externa.

## Dependencias implicadas

- Depende de **ADR-001**: sin `contracts`, el hogar del validador queda indefinido.
- Condiciona **ADR-004**: los errores de validación son un tipo de error del Core.

## Preguntas pendientes

1. ¿Existen requisitos de tamaño de bundle o de ejecución en edge/Worker?
2. ¿Nokai ya usa una librería de validación que convenga mantener por continuidad?
3. ¿La validación debe producir errores tipados y traducibles?

## Criterios necesarios para decidir

- Política explícita sobre dependencias externas en el Core.
- Inventario de qué usa hoy el origen (Nokai) — bloqueado por ADR-006.
- Medición del coste en el runtime objetivo.

## Decisión

Se acepta la **alternativa E**. Se descartan:

- **A** — adoptar Zod hoy: no hay ninguna frontera real que validar, `contracts`
  no existe (ADR-001, diferido) y la medición en el runtime objetivo no se ha
  hecho. Sería una dependencia externa sin caso de uso verificable.
- **B** — guards a mano como política permanente: coste de mantenimiento
  creciente y desincronización con los tipos; se admite sólo como táctica
  puntual dentro de un adaptador, nunca como norma del Core.
- **C** — sin validación en el Core: se retiene su parte válida (la validación
  ocurre en `adapters`) pero se corrige su defecto: la validación pasa a ser
  **obligatoria y auditable**, no discrecional de cada adaptador.
- **D** — `ValidatorPort` inyectado: indirección sin beneficio hoy, con pérdida
  de la inferencia esquema→tipo y un puerto sin implementación real.

### Alcance recortado de esta aceptación

Queda **fuera** de lo aceptado y se decidirá por ADR de sustitución:

- La librería concreta de validación y su versión.
- El catálogo de códigos de error de validación (depende de ADR-001 y del
  inventario de origen).
- La ergonomía esquema→tipo dentro de `contracts` cuando ese paquete exista.

### Disparador de revisión (objetivo y verificable)

Esta ADR debe sustituirse por una nueva cuando se documente la **primera
frontera de datos real** del Core (productor y consumidor identificados), que es
el mismo disparador que crea `@pelayo2010/contracts` según ADR-001. En ese momento
se decide el mecanismo con datos y medición.

## Consecuencias

- El Core mantiene **cero dependencias externas de runtime** hasta nueva ADR.
- `types` sigue siendo hoja pura y sin runtime (coherente con ADR-004 y ADR-005).
- Todo adaptador migrado en el futuro deberá citar esta ADR y demostrar dónde
  valida su entrada.
- No se genera código, paquete ni dependencia con esta aceptación.

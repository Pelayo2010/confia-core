# ADR-XXX — <Título de la decisión en forma de pregunta>

- **Identificador:** ADR-XXX
- **Estado:** **Propuesto** | Aceptado | Rechazado | Sustituido
- **Fecha de creación:** AAAA-MM-DD
- **Fecha de resolución:** — (se rellena al aceptar)
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Decisión de origen:** D-XX o referencia al documento que la plantea
- **Disparador aplicable:** T-1…T-8 de `ADR_INDEX.md` §5.1
- **Depende de:** ADR-… (o «ninguna»)
- **Bloquea a:** ADR-… (o «ninguna»)

## 1. Contexto

Hechos verificables que hacen necesaria la decisión. Sin opiniones ni propuestas.
Cada afirmación debe poder comprobarse en el repositorio o en un documento citado.

## 2. Problema

Una sola pregunta cerrada.

## 3. Alternativas consideradas

| # | Alternativa | Ventajas | Inconvenientes | Riesgo |
| --- | --- | --- | --- | --- |
| A | | | | |
| B | | | | |

Mínimo dos alternativas reales, incluida siempre «no hacer nada / diferir».

## 4. Criterios de evaluación

Lista de criterios objetivos aplicados a todas las alternativas por igual.

## 5. Decisión

Alternativa elegida y redacción normativa: qué queda permitido, qué queda
prohibido y desde cuándo.

## 6. Consecuencias

- Sobre el grafo de dependencias.
- Sobre el inventario de paquetes.
- Sobre otras ADR (desbloqueos, recortes de alcance).
- Sobre los criterios de Freeze (F-xx).

## 7. Condiciones de reapertura

Hecho objetivo y verificable que obligaría a sustituir esta ADR.

## 8. Verificación

Cómo se comprueba mecánicamente que la decisión se está respetando
(`tsc -b`, inspección de `package.json`, regla de lint, revisión documental).

---

Al aceptar: actualizar `ADR_INDEX.md` (§1, §3, §6), `ARCHITECTURE_BASELINE_V1.md`
y crear `ADR_DECISION_REPORT_ADR-XXX.md`. Una ADR aceptada no se edita: se sustituye.
# EXTERNAL_CONSUMER_REFERENCE.md — Consumidor externo de referencia de ConfÍA Core (B-3)

> **Rango normativo:** Normativo de proceso · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-28
- **Bloqueo cubierto:** **B-3** de `PACKAGING_RELEASE_READINESS_V1.md`
- **Alcance:** nominar por escrito el consumidor externo **de referencia** usado para
  validar la distribución de los 18 paquetes. No modifica código, ni APIs, ni versiones,
  ni publica nada.

---

## 1. Distinción imprescindible

ADR-007 usa el término «consumidor externo» en dos sentidos que este sprint separa de
forma explícita, porque confundirlos activaría por error la Fase 1:

| Concepto | Definición | Efecto |
| --- | --- | --- |
| **Consumidor externo de referencia** (este documento) | Proyecto fuera del workspace del Core que instala los tarballs para **verificar** que la distribución resuelve tipos y runtime | Cierra **B-3**. **No** dispara la Fase 1 |
| **Consumidor externo nominado como disparador** (ADR-007 §1, Fase 0) | Proyecto que **necesita** el Core como paquete instalable para operar en producción | Dispararía la Fase 1 y habilitaría la publicación |

**Este documento nomina únicamente un consumidor de referencia.** El disparador de la
Fase 1 **no** se activa: sigue sin existir ningún proyecto que necesite el Core como
paquete instalable, y por tanto la publicación sigue prohibida por ADR-007.

## 2. Consumidor externo de referencia nominado

| Campo | Valor |
| --- | --- |
| **Nombre** | `confia-core-consumer-bank` |
| **Naturaleza** | Proyecto Node/TypeScript limpio, fuera del workspace `core/`, sin `node_modules` compartidos, sin `paths` ni `references` al Core |
| **Fuente de los paquetes** | Los 18 tarballs producidos por `npm pack` (no enlaces de workspace) |
| **Propósito** | Verificación de resolución de módulos, de tipos y de runtime del artefacto publicable |
| **Nominado por** | Propietario de la arquitectura de ConfÍA Core |
| **Fecha de nominación** | 2026-07-28 |
| **Evidencia de ejecución** | `PACKAGING_APPLY_REPORT.md` §3-§4 (0 TS2307, 0 errores TS con `skipLibCheck: false`, `RUNTIME_OK`) |

### 2.1 Contrato de verificación que debe cumplir

1. Instalar los 18 tarballs por ruta de fichero, nunca por registro ni por workspace.
2. `tsc --noEmit` con `skipLibCheck: false`: **0** errores, en particular **0 TS2307**.
3. Importar al menos un símbolo por paquete desde el especificador público
   (`@pelayo2010/<pkg>`), nunca por subpath ni por `dist/` explícito.
4. Ejecutar el artefacto emitido en Node ≥ 20 con `"type": "module"` y obtener salida
   correcta (`RUNTIME_OK`).
5. No requerir ninguna dependencia npm externa: el Core no tiene dependencias de runtime.

### 2.2 Consumidores previstos, aún no nominados como disparador

`CORE_CLOSURE.md` L112-114 nombra PetMindAI, NOKAI y VoltQA como consumidores previstos.
Ninguno de los tres está activo hoy sobre este repositorio ni ha solicitado el Core como
paquete instalable. Permanecen fuera de este documento hasta que exista una petición
escrita; ese día se emitirá el acta de disparador y se abrirá la Fase 1.

## 3. Estado de B-3

**Cerrado documentalmente.** El consumidor externo de referencia queda nombrado por
escrito, con contrato de verificación y evidencia de ejecución. B-3 deja de bloquear el
empaquetado y deja de figurar como pendiente de redacción.

Lo que **no** cierra: el disparador de la Fase 1 de ADR-007. La publicación sigue
prohibida.

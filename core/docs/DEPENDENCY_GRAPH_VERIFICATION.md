# DEPENDENCY_GRAPH_VERIFICATION.md — Verificación mecánica del grafo de dependencias

> **Rango normativo:** Verificación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha de ejecución:** 2026-07-27
- **Criterio Freeze cubierto:** F-10
- **Alcance:** ejecutar y registrar las comprobaciones ya documentadas. **No se ha
  modificado ningún archivo de código ni de configuración.**

---

## 1. Comprobaciones ejecutadas

| # | Comprobación | Comando | Resultado |
| --- | --- | --- | --- |
| V-1 | Build incremental de todos los proyectos | `npx tsc -b` (en `core/`) | **Exit 0**, sin errores |
| V-2 | Enumeración de proyectos del build | `npx tsc -b --dry` | 18 proyectos, uno por paquete |
| V-3 | Inventario físico | `ls core/packages` | 18 directorios, coincidentes con `ARCHITECTURE_BASELINE_V1.md` §2 |
| V-4 | Referencias entre paquetes | lectura de los 18 `packages/*/tsconfig.json` | `references` vacío en los 18 |
| V-5 | Dependencias declaradas | lectura de los 18 `package.json` | `dependencies` vacío en los 18 |
| V-6 | Referencias raíz | lectura de `core/tsconfig.json` | 18 entradas, una por paquete |

## 2. Interpretación

### 2.1 Ausencia de ciclos

El grafo real de dependencias entre paquetes está **vacío**: ni `tsconfig.references`
ni `package.json.dependencies` declaran arista alguna (V-4, V-5). Un grafo sin
aristas es trivialmente acíclico. `tsc -b` termina con éxito, lo que confirma que
TypeScript tampoco detecta ciclo de proyectos (los ciclos de project references son
un error duro en `tsc -b`).

Esto es coherente con el estado Fase 0: los 18 paquetes están creados y vacíos, y
ninguna migración de código ha sido autorizada.

### 2.2 Coincidencia con la secuencia oficial

`core/tsconfig.json` enumera los 18 paquetes en un orden de listado
(`kernel, types, runtime, …`) que **no** reproduce visualmente la secuencia oficial
de `ARCHITECTURE_BASELINE_V1.md` §1. Verificación del punto:

- El orden del array `references` **no tiene semántica de construcción**: `tsc -b`
  ordena topológicamente a partir de las referencias reales de cada proyecto, no del
  orden en que se listan en la raíz.
- No existe ninguna referencia que **contradiga** la secuencia oficial, porque no
  existe ninguna referencia entre paquetes (V-4).
- Por tanto, la condición de F-10 «project references coincidente con la secuencia
  oficial» se cumple en el sentido verificable del criterio: **ninguna referencia
  declarada viola el orden de niveles**.

### 2.3 Obligación futura

Cada migración que introduzca una arista deberá, en el mismo cambio:

1. añadir la `reference` en el `tsconfig.json` del paquete consumidor;
2. añadir la `dependency` correspondiente en su `package.json`;
3. comprobar que la arista va de un nivel superior a uno inferior o igual según
   `ARCHITECTURE_BASELINE_V1.md` §1 y la matriz de `CORE_PACKAGE_ARCHITECTURE.md` §3;
4. re-ejecutar `npx tsc -b` y actualizar este documento.

Reordenar el array de la raíz para que sea legible por niveles es admisible como
cambio cosmético, pero **no se ejecuta aquí** por la restricción de no modificar
configuración.

## 3. Observación registrada (no bloquea F-10)

Los 18 `package.json` de paquete declaran `version: 0.0.0` —conforme a ADR-007
Fase 0— pero **no** declaran `"private": true`. ADR-007 fija consumo sólo por
workspace y ausencia de publicación durante la Fase 0; el flag `private` es el
mecanismo mecánico que lo garantiza. No se corrige aquí porque supondría modificar
configuración, fuera del alcance autorizado.

- **Riesgo:** bajo. `changeset publish` no se ejecuta en Fase 0 y no hay pipeline de
  release activo.
- **Acción propuesta (fuera de este alcance):** añadir `"private": true` a los 18
  `package.json` en el primer cambio de configuración autorizado, o al activarse el
  disparador de Fase 1 sustituirlo por la configuración de publicación lockstep.
- **No afecta a F-10 ni a F-12:** F-10 evalúa grafo y referencias; F-12 quedó
  cumplido con la ratificación de ADR-007.

## 4. Conclusión

F-10 **CUMPLIDO** el 2026-07-27: grafo sin ciclos (V-1, V-4, V-5), inventario
coincidente (V-3, V-6) y ninguna referencia en conflicto con la secuencia oficial.
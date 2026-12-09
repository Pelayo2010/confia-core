// api-evidence.mjs — Clasificación estática (AST) de la evidencia que los tests
// aportan sobre cada símbolo de la API pública.
//
// Niveles (acumulativos, de menor a mayor):
//   none              : el nombre no aparece en ningún archivo de test.
//   textual-reference : el nombre aparece en el texto (comentario, cadena, mock, tipo...).
//   imported          : se importa (con o sin alias) desde un paquete @pelayo2010/*.
//   invoked           : la binding importada se llama, se instancia o se accede a un miembro.
//   asserted          : una assertion (expect/assert) contiene la invocación o un valor
//                       derivado de ella dentro del mismo test.
//
// Es análisis ESTÁTICO: no prueba que el test se ejecute ni que pase. La ejecución
// real la acredita `vitest run`; la cobertura dinámica, `vitest run --coverage` (V8).
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

export const LEVELS = ["none", "textual-reference", "imported", "invoked", "asserted"];
export const rank = (level) => LEVELS.indexOf(level);

const TEST_FNS = new Set(["it", "test"]);
const SUITE_FNS = new Set(["describe", "suite"]);
const DISABLED_PREFIX = new Set(["xit", "xtest", "xdescribe"]);
const DISABLED_MODIFIERS = new Set(["skip", "todo", "fails"]);
const ASSERT_FNS = new Set(["expect", "assert"]);

export function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Nombre base y modificadores de una llamada tipo `it.skip.each(...)`. */
function calleeChain(expr) {
  const parts = [];
  let e = expr;
  while (e) {
    if (ts.isIdentifier(e)) { parts.unshift(e.text); break; }
    if (ts.isPropertyAccessExpression(e)) { parts.unshift(e.name.text); e = e.expression; continue; }
    if (ts.isCallExpression(e)) { e = e.expression; continue; } // it.each([...])(...)
    return null;
  }
  return parts;
}

function testCallKind(node) {
  if (!ts.isCallExpression(node)) return null;
  const chain = calleeChain(node.expression);
  if (!chain || chain.length === 0) return null;
  const [base, ...mods] = chain;
  const disabled = DISABLED_PREFIX.has(base) || mods.some((m) => DISABLED_MODIFIERS.has(m));
  if (TEST_FNS.has(base) || base === "xit" || base === "xtest") return { type: "test", disabled };
  if (SUITE_FNS.has(base) || base === "xdescribe") return { type: "suite", disabled };
  return null;
}

function isAssertCall(node) {
  if (!ts.isCallExpression(node)) return false;
  const chain = calleeChain(node.expression);
  return !!chain && ASSERT_FNS.has(chain[0]);
}

/**
 * Analiza un archivo de test.
 * @param {string} source  contenido del archivo
 * @param {string} fileName nombre (determina el ScriptKind: ts/tsx/js/jsx/mts/mjs)
 * @param {Set<string>} symbols símbolos públicos del paquete
 * @param {(spec: string) => boolean} isPublicModule  módulos que exponen la API pública
 * @returns {Map<string, { level: string, disabledOnly: boolean }>}
 */
export function analyzeFile(source, fileName, symbols, isPublicModule) {
  const result = new Map();
  const bump = (sym, level, disabled) => {
    const prev = result.get(sym) ?? { level: "none", disabledLevel: "none" };
    if (disabled) {
      if (rank(level) > rank(prev.disabledLevel)) prev.disabledLevel = level;
    } else if (rank(level) > rank(prev.level)) prev.level = level;
    result.set(sym, prev);
  };

  // 1. Referencia textual (incluye comentarios, cadenas y mocks a propósito).
  for (const sym of symbols) {
    if (new RegExp(`(^|[^\\w$])${escapeRegExp(sym)}(?![\\w$])`).test(source)) bump(sym, "textual-reference", false);
  }

  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);

  // 2. Imports de valor (no `import type`) desde módulos públicos.
  const local = new Map(); // localName -> symbol
  const namespaces = new Set();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier)) continue;
    if (!isPublicModule(st.moduleSpecifier.text)) continue;
    const clause = st.importClause;
    if (!clause || clause.isTypeOnly) continue;
    const nb = clause.namedBindings;
    if (nb && ts.isNamespaceImport(nb)) namespaces.add(nb.name.text);
    if (nb && ts.isNamedImports(nb)) {
      for (const el of nb.elements) {
        if (el.isTypeOnly) continue;
        const imported = (el.propertyName ?? el.name).text;
        if (symbols.has(imported)) { local.set(el.name.text, imported); bump(imported, "imported", false); }
      }
    }
    if (clause.name && symbols.has("default")) { local.set(clause.name.text, "default"); bump("default", "imported", false); }
  }

  /** Símbolo público al que se refiere una expresión (binding importada o ns.X). */
  const symbolOf = (e) => {
    if (ts.isIdentifier(e) && local.has(e.text)) return local.get(e.text);
    if (ts.isPropertyAccessExpression(e) && ts.isIdentifier(e.expression) && namespaces.has(e.expression.text) && symbols.has(e.name.text)) return e.name.text;
    return null;
  };

  // 3. Recorrido con contexto de test (habilitado/deshabilitado) y taint por test.
  /** Invocaciones de un nodo: llamada, `new`, o acceso a miembro de la binding. */
  const invocationSymbol = (node) => {
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const s = symbolOf(node.expression);
      if (s) return s;
      if (ts.isPropertyAccessExpression(node.expression)) return symbolOf(node.expression.expression);
    }
    if (ts.isPropertyAccessExpression(node) && !ts.isCallExpression(node.parent)) {
      const s = symbolOf(node.expression);
      if (s) return s;
    }
    return null;
  };

  const collectIn = (root, fn) => {
    const visit = (n) => { fn(n); ts.forEachChild(n, visit); };
    visit(root);
  };

  /** Analiza un ámbito (cuerpo de test o archivo completo fuera de tests). */
  const analyzeScope = (scopeRoot, disabled, skipNested) => {
    const taint = new Map(); // identificador -> Set<symbol>
    const invoked = new Set();
    const walk = (n, fn) => {
      fn(n);
      ts.forEachChild(n, (c) => {
        if (skipNested && testCallKind(c)?.type === "test") return; // los tests se analizan aparte
        walk(c, fn);
      });
    };
    const symbolsIn = (expr) => {
      const found = new Set();
      collectIn(expr, (n) => {
        const s = invocationSymbol(n);
        if (s) found.add(s);
        if (ts.isIdentifier(n) && taint.has(n.text)) for (const t of taint.get(n.text)) found.add(t);
        if (ts.isIdentifier(n) && local.has(n.text) && !ts.isImportSpecifier(n.parent)) found.add(local.get(n.text));
      });
      return found;
    };
    const bindNames = (name, syms) => {
      if (ts.isIdentifier(name)) taint.set(name.text, new Set([...(taint.get(name.text) ?? []), ...syms]));
      else for (const el of name.elements ?? []) if (!ts.isOmittedExpression(el)) bindNames(el.name, syms);
    };
    // Pasada A: invocaciones y propagación de valores derivados (2 iteraciones = transitivo corto).
    for (let i = 0; i < 2; i++) {
      walk(scopeRoot, (n) => {
        const s = invocationSymbol(n);
        if (s) invoked.add(s);
        if (ts.isVariableDeclaration(n) && n.initializer) {
          const real = [...symbolsIn(n.initializer)].filter((x) => invoked.has(x));
          if (real.length) bindNames(n.name, real);
        }
        if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isIdentifier(n.left)) {
          const real = [...symbolsIn(n.right)].filter((x) => invoked.has(x));
          if (real.length) bindNames(n.left, real);
        }
      });
    }
    for (const s of invoked) bump(s, "invoked", disabled);
    // Pasada B: assertions vinculadas.
    walk(scopeRoot, (n) => {
      if (!isAssertCall(n)) return;
      for (const arg of n.arguments) {
        for (const s of symbolsIn(arg)) if (invoked.has(s)) bump(s, "asserted", disabled);
        // expect(X) directo sobre la binding importada (const/enum): cuenta como assertion.
        collectIn(arg, (m) => { if (ts.isIdentifier(m) && local.has(m.text)) { bump(local.get(m.text), "invoked", disabled); bump(local.get(m.text), "asserted", disabled); } });
      }
    });
  };

  // Ámbitos de test individuales.
  const visitTests = (n, inheritedDisabled) => {
    const kind = testCallKind(n);
    if (kind) {
      const disabled = inheritedDisabled || kind.disabled;
      const cb = n.arguments.find((a) => ts.isArrowFunction(a) || ts.isFunctionExpression(a));
      if (kind.type === "test") { if (cb) analyzeScope(cb.body, disabled, false); return; }
      if (cb) ts.forEachChild(cb.body, (c) => visitTests(c, disabled));
      return;
    }
    ts.forEachChild(n, (c) => visitTests(c, inheritedDisabled));
  };
  visitTests(sf, false);
  // Código fuera de tests (helpers, beforeEach, describe): invocaciones, sin taint cruzado.
  analyzeScope(sf, false, true);

  const out = new Map();
  for (const [sym, v] of result) out.set(sym, { level: v.level, disabledLevel: v.disabledLevel });
  return out;
}

/** Fusiona evidencias de varios archivos quedándose con el máximo nivel. */
export function mergeEvidence(perFile) {
  const merged = new Map();
  for (const { file, executable, evidence } of perFile) {
    for (const [sym, v] of evidence) {
      const cur = merged.get(sym) ?? { level: "none", disabledLevel: "none", files: [] };
      const lvl = executable ? v.level : "none";
      const dis = executable ? v.disabledLevel : (rank(v.level) > rank(v.disabledLevel) ? v.level : v.disabledLevel);
      if (rank(lvl) > rank(cur.level)) cur.level = lvl;
      if (rank(dis) > rank(cur.disabledLevel)) cur.disabledLevel = dis;
      if (rank(lvl) > 0 || rank(dis) > 0) cur.files.push(file);
      merged.set(sym, cur);
    }
  }
  return merged;
}

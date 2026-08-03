// Encapsulado de contenido no confiable. El objetivo es que cualquier texto
// procedente del usuario llegue al consumidor (LLM, plantilla, log) dentro de
// una frontera explícita e inviolable, sin que pueda cerrarla ni simularla.

import { stripInvisible } from "./normalize.js";

/** Opciones de `wrapUserContent`. */
export interface WrapOptions {
  /** Nombre de la etiqueta delimitadora. Por defecto `untrusted-user-content`. */
  readonly tag?: string;
  /** Identificador opcional del bloque (se sanea a `[a-z0-9_-]`). */
  readonly id?: string;
  /** Trunca el contenido a esta longitud, añadiendo un marcador. */
  readonly maxLength?: number;
  /** Elimina caracteres invisibles y de control bidireccional. Por defecto `true`. */
  readonly stripInvisible?: boolean;
  /** Nota de una línea incluida como atributo del bloque. */
  readonly note?: string;
}

const DEFAULT_TAG = "untrusted-user-content";
const TRUNCATION = "…[truncated]";

function sanitizeToken(value: string, fallback: string): string {
  const cleaned = value.toLowerCase().replace(/[^a-z0-9_-]/g, "-").replace(/^-+|-+$/g, "");
  return cleaned.length > 0 ? cleaned : fallback;
}

function escapeAttribute(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/"/g, "'").trim();
}

/**
 * Neutraliza toda aparición del delimitador dentro del contenido para que el
 * texto del usuario no pueda cerrar el bloque ni abrir uno falso.
 */
export function neutralizeDelimiters(content: string, tag: string): string {
  const pattern = new RegExp(`<(/?)(${tag})(\\s[^>]*)?>`, "gi");
  return content.replace(pattern, (_match, slash: string, name: string, rest = "") =>
    `&lt;${slash}${name}${rest}&gt;`,
  );
}

/**
 * Envuelve contenido de usuario en un bloque delimitado y marcado como no
 * confiable. Función pura: no lanza salvo entrada no textual irrecuperable.
 */
export function wrapUserContent(content: unknown, options: WrapOptions = {}): string {
  const {
    tag: rawTag = DEFAULT_TAG,
    id,
    maxLength,
    stripInvisible: strip = true,
    note,
  } = options;

  const tag = sanitizeToken(rawTag, DEFAULT_TAG);
  let text = typeof content === "string" ? content : String(content ?? "");
  if (strip) text = stripInvisible(text);
  if (maxLength !== undefined && maxLength >= 0 && text.length > maxLength) {
    text = text.slice(0, maxLength) + TRUNCATION;
  }
  text = neutralizeDelimiters(text, tag);

  const attrs = [
    id === undefined ? "" : ` id="${sanitizeToken(id, "content")}"`,
    note === undefined ? "" : ` note="${escapeAttribute(note)}"`,
  ].join("");

  return `<${tag}${attrs}>\n${text}\n</${tag}>`;
}

/** Opciones de `wrapFields`. */
export interface WrapFieldsOptions extends WrapOptions {
  /** Etiqueta de cada campo individual. Por defecto `field`. */
  readonly fieldTag?: string;
  /** Omite los campos `null`/`undefined`. Por defecto `true`. */
  readonly skipEmpty?: boolean;
  /** Orden de los campos. Por defecto, alfabético estable. */
  readonly order?: readonly string[];
}

/**
 * Envuelve un registro campo a campo dentro de un único bloque no confiable.
 * Los nombres de campo se sanean; los valores nunca pueden romper la frontera.
 */
export function wrapFields(
  fields: Readonly<Record<string, unknown>>,
  options: WrapFieldsOptions = {},
): string {
  const { fieldTag: rawFieldTag = "field", order, skipEmpty = true, ...wrapOptions } = options;
  const fieldTag = sanitizeToken(rawFieldTag, "field");
  const keys = order ?? Object.keys(fields).sort();

  const body = keys
    .filter((key) => Object.prototype.hasOwnProperty.call(fields, key))
    .filter((key) => !skipEmpty || (fields[key] !== null && fields[key] !== undefined))
    .map((key) => {
      const value = fields[key];
      // El valor no puede cerrar ni su propio bloque ni el bloque exterior.
      const safe = neutralizeDelimiters(
        stripInvisible(typeof value === "string" ? value : String(value ?? "")),
        sanitizeToken(wrapOptions.tag ?? DEFAULT_TAG, DEFAULT_TAG),
      );
      const inner = wrapUserContent(safe, {
        ...wrapOptions,
        tag: fieldTag,
        id: key,
        note: undefined,
      });
      return inner;
    })
    .join("\n");

  const tag = sanitizeToken(wrapOptions.tag ?? DEFAULT_TAG, DEFAULT_TAG);
  const attrs = [
    wrapOptions.id === undefined ? "" : ` id="${sanitizeToken(wrapOptions.id, "content")}"`,
    wrapOptions.note === undefined ? "" : ` note="${escapeAttribute(wrapOptions.note)}"`,
  ].join("");

  return `<${tag}${attrs}>\n${body}\n</${tag}>`;
}
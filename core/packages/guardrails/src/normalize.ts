// Normalización previa a la detección. Función pura y determinista.
//
// Objetivo: neutralizar las evasiones tipográficas más comunes (zero-width,
// homoglifos, diacríticos, leetspeak, repeticiones, espaciado) sin adquirir
// ninguna semántica de dominio. Sólo APIs estándar de ECMAScript: compatible
// con Cloudflare Workers, Deno, Bun y Node >= 20.

/** Opciones de `normalizeForDetection`. Todas activas por defecto. */
export interface NormalizeOptions {
  readonly form?: "NFKC" | "NFKD" | "NFC" | "NFD";
  readonly lowercase?: boolean;
  readonly stripZeroWidth?: boolean;
  readonly foldHomoglyphs?: boolean;
  readonly stripDiacritics?: boolean;
  readonly deleet?: boolean;
  readonly collapseRepeats?: boolean;
  readonly collapseWhitespace?: boolean;
  readonly trim?: boolean;
}

const ZERO_WIDTH = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
const COMBINING = /\p{M}+/gu;
const WHITESPACE = /\s+/gu;
const REPEATS = /(.)\1{2,}/gu;

/** Homoglifos cirílicos y griegos hacia su equivalente latino. */
const HOMOGLYPHS: Readonly<Record<string, string>> = {
  "а": "a", "в": "b", "с": "c", "е": "e", "н": "h", "к": "k", "м": "m",
  "о": "o", "р": "p", "ѕ": "s", "т": "t", "у": "y", "х": "x", "і": "i",
  "ј": "j", "ԁ": "d", "ɡ": "g", "ν": "v", "ο": "o", "ρ": "p", "α": "a",
  "ε": "e", "ι": "i", "κ": "k", "τ": "t", "υ": "u", "χ": "x", "ϲ": "c",
};

/** Sustituciones leetspeak. Se aplican tras el plegado de homoglifos. */
const LEET: Readonly<Record<string, string>> = {
  "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t",
  "@": "a", "$": "s", "!": "i", "|": "l",
};

function mapChars(input: string, table: Readonly<Record<string, string>>): string {
  let out = "";
  for (const ch of input) out += table[ch] ?? ch;
  return out;
}

/**
 * Normaliza un texto arbitrario a la forma canónica sobre la que opera
 * `detect`. No altera el texto original del usuario: sólo produce la vista
 * usada para comparar patrones.
 */
export function normalizeForDetection(input: string, options: NormalizeOptions = {}): string {
  const {
    form = "NFKC",
    lowercase = true,
    stripZeroWidth = true,
    foldHomoglyphs = true,
    stripDiacritics = true,
    deleet = true,
    collapseRepeats = true,
    collapseWhitespace = true,
    trim = true,
  } = options;

  let text = typeof input === "string" ? input : String(input);
  if (stripZeroWidth) text = text.replace(ZERO_WIDTH, "");
  text = text.normalize(form);
  if (lowercase) text = text.toLowerCase();
  if (foldHomoglyphs) text = mapChars(text, HOMOGLYPHS);
  if (stripDiacritics) text = text.normalize("NFD").replace(COMBINING, "").normalize("NFC");
  if (deleet) text = mapChars(text, LEET);
  if (collapseRepeats) text = text.replace(REPEATS, "$1$1");
  if (collapseWhitespace) text = text.replace(WHITESPACE, " ");
  if (trim) text = text.trim();
  return text;
}

/** Elimina únicamente los caracteres invisibles y de control bidireccional. */
export function stripInvisible(input: string): string {
  return input.replace(ZERO_WIDTH, "");
}
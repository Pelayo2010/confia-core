// Marcado nominal de tipos (branding) puramente estructural.
// El símbolo de marca sólo existe en el sistema de tipos: no emite runtime.

declare const brand: unique symbol;

/** Tipo `T` marcado nominalmente con la etiqueta `K`. */
export type Branded<T, K extends string> = T & { readonly [brand]: K };

/** Elimina la marca nominal, devolviendo el tipo base. */
export type Unbrand<T> = T extends Branded<infer U, string> ? U : T;

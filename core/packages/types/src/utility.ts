// Utilidades de tipo puras. Sin semántica de negocio y sin runtime.

/** Inmutabilidad recursiva. */
export type DeepReadonly<T> = T extends (infer U)[]
  ? ReadonlyArray<DeepReadonly<U>>
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

/** Opcionalidad recursiva. */
export type DeepPartial<T> = T extends object
  ? { [K in keyof T]?: DeepPartial<T[K]> }
  : T;

/** Valor JSON serializable. Base de la serializabilidad exigida por ADR-004. */
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

/** Aplana un tipo compuesto para mejorar su legibilidad en las firmas. */
export type Prettify<T> = { [K in keyof T]: T[K] } & {};

/** Convierte en obligatorias las claves `K` de `T`. */
export type RequireKeys<T, K extends keyof T> = Prettify<
  Omit<T, K> & Required<Pick<T, K>>
>;

/** Convierte en opcionales las claves `K` de `T`. */
export type OptionalKeys<T, K extends keyof T> = Prettify<
  Omit<T, K> & Partial<Pick<T, K>>
>;

/** Al menos un elemento. */
export type NonEmptyArray<T> = readonly [T, ...T[]];

/** Valor que puede estar ausente. */
export type Maybe<T> = T | null | undefined;

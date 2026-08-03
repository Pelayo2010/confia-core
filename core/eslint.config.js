import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["packages/**/*.ts"],
    rules: {
      // El Core es consumido por múltiples verticales: la superficie pública
      // debe ser explícita y estable.
      "@typescript-eslint/consistent-type-exports": "off",
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    // Los tests construyen fixtures deliberadamente parciales y comprueban
    // fronteras de tipos: `any` en casts de fixture y símbolos importados sólo
    // para verificar la superficie pública son intencionados.
    files: ["packages/*/tests/**/*.ts", "scripts/**/*.mjs"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { args: "none", varsIgnorePattern: "^_|^[A-Z]" },
      ],
    },
  },
);

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Three.js scene objects (meshes, materials, the loaded GLTF) are mutable by design and are
  // changed every frame inside useFrame. The React Compiler immutability rule cannot tell them
  // apart from React state, so it is turned off for the 3D world code only.
  { files: ["src/world/**"], rules: { "react-hooks/immutability": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // v1 space-hub code, kept for reference only
    "src/legacy-v1/**",
  ]),
]);

export default eslintConfig;

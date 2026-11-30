import tseslint from "typescript-eslint";
import eslintPluginReact from "eslint-plugin-react";
import eslintPluginReactHooks from "eslint-plugin-react-hooks";

const browserGlobals = {
  window: "readonly",
  document: "readonly",
  navigator: "readonly",
  location: "readonly",
  history: "readonly",
  localStorage: "readonly",
  sessionStorage: "readonly",
  console: "readonly",
  fetch: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  requestAnimationFrame: "readonly",
  cancelAnimationFrame: "readonly",
  File: "readonly",
  Blob: "readonly",
  FormData: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  Headers: "readonly",
  Request: "readonly",
  Response: "readonly",
  AbortController: "readonly",
  atob: "readonly",
  btoa: "readonly",
  encodeURI: "readonly",
  encodeURIComponent: "readonly",
  decodeURI: "readonly",
  decodeURIComponent: "readonly",
  isFinite: "readonly",
  isNaN: "readonly",
  parseFloat: "readonly",
  parseInt: "readonly",
  Array: "readonly",
  Object: "readonly",
  String: "readonly",
  Number: "readonly",
  Boolean: "readonly",
  Date: "readonly",
  RegExp: "readonly",
  Map: "readonly",
  Set: "readonly",
  Promise: "readonly",
  Symbol: "readonly",
  JSON: "readonly",
  Math: "readonly",
  Error: "readonly",
  TypeError: "readonly",
  ReferenceError: "readonly",
  SyntaxError: "readonly",
  RangeError: "readonly",
  EvalError: "readonly",
  URIError: "readonly",
};

const nodeGlobals = {
  process: "readonly",
  console: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  setImmediate: "readonly",
  clearImmediate: "readonly",
  __dirname: "readonly",
  __filename: "readonly",
  exports: "readonly",
  module: "readonly",
  require: "readonly",
  global: "readonly",
  Buffer: "readonly",
};

const baseConfig = {
  ignores: ["node_modules/**", "dist/**", "build/**", ".turbo/**", "coverage/**", "*.config.*", "vite.config.*", "tailwind.config.*", "postcss.config.*"],
};

const tsConfig = {
  files: ["**/*.{ts,tsx,js,jsx}"],
  languageOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
    globals: { ...browserGlobals, ...nodeGlobals },
    parser: tseslint.parser,
    parserOptions: {},
  },
  plugins: {
    "@typescript-eslint": tseslint.plugin,
  },
  rules: {
    "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/consistent-type-definitions": ["error", "interface"],
  },
};

const reactConfig = {
  files: ["**/*.{ts,tsx}"],
  plugins: {
    react: eslintPluginReact,
    "react-hooks": eslintPluginReactHooks,
  },
  rules: {
    ...eslintPluginReact.configs.flat.recommended.rules,
    ...eslintPluginReactHooks.configs.recommended.rules,
    "react/no-unescaped-entities": "off",
    "react/prop-types": "off",
    "react/display-name": "off",
    "react/react-in-jsx-scope": "off",
  },
};

const testConfig = {
  files: ["**/*.test.{ts,tsx}"],
  rules: {
    "@typescript-eslint/no-explicit-any": "off",
  },
};

export default tseslint.config(baseConfig, tsConfig, reactConfig, testConfig);

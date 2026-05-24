/** Minimal ESLint config so `npm run lint` runs out of the box.
 *  Tightened where it catches real bugs (hooks rules), relaxed where
 *  the JSDoc-typed JS pattern would otherwise produce noise. */
module.exports = {
  root: true,
  env: {
    browser: true,
    es2022: true,
    node: true,
  },
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  settings: {
    react: { version: '18.3' },
  },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
  ],
  plugins: ['react-refresh'],
  rules: {
    'react/prop-types': 'off',
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],
    'no-unused-vars': [
      'warn',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    // GLSL is embedded as template literals; keep them readable.
    'no-template-curly-in-string': 'off',
  },
  ignorePatterns: ['dist', 'node_modules', '*.config.js', '*.config.cjs'],
};

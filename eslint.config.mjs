// Flat config. Type-aware rules are intentionally limited to keep lint fast and deterministic; typechecking is a separate gate.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default tseslint.config(
  { ignores: ['**/.next/**', '**/node_modules/**', 'packages/tapekit-kernel/**', 'evidence/**', 'playwright-report/**', 'test-results/**', '.data/**', '**/next-env.d.ts', '**/*.mjs', 'scripts/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports', fixStyle: 'inline-type-imports' }],
      'no-console': ['error', { allow: ['error', 'warn'] }],
      // Scrollable table wrappers must be keyboard focusable (WCAG 2.1.1; axe: scrollable-region-focusable). They are labelled regions.
      'jsx-a11y/no-noninteractive-tabindex': ['error', { roles: ['tabpanel', 'region'] }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },
  // tests may use `any`/console for diagnostics
  { files: ['**/test/**', 'tests/**'], rules: { '@typescript-eslint/no-explicit-any': 'off', 'no-console': 'off' } },
);

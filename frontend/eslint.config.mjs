import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: ['.next/**', 'node_modules/**', 'playwright-report/**', 'test-results/**'],
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      // Standard loading-flag data-fetching pattern used throughout this app;
      // migrating every hook to a dedicated query library is a larger,
      // separate refactor and not required for functional correctness.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
];

export default eslintConfig;

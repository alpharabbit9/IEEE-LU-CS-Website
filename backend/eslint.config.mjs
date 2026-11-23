import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'dist-seed', 'coverage', 'src/generated'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      // Structured logger only (AGENTS.md §16).
      'no-console': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_' },
      ],
    },
  },
);

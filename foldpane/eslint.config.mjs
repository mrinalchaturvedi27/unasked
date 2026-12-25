import js from '@eslint/js'
import globals from 'globals'

export default [
  js.configs.recommended,
  {
    languageOptions: { globals: globals.node },
    // Terminal escape sequences and best-effort cleanup are deliberate here.
    rules: { 'no-control-regex': 'off', 'no-empty': ['error', { allowEmptyCatch: true }] },
  },
  { files: ['demo/**'], languageOptions: { globals: globals.browser } },
]

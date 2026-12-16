import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import skipFormatting from 'eslint-config-prettier/flat'
import pluginVue from 'eslint-plugin-vue'
import { globalIgnores } from 'eslint/config'

export default defineConfigWithVueTs(
  { name: 'app/files-to-lint', files: ['**/*.{vue,ts}'] },
  globalIgnores([
    'dist/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    '.venv/**',
    'src/api/schema.d.ts',
  ]),
  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  { rules: { 'vue/no-v-html': 'error' } },
  skipFormatting,
)

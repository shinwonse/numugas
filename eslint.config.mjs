import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { includeIgnoreFile } from '@eslint/compat';
import wonseReactEslint from '@wonse/eslint-react';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const gitignorePath = path.resolve(__dirname, '.gitignore');

// 도구가 직접 읽는 설정 파일은 앱에서 import하지 않아도 진입점이다.
const toolConfigs = [
  'eslint.config.mjs',
  'next.config.mjs',
  'postcss.config.mjs',
  'prettier.config.mjs',
];

// import/no-unused-modules의 파일 탐색기는 flat config에서도 .eslintrc.json을 요구한다.
export default [
  includeIgnoreFile(gitignorePath),
  ...wonseReactEslint,
  {
    files: toolConfigs,
    rules: {
      'import/no-unused-modules': [
        'warn',
        { unusedExports: true, ignoreExports: toolConfigs },
      ],
    },
  },
];

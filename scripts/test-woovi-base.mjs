import assert from 'node:assert';
import {normalizeWooviApiBase} from '../apps/api/src/woovi-base.ts';

const cases = [
  [undefined, 'https://api.woovi.com'],
  ['', 'https://api.woovi.com'],
  ['  ', 'https://api.woovi.com'],
  ['https://api.woovi.com', 'https://api.woovi.com'],
  ['https://api.woovi.com/', 'https://api.woovi.com'],
  ['https://api.woovi.com/v1', 'https://api.woovi.com'],
  ['https://api.woovi.com/api/v1/', 'https://api.woovi.com'],
  ['https://api.openpix.com.br', 'https://api.woovi.com'],
  ['https://api.openpix.com/api/openpix/v1', 'https://api.woovi.com'],
  ['https://api.openpix.com.br/api/openpix/v1/', 'https://api.woovi.com'],
  ['https://api.woovi-sandbox.com', 'https://api.woovi-sandbox.com'],
  ['https://api.woovi-sandbox.com/api/v1', 'https://api.woovi-sandbox.com'],
];
for (const [input, expected] of cases) assert.strictEqual(normalizeWooviApiBase(input), expected, String(input));
console.log(`woovi-base: ${cases.length} testes ok`);

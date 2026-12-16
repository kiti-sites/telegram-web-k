import {describe, expect, it} from 'vitest';
import {readFileSync} from 'fs';
import walkSources from '@/tests/helpers/walkSources';

/** Files that may name the field: where it is declared, and the gate itself */
const ALLOWED = new Set([
  'src/appConfig.d.ts',
  'src/layer.d.ts',
  'src/lib/wallet/release.ts'
]);

describe('the wallet before its release', () => {
  it('is shown only through isWalletAvailable', () => {
    const readers = walkSources('src', ['tests', 'vendor']).filter((file) => {
      const path = file.replace(/\\/g, '/');
      return !ALLOWED.has(path) && readFileSync(file, 'utf8').includes('wallet_available');
    }).map((file) => file.replace(/\\/g, '/'));
    expect(readers).toEqual([]);
  });
});

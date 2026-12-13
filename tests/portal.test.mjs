import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRedirectPath } from '../src/lib/portal/redirect.ts';
import { validFile } from '../src/lib/portal/files.ts';

test('sign-in retains project and stage within the portal', () => {
  assert.equal(
    normalizeRedirectPath('/portal/client/demo?review=1#next'),
    '/portal/client/demo?review=1#next',
  );
  for (const input of [null, '/', '/other', '/portal/../other', 'https://example.org', '//example.org'])
    assert.equal(normalizeRedirectPath(input), '/portal');
});
test('upload requirements match the bucket and allow production assets', () => {
  assert.ok(validFile('Кадр 01.EXR', 25 * 1024 * 1024));
  assert.ok(validFile('model.blend', 10));
  for (const [file, bytes] of [
    ['image.png', 0],
    ['movie.mov', 25 * 1024 * 1024 + 1],
    ['a.bin', 100],
    ['folder/a.pdf', 100],
  ])
    assert.equal(validFile(file, bytes), false);
});

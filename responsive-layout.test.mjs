import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('mobile astrologer specialties wrap inside their cards', async () => {
  const css = await readFile(new URL('./public/site.css', import.meta.url),'utf8');
  assert.match(css,/\.chat-astrologer-grid strong, \.chat-astrologer-grid span\s*\{[^}]*width:\s*100%/s);
  assert.match(css,/\.chat-astrologer-grid span\s*\{[^}]*overflow-wrap:\s*anywhere[^}]*word-break:\s*break-word/s);
});

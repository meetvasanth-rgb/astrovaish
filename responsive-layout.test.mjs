import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('mobile astrologer specialties wrap inside their cards', async () => {
  const css = await readFile(new URL('./public/site.css', import.meta.url),'utf8');
  assert.match(css,/\.chat-astrologer-grid strong, \.chat-astrologer-grid span\s*\{[^}]*width:\s*100%/s);
  assert.match(css,/\.chat-astrologer-grid span\s*\{[^}]*overflow-wrap:\s*anywhere[^}]*word-break:\s*break-word/s);
});

test('chat starts with the astrologer selector instead of a redundant introduction', async () => {
  const css = await readFile(new URL('./public/site.css', import.meta.url),'utf8');
  assert.match(css,/\.chat-workspace \.workspace-intro\s*\{[^}]*display:\s*none/);
});

test('mobile call controls stay with the localized astrologer identity', async () => {
  const css = await readFile(new URL('./public/site.css', import.meta.url),'utf8');
  const language = await readFile(new URL('./public/app-language.js', import.meta.url),'utf8');
  const app = await readFile(new URL('./public/app-otp.js', import.meta.url),'utf8');
  const voice = await readFile(new URL('./public/meera-voice.js', import.meta.url),'utf8');
  assert.match(css,/@media \(max-width: 600px\)[\s\S]*?\.chat-identity\s*\{[^}]*display:\s*flex[^}]*flex:\s*1 1 100%/);
  assert.match(css,/\.chat-identity #meera-call-start\s*\{[^}]*order:\s*0/);
  assert.match(language,/'Meera':\['மீரா','मीरा','മീര','మీరా'\]/);
  assert.match(app,/localizedAstrologerName\(\)/);
  assert.match(voice,/appLanguage\.t\(activeAstrologer\(\)\.name\)/);
});

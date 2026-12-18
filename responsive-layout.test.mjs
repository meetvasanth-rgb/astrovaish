import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('mobile astrologer specialties wrap inside their cards', async () => {
  const css = await readFile(new URL('./public/site.css', import.meta.url),'utf8');
  assert.match(css,/\.chat-astrologer-grid strong, \.chat-astrologer-grid span\s*\{[^}]*width:\s*100%/s);
  assert.match(css,/\.chat-astrologer-grid strong\s*\{[^}]*min-height:\s*2\.4em[^}]*overflow-wrap:\s*anywhere[^}]*word-break:\s*normal/s);
  assert.match(css,/\.chat-astrologer-grid span\s*\{[^}]*overflow-wrap:\s*anywhere[^}]*word-break:\s*break-word/s);
});

test('chat starts with the astrologer selector instead of a redundant introduction', async () => {
  const css = await readFile(new URL('./public/site.css', import.meta.url),'utf8');
  assert.match(css,/\.chat-workspace \.workspace-intro\s*\{[^}]*display:\s*none/);
});

test('chat and calls share an astrological or general guidance selector', async () => {
  const [html,css,app,language] = await Promise.all([
    readFile(new URL('./public/index.html', import.meta.url),'utf8'),
    readFile(new URL('./public/site.css', import.meta.url),'utf8'),
    readFile(new URL('./public/app-otp.js', import.meta.url),'utf8'),
    readFile(new URL('./public/app-language.js', import.meta.url),'utf8')
  ]);
  assert.match(html,/id="ai-mode"[\s\S]*value="astrological"[\s\S]*value="general"/);
  assert.match(css,/\.chat-mode-control\s*\{\s*grid-column:\s*1 \/ -1/);
  assert.match(app,/mode:aiMode\.value/);
  assert.match(app,/astrovaish\.guidance-mode/);
  assert.match(language,/'General guidance':\[/);
});

test('voice waits five seconds of silence before submitting on web and Android', async () => {
  const [voice,android] = await Promise.all([
    readFile(new URL('./public/meera-voice.js', import.meta.url),'utf8'),
    readFile(new URL('./android/app/src/main/java/com/astrovaish/app/ChatRecorder.java', import.meta.url),'utf8')
  ]);
  assert.match(voice,/endOfSpeechPauseMs\s*=\s*5000/);
  assert.match(android,/END_OF_SPEECH_MS\s*=\s*5_000/);
});

test('mobile call controls stay with the localized astrologer identity', async () => {
  const [css,language,app,voice] = await Promise.all([
    readFile(new URL('./public/site.css', import.meta.url),'utf8'),
    readFile(new URL('./public/app-language.js', import.meta.url),'utf8'),
    readFile(new URL('./public/app-otp.js', import.meta.url),'utf8'),
    readFile(new URL('./public/meera-voice.js', import.meta.url),'utf8')
  ]);
  assert.match(css,/@media \(max-width: 600px\)[\s\S]*?\.chat-identity\s*\{[^}]*display:\s*flex[^}]*flex:\s*1 1 100%/);
  assert.match(css,/\.chat-identity #meera-call-start\s*\{[^}]*order:\s*0[^}]*margin-inline-start:\s*auto/);
  assert.match(language,/'Meera':\['மீரா','मीरा','മീര','మీరా'\]/);
  assert.match(app,/localizedAstrologerName\(\)/);
  assert.match(voice,/session\?\.specialist \?\? chatSpecialist/);
  assert.match(voice,/appLanguage\.t\(callAstrologer\(\)\.name\)/);
});

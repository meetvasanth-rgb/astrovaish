import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('astrologer names and specialties use a full-width row instead of squeezing into five columns', async () => {
  const css = await readFile(new URL('./public/site.css', import.meta.url),'utf8');
  assert.match(css,/\.chat-astrologer-grid button\s*\{[^}]*grid-template-columns:\s*36px minmax\(0, 1fr\)/);
  assert.match(css,/\.chat-astrologer-grid :is\(strong,span\)\s*\{[^}]*overflow-wrap:\s*break-word/);
});

test('chat starts with the current astrologer instead of a redundant introduction', async () => {
  const [html, css] = await Promise.all(['./public/index.html', './public/site.css']
    .map(file => readFile(new URL(file, import.meta.url), 'utf8')));
  assert.match(html,/id="ai-panel"[\s\S]*?id="chat-astrologer-title"[\s\S]*?id="chat-picker-menu"[\s\S]*?id="ai-chat-log"/);
  assert.match(css,/\.chat-workspace \.workspace-intro\s*\{[^}]*display:\s*none/);
});

test('Birth Reports uses a compact Tamil navigation label and opens the illustrated report directly', async () => {
  const [html, css, app, language, androidHome, androidNav, tamil] = await Promise.all([
    './public/index.html', './public/site.css', './public/app-otp.js', './public/app-language.js',
    './android/app/src/main/res/layout/home.xml', './android/app/src/main/res/layout/activity.xml',
    './android/app/src/main/res/values-ta/strings.xml'
  ].map(file=>readFile(new URL(file,import.meta.url),'utf8')));
  assert.match(html,/data-panel="full-horoscope-panel" aria-controls="full-horoscope-panel"[^>]*data-report-type="vedic-life"/);
  assert.match(html,/id="report-order"[\s\S]*id="catalog-generate"/);
  assert.doesNotMatch(html,/data-open-legacy-kundli|id="kundli-panel"/);
  assert.doesNotMatch(app,/data-open-legacy-kundli|vedic-life-panel|kundli-panel/);
  assert.match(css,/\.home-explore \.home-section-heading\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(language,/'View all':\["அனைத்தும்"/);
  assert.match(androidHome,/android:text="@string\/nav_reports"/);
  assert.match(androidNav,/android:text="@string\/nav_reports_short"/);
  assert.match(tamil,/name="nav_reports_short">ஜாதகம்<\/string>/);
});

test('Android galleries preserve direct touch scrolling and accessible automatic browsing', async () => {
  const [gallery, website, scrolling] = await Promise.all([
    './android/app/src/main/java/com/astrovaish/app/HomeGallery.java','./public/index.html','./public/home-gallery.js'
  ].map(file=>readFile(new URL(file,import.meta.url),'utf8')));
  assert.match(gallery,/ROTATION_DELAY_MS = 4_000/);
  assert.match(gallery,/super\.dispatchTouchEvent\(event\)/);
  assert.match(gallery,/ACTION_DOWN[\s\S]*?stopRotation\(\)/);
  assert.match(gallery,/ACTION_UP[\s\S]*?refreshRotation\(\)/);
  assert.match(scrolling,/Keep native touch scrolling and momentum/);
  assert.match(scrolling,/data-user-motion|dataset\.userMotion/);
  assert.match(website, /class="home-report" href="\/reports\?report=matching">[^<]*<div class="report-artwork"><img src="\/site-kundli-matching\.webp"/);
  const [webArt,androidArt]=await Promise.all(['./public/site-kundli-matching.webp','./android/app/src/main/res/drawable-nodpi/home_report_matching.webp'].map(p=>readFile(new URL(p,import.meta.url))));
  assert.ok(webArt.equals(androidArt),'Website and Android matching artwork must be identical.');
});

test('home and Birth Reports give different artwork to each thumbnail', async () => {
  const [html, seo] = await Promise.all(['./public/index.html', './launch-seo.mjs']
    .map(file => readFile(new URL(file, import.meta.url), 'utf8')));
  const slots = [
    ...html.matchAll(/class="home-devotional-slide[^"]*"[^>]*>\s*<img src="([^"]+)"/g),
    ...html.matchAll(/class="home-report"[^>]*><div class="report-artwork"><img src="([^"]+)"/g),
    ...html.matchAll(/class="temple-card"[^>]*><img src="([^"]+)"/g),
    ...html.matchAll(/class="report-card"[^>]*>\s*<img src="([^"]+)"/g),
    ...seo.matchAll(/id="reports-featured"[^>]*><img src="([^"]+)"/g),
  ].map(([, source]) => source.split('?')[0]);
  assert.equal(slots.length, 31);
  assert.equal(new Set(slots).size, slots.length, 'Each thumbnail should have its own image');
});

test('report summary opens the selected report chat directly from both download actions', async () => {
  const [html, app, voice] = await Promise.all(['./public/index.html','./public/app-otp.js','./public/meera-voice.js']
    .map(file=>readFile(new URL(file,import.meta.url),'utf8')));
  assert.match(html,/class="report-action-row"[^>]*>\s*<a id="catalog-download"[^>]*>Download PDF<\/a>\s*<a id="catalog-report-summary"[^>]*>Summarize report/);
  const chat = html.slice(html.indexOf('id="ai-panel"'),html.indexOf('id="profile-page"'));
  for (const id of ['meera-call-start','chat-report-context','meera-voice','ai-chat-log','ai-followups','ai-chat-form']) {
    assert.ok(chat.includes(`id="${id}"`));
  }
  assert.doesNotMatch(html,/id="profile-report-chat[^"]*"/);
  assert.match(app,/catalogReportSummary\.href = reportChatHref\(result\.id,true\)/);
  assert.match(app,/actions\.append\(download,summary,chat\)/);
  assert.match(app,/summary\.href = reportChatHref\(report\.id,true\)/);
  assert.match(app,/chat\.href = reportChatHref\(report\.id\)/);
  assert.match(app,/requestJson\(`\/api\/birth-reports\/\$\{id\}\/chat`/);
  assert.match(app,/report\?\.id!==id/);
  assert.match(app,/url\.searchParams\.delete\('summary'\)[\s\S]*?\/api\/birth-reports\/\$\{id\}\/summary/);
  assert.match(app,/activeProfileReport = report;[\s\S]*?renderAiHistory\(messages\)/);
  assert.match(app,/aiQuestion\.value = button\.textContent/);
  assert.match(voice,/reportId:opening\.reportId/);
});

test('chat and calls share an astrological or general guidance selector', async () => {
  const [html,css,app,language] = await Promise.all([
    readFile(new URL('./public/index.html', import.meta.url),'utf8'),
    readFile(new URL('./public/site.css', import.meta.url),'utf8'),
    readFile(new URL('./public/app-otp.js', import.meta.url),'utf8'),
    readFile(new URL('./public/app-language.js', import.meta.url),'utf8')
  ]);
  assert.match(html,/id="ai-mode"[\s\S]*value="astrological"[\s\S]*value="general"/);
  assert.match(html,/id="chat-options-menu"[\s\S]*?id="ai-mode"/);
  assert.match(css,/\.chat-settings\s*\{[^}]*display:\s*grid/);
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
  assert.match(css,/\.chat-identity\s*\{[^}]*display:\s*flex[^}]*align-items:\s*center/);
  assert.match(css,/\.product-site #meera-call-start\s*\{[^}]*flex:\s*none[^}]*margin-inline-start:\s*auto/);
  assert.match(voice,/appLanguage\.t\(active \? 'End call' : 'Call'\)/);
  assert.match(language,/'Meera':\['மீரா','मीरा','മീര','మీరా'\]/);
  assert.match(app,/localizedAstrologerName\(astrologer\)/);
  assert.match(voice,/session\?\.specialist \?\? chatSpecialist/);
  assert.match(voice,/appLanguage\.t\(callAstrologer\(\)\.name\)/);
});

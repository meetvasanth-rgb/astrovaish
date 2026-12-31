import test from 'node:test';
import assert from 'node:assert/strict';
import {respectfulTamil,usableReportTranslation} from './report-language.mjs';

test('Tamil reports use respectful pronouns and agreement while preserving astrology and finance terms',()=>{
  assert.equal(respectfulTamil('நீ உன் இலக்கை அடைவாய். உனக்கு உன்னுடைய திறமை உதவுகிறது. நீ வளர்கிறாய்.'),
    'நீங்கள் உங்கள் இலக்கை அடைவீர்கள். உங்களுக்கு உங்களுடைய திறமை உதவுகிறது. நீங்கள் வளர்கிறீர்கள்.');
  assert.equal(respectfulTamil('உன்னைச் சுற்றியவர்கள் உன்னால் பயன் பெறுகிறார்கள். உன்னுடன் பேசுகிறார்கள்.'),
    'உங்களைச் சுற்றியவர்கள் உங்களால் பயன் பெறுகிறார்கள். உங்களுடன் பேசுகிறார்கள்.');
  assert.equal(respectfulTamil('நீங்களும் உங்கள் வருவாய், செவ்வாய், நீதி, நீர் மற்றும் இரு கிரகங்கள் பற்றிச் சிந்திக்கலாம்.'),
    'நீங்களும் உங்கள் வருவாய், செவ்வாய், நீதி, நீர் மற்றும் இரு கிரகங்கள் பற்றிச் சிந்திக்கலாம்.');
  assert.equal(respectfulTamil('உன்னை நம்பு. கவனமாக இரு. ஓய்வெடுத்துக்கொள்.'),'உங்களை நம்புங்கள். கவனமாக இருங்கள். ஓய்வெடுத்துக்கொள்ளுங்கள்.');
  assert.equal(respectfulTamil('நீ நல்ல தொடர்புகளைக் கொண்டிருப்பாய். நல்ல மாற்றத்தை ஏற்படுத்துவாய்.'),'நீங்கள் நல்ல தொடர்புகளைக் கொண்டிருப்பீர்கள். நல்ல மாற்றத்தை ஏற்படுத்துவீர்கள்.');
});

test('report translations reject runaway repeated phrases instead of adding duplicate pages',()=>{
  const source='A complete, detailed forecast explains the planetary period and its effects on work and money. '.repeat(8);
  const repeated='குருவின் மகர ராசி மற்றும் செவ்வாய் கிரகத்தின் மகர ராசி ஆகியவற்றுடன் '.repeat(50);
  assert.equal(usableReportTranslation(source,repeated),false);
  assert.equal(usableReportTranslation('Moon and Mars periods affect your priorities.','சந்திரன் மற்றும் செவ்வாய் காலங்கள் உங்கள் முன்னுரிமைகளைப் பாதிக்கின்றன.'),true);
  assert.equal(usableReportTranslation(source,'சுருக்கம்'),false);
  assert.equal(usableReportTranslation('Moon sign','சந்திர ராசி'),true);
});

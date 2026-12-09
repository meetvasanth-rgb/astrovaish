import test from 'node:test';
import assert from 'node:assert/strict';
import {extractKundliBlocks,prepareTamilProse} from './kundli-translation.mjs';

const birth={day:8,month:5,year:1984,hour:15,min:20,place:'Chennai, Tamil Nadu, India',lat:13.08784,lon:80.27847};
const profile={name:'Test Person',birth};
const item=(x,y,str,width,size=12)=>({str,width,transform:[size,0,0,size,x,y]});

test('Tamil Kundli separates calculated planetary columns from the translated prose',()=>{
  const blocks=extractKundliBlocks([
    item(34,727,'Planetary P',199,38),item(35,727,'Planetary Positions',332,38),
    item(233,727,'ositions',134,38),item(40,591,'Moon',30),item(133,591,'Cancer',39),
    item(201,591,'23:15:36',46),item(263,591,'Moon',31),item(329,591,'Ashlesha',50),
    item(422,591,'Mercury',46),item(519,591,'11th',22),
    item(40,321,'Mo Sa',20),item(220,321,'The Moon occupies the sign of Cancer.',240)
  ],profile);
  assert.deepEqual(blocks.map(block=>block.input??block.table),[
    'Planetary Positions',
    [['சந்திரன்','','கடகம்','23:15:36','சந்திரன்','ஆயில்யம்','புதன்','11']],
    'The Moon occupies the sign of Cancer.'
  ]);
  assert.equal(prepareTamilProse('The Moon is in Cancer. Breast Cancer risk.'),'The Moon is in கடகம். Breast Cancer risk.');
  const notes=extractKundliBlocks([
    item(40,539,'The Moon, a planet that may cause some challenges for you, is currently located in',490),
    item(40,521,'your 11th house, accompanied by the sign of Cancer. This particular placement',480),
    item(40,503,"might bring a few obstacles, so it's important to be mindful of its influence.",440)
  ],profile);
  assert.equal(notes[0].planetNote,true);
  assert.match(notes[0].text,/சந்திரன் உங்கள் 11ஆம் வீட்டில், கடகம் ராசியில்/);
});

test('Tamil birth details retain dates, place and separated Panchang and Rashi values',()=>{
  const blocks=extractKundliBlocks([
    item(34,760,'Basic Astrological Details',435,38),
    item(314,675,'Tithi',24),item(417,675,'Shukla-Ashtami',84),
    item(41,441,'Ayanamsha',62),item(116,441,'23:38:19',44),
    item(361,536,'Astrological Details',153,17),
    item(314,353,'Sign',24),item(469,353,'Cancer',39)
  ],profile);
  assert.deepEqual(blocks.flatMap(block=>block.table??[]),[
    ['பிறந்த தேதி','08-05-1984'],['பிறந்த நேரம்','15:20'],['பிறந்த இடம்',birth.place],
    ['அயனாம்சம்','23:38:19'],['திதி','வளர்பிறை அஷ்டமி'],['ராசி','கடகம்']
  ]);
  assert.ok(blocks.every(block=>!block.input));
});

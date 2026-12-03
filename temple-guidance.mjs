const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const TAMIL_SIGNS = ['மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்', 'சிம்மம்', 'கன்னி', 'துலாம்', 'விருச்சிகம்', 'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்'];
const LORDS = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const CLASSICAL = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const TAMIL_PLANETS = { Sun:'சூரியன்', Moon:'சந்திரன்', Mars:'செவ்வாய்', Mercury:'புதன்', Jupiter:'குரு', Venus:'சுக்கிரன்', Saturn:'சனி', Rahu:'ராகு', Ketu:'கேது' };

// Deity associations follow Jaimini Sutram 1.2.72–79. Weekdays are suggested
// scheduling choices. Using the sign lord when unoccupied is an interpretive fallback.
const GAURI = ['Gauri (Parvati or Amman)', 'கௌரி (பார்வதி அம்மன்)', 'Friday', 'வெள்ளிக்கிழமை'];
const VISHNU = ['Perumal (Vishnu)', 'பெருமாள் (விஷ்ணு)', 'Saturday', 'சனிக்கிழமை'];
const SHIVA = ['Shiva', 'சிவன்', 'Monday', 'திங்கட்கிழமை'];
const DEVOTIONS = {
  Moon: GAURI,
  Mars: ['Murugan (Skanda)', 'முருகன்', 'Tuesday', 'செவ்வாய்க்கிழமை'],
  Mercury: VISHNU,
  Jupiter: ['Shiva with Parvati', 'பார்வதியுடன் சிவன்', 'Monday', 'திங்கட்கிழமை'],
  Venus: ['Lakshmi', 'மகாலட்சுமி', 'Friday', 'வெள்ளிக்கிழமை'],
  Saturn: VISHNU,
  Rahu: ['Durga', 'துர்க்கை அம்மன்', 'Friday', 'வெள்ளிக்கிழமை'],
  Ketu: ['Vinayagar (Ganesha)', 'விநாயகர்', 'Tuesday', 'செவ்வாய்க்கிழமை']
};

function getPlacement(row) {
  const sign = SIGNS.findIndex(value => value.toLowerCase() === String(row?.sign).toLowerCase());
  const local = row?.normDegree ?? row?.local_degree ?? row?.degree;
  const full = row?.fullDegree;
  const degree = full != null && full !== '' ? Number(full) - sign * 30
    : local != null && local !== '' ? Number(local) : NaN;
  if (sign < 0 || !Number.isFinite(degree) || degree < 0 || degree >= 30) return null;
  return { degree, navamsa: (sign * 9 + Math.floor(degree * 9 / 30)) % 12 };
}

export function assessTempleChart(rows) {
  const placements = new Map();
  for (const name of [...CLASSICAL, 'Rahu', 'Ketu']) {
    const matches = (rows ?? []).filter(row => String(row?.name).trim().toLowerCase() === name.toLowerCase());
    const placement = matches.length === 1 ? getPlacement(matches[0]) : null;
    if (!placement) return null;
    placements.set(name, placement);
  }
  const ranked = [...CLASSICAL].sort((a, b) => placements.get(b).degree - placements.get(a).degree);
  const atmakaraka = ranked[0];
  if (Math.abs(placements.get(atmakaraka).degree - placements.get(ranked[1]).degree) < 0.000001) return null;
  const karakamsha = placements.get(atmakaraka).navamsa;
  const twelfth = (karakamsha + 11) % 12;
  const occupants = [...placements].filter(([, position]) => position.navamsa === twelfth).map(([name]) => name);
  const planets = occupants.length ? occupants : [LORDS[twelfth]];
  const sunKetu = planets.length === 2 && planets.includes('Sun') && planets.includes('Ketu');
  const matches = new Set(planets.map(name => DEVOTIONS[name]));
  const devotion = sunKetu ? SHIVA : matches.size === 1 ? DEVOTIONS[planets[0]] : null;
  return { atmakaraka, karakamsha, twelfth, planets, viaLord: occupants.length === 0, devotion };
}

export function weeklyTempleVisit(assessment, language = 'en') {
  const tamil = language === 'ta';
  if (!assessment?.devotion) {
    return {
      title: tamil ? 'வாராந்திர கோயில் வழிபாடு' : 'Your weekly temple visit',
      reason: tamil
        ? 'ஜாதகத்தின் அடிப்படையில் ஒரு தெய்வத்தைத் தெளிவாகப் பரிந்துரைக்க இயலவில்லை. உங்கள் குலதெய்வக் கோயில் அல்லது அருகில் நீங்கள் விரும்பும் கோயிலைத் தேர்ந்தெடுத்து, வசதியான ஒரு நாளில் வாரம் ஒருமுறை தரிசிக்கலாம்.'
        : 'The chart does not give a clear basis for choosing one deity by this method. For a weekly visit, choose your family temple or a nearby temple you already feel connected to, and pick a day you can keep.',
      mapUrl: null
    };
  }
  const { atmakaraka, karakamsha, twelfth, planets, viaLord } = assessment;
  const [deity, deityTamil, day, dayTamil] = assessment.devotion;
  const query = day === 'Monday' && planets.includes('Jupiter') ? 'Shiva Parvati temple near me' : `${deity} temple near me`;
  const englishBasis = viaLord
    ? `There are no planets in that Navamsa sign, so this reading uses its ruling planet, ${planets[0]}. The traditional association suggests ${deity} as an option.`
    : `In this method, ${planets.join(' and ')} in that part of the Navamsa chart point to ${deity}.`;
  const tamilBasis = viaLord
    ? `நவாம்சத்தில் அந்த ராசியில் கிரகம் இல்லாததால், அதன் அதிபதியான ${TAMIL_PLANETS[planets[0]]} அடிப்படையில் ${deityTamil} வழிபாடு பரிந்துரைக்கப்படுகிறது.`
    : `நவாம்சத்தில் அந்த ராசியில் உள்ள ${planets.map(name => TAMIL_PLANETS[name]).join(', ')} அடிப்படையில் ${deityTamil} வழிபாடு பரிந்துரைக்கப்படுகிறது.`;
  return {
    title: tamil ? `அருகிலுள்ள ${deityTamil} கோயில் · ஒவ்வொரு ${dayTamil}` : `Every ${day}: a nearby ${deity} temple`,
    reason: tamil
      ? `ஜைமினி முறையில் உங்கள் ஆத்மகாரகன் ${TAMIL_PLANETS[atmakaraka]}. அதன் நவாம்ச ராசி ${TAMIL_SIGNS[karakamsha]}, அதிலிருந்து 12-ஆம் ராசி ${TAMIL_SIGNS[twelfth]}. ${tamilBasis}\n\n${dayTamil} வாரந்தோறும் தரிசனம் செய்ய ஒரு பரிந்துரை. உங்களுக்கு வசதியான நாளிலும் செல்லலாம்.`
      : `In the Jaimini approach, your Atmakaraka is ${atmakaraka}. Its Navamsa sign is ${SIGNS[karakamsha]}, and the 12th sign from it is ${SIGNS[twelfth]}. ${englishBasis}\n\n${day} is a suggested day for a weekly routine. You can go on any day that suits you.`,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
  };
}

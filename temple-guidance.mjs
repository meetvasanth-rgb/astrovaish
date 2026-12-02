export function weeklyTempleVisit(majorPeriod, language = 'en') {
  const jupiter = majorPeriod === 'Jupiter';
  const query = jupiter ? 'Perumal Vishnu temple near me' : 'Vinayagar Ganesh temple near me';
  const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
  if (language === 'ta') {
    return {
      title: jupiter ? 'ஒவ்வொரு வியாழனும் அருகிலுள்ள பெருமாள் கோயில்' : 'ஒவ்வொரு செவ்வாயும் அருகிலுள்ள விநாயகர் கோயில்',
      reason: jupiter ? 'குரு மகாதசையை முன்னிட்டு ஒரு விருப்ப வழிபாடாக இதைப் பின்பற்றலாம்.' : 'இதை ஒரு எளிய வாராந்திர வழிபாடாகப் பின்பற்றலாம்.',
      mapUrl
    };
  }
  return {
    title: jupiter ? 'Every Thursday: a nearby Perumal (Vishnu) temple' : 'Every Tuesday: a nearby Vinayagar (Ganesha) temple',
    reason: jupiter ? 'This is an optional devotional practice for the Jupiter Mahadasha shown in your chart.' : 'This is an optional weekly devotional practice.',
    mapUrl
  };
}

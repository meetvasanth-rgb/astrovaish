# Astrovaish

Astrovaish is a white-and-gold Vedic astrology web application with private customer accounts and four services:

- AstrologyAPI Premium Kundli PDF generation
- An original Astrovaish Rahu–Ketu transit PDF based on natal and current sidereal positions
- Daily, weekly and monthly sun-sign horoscopes
- Personalised Vedic daily Nakshatra forecasts

## Local setup

1. Install Node.js 18 or newer and run `npm install`.
2. Copy `.env.example` to `.env`.
3. Add an AstrologyAPI access token or the subscription User ID and API key.
4. Run `npm start` and open `http://127.0.0.1:3000`.

Without `DATABASE_URL`, local development uses an in-memory account store. Production requires PostgreSQL so customer accounts and sessions survive deployments.

## Railway deployment

Connect the `meetvasanth-rgb/astrovaish` GitHub repository to its own Railway project. Add a PostgreSQL service and expose its `DATABASE_URL` to the Astrovaish service. Keep the AstrologyAPI credentials server-side. Railway supplies `PORT`; Astrovaish binds to `0.0.0.0` there.

The old preview Basic Authentication gate is now optional. Set `ENABLE_PREVIEW_AUTH=true` only when you deliberately want the entire website hidden behind `PREVIEW_USER` and `PREVIEW_PASSWORD`. Customer accounts otherwise protect the paid report and forecast endpoints.

## Account and credit protection

Passwords use salted scrypt hashes. Browser sessions use random, hashed, HTTP-only cookies with a 30-day expiry. Production sessions are stored in PostgreSQL. Per-account daily limits protect the AstrologyAPI wallet:

- 2 Premium Kundli reports
- 3 Rahu–Ketu reports
- 20 horoscope requests

Forecast responses are cached for six hours. Premium PDF links are cached in memory for 24 hours.

Birth details are sent to AstrologyAPI only when the customer requests a calculation. Astrology is presented for reflection and does not replace medical, legal or financial advice.

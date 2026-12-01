# AstroVaish · API Lab

A private test page to compare AstrologyAPI's Vedic chart calculations with a reference horoscope and download an original Astrovaish-branded Kundli PDF. It uses three endpoints: `astro_details`, `planets`, and `current_vdasha`.

The first expanded calculation makes up to 18 billable provider requests. Identical inputs are cached in server memory for 24 hours, and PDF generation uses that cached result without calling AstrologyAPI again. The 86-page report begins with plain-language answers about personality, career, business, money, property, relationships, family, wellbeing and current timing. It then preserves birth details, Panchang, Rasi and five divisional charts, planetary positions, complete Mahadasha, Shadbala, Bhavabala, Sarvashtakvarga, KP planets and cusps, Yogini dasha and dosha screening in a clearly separated technical appendix.

The website uses a responsive white-and-gold interface. Run `npm run sample-report` to generate the visually verified development sample under `output/pdf/`; generated reports and render previews are intentionally excluded from Git.

## Run

1. Install Node.js 18 or newer.
2. Copy `.env.example` to `.env`.
3. From the AstrologyAPI dashboard, add either an access token (`ASTROLOGY_ACCESS_TOKEN`) or a subscription User ID and API key (`ASTROLOGY_USER_ID` and `ASTROLOGY_API_KEY`). The access token takes precedence when both are supplied.
4. Run `npm start`, then open http://localhost:3000.

## Railway preview

Create a **private** GitHub repository named `astrovaish` and push these project files, excluding `.env` and ZIP archives. In Railway, create a new project from that repository. Deploy it as a Node service with start command `npm start`. Railway supplies `PORT`; the server binds to `0.0.0.0` there. Add `ASTROLOGY_ACCESS_TOKEN` (or the User ID/key pair), `PREVIEW_USER`, and a strong `PREVIEW_PASSWORD` to the service Variables. The Railway deployment refuses to start without both preview login values so public visitors cannot spend API credits. Set a Railway-generated domain first, then add the registered custom domain in service Settings → Networking → Public Networking. Add the CNAME and TXT records Railway displays in the domain's DNS settings; do not guess the record values.

Locally, the server binds to your computer only. Credentials stay on the server and are never included in browser responses. Birth inputs are submitted to AstrologyAPI and cached only in the running server's memory for up to 24 hours; restarting the service clears the cache. The sample Ramanathapuram coordinates represent the city center approximately, so use the exact report coordinates when available.

API references: [authentication](https://www.astrologyapi.com/developers/v1/guides/tokens-vs-api-keys), [astro details](https://astrologyapi.com/developers/v1/vedic/astro_details), [planets](https://astrologyapi.com/developers/v1/vedic/planets), [dasha](https://astrologyapi.com/developers/v1/vedic/current_vdasha).

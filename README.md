# Astrovaish

Astrovaish is a white-and-gold Vedic astrology web application with passwordless customer accounts and four services:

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

The homepage and birth-details form remain open to every visitor. When a visitor requests a report or forecast, Astrovaish asks for an Email, SMS or WhatsApp OTP. After successful verification it creates or signs in the customer automatically, then continues the requested calculation. MSG91 supplies the OTP delivery and verification. Configure `MSG91_AUTH_KEY` plus separate Email, SMS and WhatsApp OTP Widget IDs so the visitor can choose the delivery channel.

The old preview Basic Authentication gate is optional. Set `ENABLE_PREVIEW_AUTH=true` only when you deliberately want the entire website hidden behind `PREVIEW_USER` and `PREVIEW_PASSWORD`.

## Live Razorpay checkout for website reports

In the Astrovaish Railway service, set `RAZORPAY_LIVE_KEY_ID` and `RAZORPAY_LIVE_KEY_SECRET` from the activated Razorpay account in Live Mode. In the same dashboard, configure `https://astrovaish.com/api/razorpay/webhook` for `payment.captured` and `refund.processed`. Set the webhook secret as `RAZORPAY_LIVE_WEBHOOK_SECRET` in Railway and confirm automatic payment capture in Razorpay before setting `ASTROVAISH_RAZORPAY_LIVE_MODE=true`.

Checkout reads its prices from Admin Pricing. A captured website payment creates the purchased PDF and saves it in the customer’s My reports library. Basic Horoscope and Basic Horoscope Matching bypass checkout.

## Consistent paid Vedic reports and complete samples

Full Horoscope, Wealth & Finance, and Marriage & Family use one complete English Vedic source and one saved, edited reading. Tamil, Hindi, Malayalam and Telugu translate that same reading instead of requesting a different provider edition. Computed Lahiri positions, Indian divisional charts, Jaimini references and dated Vimshottari periods replace conflicting source tables or stale “current year” prose. Period status uses the generation date; the 31 December 2027 regression is a test fixture, not a production clock override. Matching reflows and translates the same supporting calculations in all five languages, keeping traditional wellbeing and family-planning explanations without medical or fertility predictions.

`public/report-previews/manifest.json` lists forty complete, labelled fictional samples, their actual page counts and preview images. Sample links follow the selected language and use the existing native PDF download bridge. The paid report edition marker permits an explicit repeat request to replace an older purchased edition while keeping its original payment and source. Reading/source reuse is restricted to the same customer, report, birth details and payment mode; refunds cannot reopen fulfillment. Native report screens use the shared website implementation, so these report changes do not require a native app build.

Source PDF generation can spend provider credits. Reuse a persisted source URL after acceptance; a lost response remains blocked for review instead of blindly generating and charging again. Prices and payment enablement are independent of report editions.

## Website consultation credits

The website wallet uses the configured Live Razorpay account and its existing signed webhook for capture and refund events. Enable website text-chat billing with `ASTROVAISH_WALLET_ENABLED=true`. Website call billing has a separate `ASTROVAISH_WALLET_CALLS_ENABLED` switch. The installed apps continue to use their free chat and call flows while native purchases are deferred.

Text chat charges the Admin rate on the first accepted message in each 60-second window. Idle minutes are skipped. A wallet top-up becomes spendable only after Razorpay confirms capture. Credits are redeemable for Astrovaish consultations.

## Razorpay Test Mode for Birth Reports

Set `ASTROVAISH_RAZORPAY_TEST_MODE=true` and provide `RAZORPAY_TEST_KEY_ID`, `RAZORPAY_TEST_KEY_SECRET`, and a comma-separated `RAZORPAY_TEST_CUSTOMERS` list of signed-in account emails. The key ID must start with `rzp_test_`. Store the secrets in Railway variables. Test checkout is for the website and produces a marked sample PDF with fictional birth details.

Use the **Razorpay Test Mode prices** section in `/admin/report-pricing` to set the regular or offer price for a test. When a test price is absent, checkout uses the price already configured for the report. Existing unpaid orders retain the price shown when the order was created. Purchases and PDF downloads use the existing PostgreSQL connection.

For webhook testing, configure `/api/razorpay/test-webhook` in the Razorpay Test Mode dashboard and set the same secret in `RAZORPAY_TEST_WEBHOOK_SECRET`. Subscribe to `payment.captured` and `refund.processed`. The website can also recover the payment status directly from Razorpay when the customer reopens checkout.

## Account and credit protection

Existing password accounts remain compatible, while new customers use MSG91 OTP and do not need a password. Browser sessions use random, hashed, HTTP-only cookies with a 30-day expiry. Production sessions are stored in PostgreSQL. Per-account daily limits protect the AstrologyAPI wallet:

- 2 Premium Kundli reports
- 20 horoscope requests

Forecast responses are cached for six hours. Premium PDF links are cached in memory for 24 hours.

Birth details are sent to AstrologyAPI only when the customer requests a calculation. Astrology is presented for reflection and does not replace medical, legal or financial advice.

## Google Play privacy operations

The public policy and deletion entry points are `/privacy` and `/delete-account`. Use those HTTPS URLs in Play Console. After a verified deletion, PostgreSQL cascades account-linked data. Provider reference rows move to a private deletion queue. Process that queue with the applicable providers and remove a row only after confirming deletion or the provider's applicable retention outcome. For older requests without a stored reference, handle provider follow-up through the privacy mailbox. Keep that mailbox monitored and test it before submitting to Play.

Review reported AI replies in the Astrovaish database using an authorized operator account. Excerpts may contain private information. Keep them within the review workflow. Mark reviewed items with `reviewed_at = now()`; routine cleanup removes reports over 90 days old.

```sql
SELECT id, source, reason, excerpt, created_at
FROM astrovaish_reply_reports
WHERE reviewed_at IS NULL ORDER BY created_at;

SELECT provider, reference, requested_at
FROM astrovaish_processor_deletions ORDER BY requested_at;
```

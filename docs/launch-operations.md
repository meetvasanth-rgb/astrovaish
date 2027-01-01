# Launch operations and owner confirmations

Development and verification run on the Hostinger VPS. Production remains Railway. Never copy production credentials or customer records to the VPS.

## Shipped behaviour
- One atomic, versioned price migration sets the whole report ladder together at first release: Basic/Basic Matching free, Detailed Matching 199, Wealth/Marriage 299, focused 4–5-page Doshas 199, 2027 499, Full 699 INR. It clears launch discounts once. Future Admin edits remain authoritative.
- The current catalog supplies every visible price, server-rendered metadata, pay summary and price checks. Captured receipts use the immutable order amount, including when Admin prices later change.
- A stale checkout total is rejected for review. Provider signatures and captured amounts remain server-verified. Existing orders are recovered on retry.
- Ten Meera text-chat minutes are granted once per captured eligible live report purchase. Free minutes are noncash, only Meera text chat, consumed under the wallet lock, and unused minutes are revoked on refund.
- Public funnel events contain only whitelisted event/report/language/chart-style fields, no question, name, contact, birth details or payment reference. DNT suppresses frontend events. Railway structured logs carry the events; configure the log destination/retention before relying on dashboards.
- `/healthz`, uptime workflow and Dependabot configuration are provided. GitHub scheduled workflows must be on the default branch to run automatically; enable Actions failure notifications and verify a test alert.

## Support playbook
1. Confirm the monitored mailbox is contact@astrovaish.com. Do not publish an SLA until staffing and refund timings are confirmed.
2. For pending payment, inspect the existing order/payment reference; do not ask the customer to repay before reconciliation. Never ask for OTPs, card numbers or a full birth profile by email.
3. For captured payment and missing report, inspect the paid-report queue and provider/translation failure stage; retry fulfillment for that purchase, not a new charge.
4. Verify captured duplicate payments and refund through the payment provider. Record the provider refund reference. Do not promise instant/automatic duplicate refunds without verified automation.
5. Test account deletion with a disposable account and verify downstream processor deletion queues. Do not test using a real customer account.

## Required owner/provider checks before full launch
- Confirm legal entity/registration details, creator attribution, support response times, refund eligibility and processing SLA.
- No fabricated testimonials, star ratings, customer counts, popularity badges or launch-age claims. Genuine reviews require permission. The site uses samples and methodology instead.
- No automatic report-email promise until a sender, verified domain, durable delivery queue and bounce/retry monitoring are configured and tested. Current delivery is download plus My reports.
- Verify Razorpay account-enabled methods on a test checkout, including an Android UPI intent return. Live-payment flags are not changed by this release.
- Configure Railway PostgreSQL backups/PITR appropriate to its plan; test an isolated restore without copying customer data to development. Review administrator and Railway/GitHub access, enable MFA, and rotate shared admin credentials through their existing secret stores.
- Verify webhook delivery, translation/provider credits, durable logs, uptime notification recipients and useful error-stage alerts. A liveness check alone does not prove provider fulfillment.
- Measure LCP/CLS on a real mid-range Android phone and a representative 4G connection; synthetic browser results are not field guarantees.
- Native app-store payment restrictions remain unchanged: do not expose website checkout inside a native WebView unless the approved store policy and implementation support it.

## Verification evidence
- Full suite: 160 test cases; final release run recorded on the VPS.
- Browser checks: 360/390/768/1280 widths, five display languages, eight report links, five order reviews, first-time OTP, cancel/pending/retry/success and real fictional full-PDF download. Payment provider responses are fixtures; no live charge or provider report credit was used.
- Synthetic cold 390px browser, 150ms RTT, 1.6Mbps download and 4x CPU slowdown with reduced motion: home LCP 2.128s/CLS 0.0044; Reports LCP 0.956s/CLS 0.0014. These are lab results, not physical-device or field guarantees.
- Public report pages are rendered from the current catalog and full-sample manifest. Approved images have responsive derivatives; the originals remain unchanged.
- Production dependency audit has no known reported vulnerabilities after the HTML-parser update.

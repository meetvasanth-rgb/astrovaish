# Devotional motion redesign

The existing Node server, HTML routing, CSS and browser JavaScript are retained. No animation dependency was added. The approved Deepam wordmark and existing devotional images are reused. The decorative geometry is a mandala and a South Indian chart schematic, without Western chart imagery.

## Experience

- A dismissible 2027 announcement uses the current Admin price and the selected language's complete sample length.
- The hero has visible, staggered serif type, a slow mandala, stars, a lamp glow, floating details and responsive CTA feedback.
- Report cards place 2027 first and show current prices, complete fictional sample lengths and direct sample downloads. The eight existing report/query targets remain.
- Five astrologer cards retain their existing names, destinations and Admin chat/call rates. A labelled typing preview and AI badge avoid claims about human availability.
- The public Panchang preview loads on visibility. It shows city sunrise/sunset, Rahu Kalam and the calculated tithi/nakshatra at local noon. It uses a cached optional summary in the existing public timing route; ordinary timing requests keep their existing response.
- The devotional gallery scrolls, supports dragging and arrow keys, and provides a pause control. Without its script it falls back to a horizontal native scroll area.
- Three steps explain the birth-details, calculation and reading flow. Report panels, chat bubbles, persona changes, timing cards, input states and success messages have short motion feedback.
- Public sample downloads stream with size checks and byte-based progress. Downloading a homepage sample keeps the current route. Internal navigation preserves fragments as well as query parameters.
- Policy pages have the shared wordmark, navigation, footer and typography. Their main policy text is unchanged.

## Accessibility and performance

Motion uses transforms and opacity. Reveals use IntersectionObserver and remain visible without animation. The previous continuously recalculated mobile scroll transforms were removed. Decorative movement pauses when the page is hidden; gallery movement pauses off-screen. The global Pause motion choice persists locally, and OS reduced-motion preferences take precedence. Interactive controls have visible focus states and minimum 44-pixel targets; inline text links retain normal document behavior.

Report page counts are explicitly sample lengths, rather than a promise that every customer's PDF has the same number of pages. Existing report names, prices, payment switches and legal text are preserved.

## Verification

- Browser widths: 360, 390, 768 and 1280 pixels, with no horizontal document overflow on the homepage.
- All five interface languages on mobile; all eight report selections in all five PDF languages (40 sample links).
- Actual browser sample-download events from report pages and the homepage; the homepage URL remains unchanged.
- All five persona switches, signed-out chat entry/starter questions, policy routes and their navigation.
- The public city Panchang was checked against one provider calculation for Chennai; the local visual preview uses that recorded public result and recorded public prices. Live customers use the normal server route, not preview fixtures.
- Chrome reduced-motion emulation and the page pause control both yield no animation on the hero, stars, ticker and gallery. The browser preference was restored after testing.
- JavaScript syntax checks pass. The complete suite has 148 passing tests and two pre-existing Android layout assertions in `responsive-layout.test.mjs` concerning the older compact label and report-stack controls. Eight focused Panchang/sample/privacy tests also pass.

Production sign-in, a new paid checkout and voice calls were not initiated during the visual preview. Their authorization, billing and speech logic is unchanged. No paid report or customer chat was generated as part of the redesign checks.

Before/after desktop (1280×900) and mobile (390×844) screenshots, plus full-page screenshots, are in the workspace's `output/design/astrovaish-motion` folder.

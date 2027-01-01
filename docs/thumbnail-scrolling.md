# Direct thumbnail browsing

Removed the homepage's astrologer Pause button, temple Pause gallery button and global Pause motion block, including the accompanying footer preference text. The controls' wrappers are removed from the markup, and the bottom homepage spacing is reduced. The measured gap from the final call to action to the public footer is 36px on mobile.

Astrologer and temple rows now use native horizontal scrolling. Visitors can swipe with touch momentum, drag with a mouse, use a trackpad or use arrow keys. Automatic scrolling advances one card every four seconds while a row is visible. User interaction takes priority, with automatic scrolling resuming after six quiet seconds. Hidden pages, open temple details, keyboard focus and the device's reduced-motion preference prevent automatic scrolling. No separate Pause button is needed to browse.

The temple row contains its original ten cards without animated duplicates or transformed content. A swipe does not activate a link; a fresh tap opens the temple details or selected astrologer's chat. Temple source links, photographs, five-language content, report routes, prices, and all paid flows are unchanged.

Verified automatic scrolling, manual dragging while enabled, automatic resume, tap versus drag behaviour, Mookambika details and the Arjun chat destination. Checked all five languages at 360, 390, 768 and 1280px with no horizontal document overflow and no remaining pause controls. The public temple assets, Panchang and public server checks pass. Browser console reports no errors.

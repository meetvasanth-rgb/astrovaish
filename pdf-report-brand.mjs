import { fileURLToPath } from 'node:url';

const badgePath = fileURLToPath(new URL('./assets/report/astrovaish-deepam-badge.png',import.meta.url));

export function drawReportBadge(doc,x) {
  const y = 41;
  // The original badge is a 720 by 216 layout. Remove the same 50px
  // between the artwork and the lettering as the website header.
  const scale = 36 / 216;
  const deepamWidth = 190 * scale;
  const wordmarkWidth = 480 * scale;
  for (const [left,width,imageLeft] of [[x,deepamWidth,x],[x+deepamWidth,wordmarkWidth,x-50*scale]]) {
    doc.save().rect(left,y,width,36).clip()
      .image(badgePath,imageLeft,y,{width:720*scale,height:36})
      .restore();
  }
}

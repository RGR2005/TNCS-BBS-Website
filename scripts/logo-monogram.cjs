// Builds the Bent Bar Monogram masters: the mark alone, the primary lockup
// (light grounds) and the reversed lockup (dark grounds). One bar path, real
// bend radii, one weight; the wordmark is set in Anton with REBAR in
// letterspaced IBM Plex Sans beneath it. Renders PNGs with sharp.
const fs = require("fs");
const sharp = require("sharp");

const EMBER = "#B02F16";
const INK = "#171A1C";
const BONE = "#F4F1EA";
const W = 12;
const yT = 12, yM = 44, yB = 76; // bowl centerlines
const BOWL = 16;
const ADV = 60;
const f = (n) => Number(n.toFixed(2));

function barB(x, exitTo, first) {
  const entry = first
    ? `M ${f(x - 4)} 85 L ${f(x + 2)} 81 Q ${x + 6} 79 ${x + 6} 70`
    : `L ${x + 6} ${yB}`;
  return [
    entry,
    `L ${x + 6} ${yT}`,
    `L ${x + 20} ${yT}`,
    `A ${BOWL} ${BOWL} 0 0 1 ${x + 20} ${yM}`,
    `L ${x + 6} ${yM}`,
    `L ${x + 20} ${yM}`,
    `A ${BOWL} ${BOWL} 0 0 1 ${x + 20} ${yB}`,
    `L ${x + 6} ${yB}`,
    `L ${exitTo} ${yB}`,
  ].join(" ");
}

function barS(spine, entry) {
  const lower = spine + 12;
  const upper = spine + 4;
  return [
    `M ${entry} ${yB}`,
    `L ${lower} ${yB}`,
    `A ${BOWL} ${BOWL} 0 0 0 ${lower} ${yM}`,
    `L ${upper} ${yM}`,
    `A ${BOWL} ${BOWL} 0 0 1 ${upper} ${yT}`,
    `L ${upper + 20} ${yT}`,
    `L ${upper + 28} ${yT - 8}`,
  ].join(" ");
}

// Mark geometry: path + tight box around the ink (stroke extends W/2).
const MARK_PATH = [barB(0, ADV - 4, true), barB(ADV, 2 * ADV + 18, false), barS(2 * ADV + 20, 2 * ADV + 2)].join(" ");
const MARK_BOX = { x: -12, y: -2, w: 178, h: 93 }; // stroke-inclusive bounds
const markPath = (color) =>
  `<path d="${MARK_PATH}" fill="none" stroke="${color}" stroke-width="${W}" stroke-linecap="butt" stroke-linejoin="round"/>`;

function markSvg(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_BOX.x} ${MARK_BOX.y} ${MARK_BOX.w} ${MARK_BOX.h}" fill="none">
${markPath(color)}
</svg>`;
}

// Lockup: mark scaled to H units tall, wordmark locked to its right. The
// text baseline grid mirrors the bar grid: BBS on the cap line, REBAR
// letterspaced beneath with the same clear space as the bar weight.
function lockupSvg(ink, accent) {  const H = 88; // mark height in the lockup
  const s = H / MARK_BOX.h;
  const mw = MARK_BOX.w * s;
  const pad = 26; // fixed clear space between mark and wordmark
  const tx = mw + pad;
  const bbsSize = 74; // Anton cap height fit
  const bbsY = 60;
  const rebarY = 88;
  const w = Math.ceil(tx + 208);
  const h = 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none">
  <g transform="translate(0 ${f(h / 2 - (MARK_BOX.h * s) / 2 - MARK_BOX.y * s)}) scale(${f(s)})">${markPath(accent)}</g>
  <text x="${tx}" y="${bbsY}" font-family="Anton" font-size="${bbsSize}" fill="${ink}" letter-spacing="2">BBS</text>
  <text x="${tx + 2}" y="${rebarY}" font-family="IBM Plex Sans" font-weight="700" font-size="23" fill="${accent}" letter-spacing="10">REBAR</text>
</svg>`;
}

fs.mkdirSync("public/brand/svg", { recursive: true });
fs.writeFileSync("public/brand/svg/bbs-mark.svg", markSvg(EMBER));
fs.writeFileSync("public/brand/svg/bbs-logo-primary.svg", lockupSvg(INK, EMBER));
fs.writeFileSync("public/brand/svg/bbs-logo-reversed.svg", lockupSvg(BONE, EMBER));

async function png(svg, w, out) {
  await sharp(svg, { density: 300 }).resize({ width: w }).png().toFile(out);
  const m = await sharp(out).metadata();
  console.log(out, m.width + "x" + m.height);
}

(async () => {
  await png("public/brand/svg/bbs-mark.svg", 660, "public/brand/bbs-mark.png");
  await png("public/brand/svg/bbs-mark.svg", 660, "public/brand/bbs-mark-reversed.png");
  await png("public/brand/svg/bbs-logo-primary.svg", 1320, "public/brand/bbs-logo-primary.png");
  await png("public/brand/svg/bbs-logo-reversed.svg", 1320, "public/brand/bbs-logo-reversed.png");

  // Favicon: the mark reversed on the ink plate, rounded like the old icon.
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <rect width="48" height="48" rx="10" fill="${INK}"/>
  <g transform="translate(4.3 13.7) scale(0.221)">${markPath("#E8B49A")}</g>
</svg>`;
  fs.writeFileSync("src/app/icon.svg", icon);
  const iconPng = await sharp(Buffer.from(icon), { density: 300 })
    .resize(256, 256)
    .png()
    .toBuffer();
  // PNG-inside-ICO container (256px entry): 6-byte header + one directory
  // entry + the PNG bytes, which every modern browser reads.
  const dir = Buffer.alloc(16);
  dir[0] = 0; dir[1] = 0; // 256px
  dir.writeUInt16LE(1, 4); // ICO
  dir.writeUInt16LE(1, 6); // one image
  dir.writeUInt32LE(iconPng.length, 8);
  dir.writeUInt32LE(22, 12); // bitmap offset
  fs.writeFileSync(
    "src/app/favicon.ico",
    Buffer.concat([Buffer.from([0, 0, 1, 0, 1, 0]), dir, iconPng])
  );

  // OG image: reversed lockup centred on the ink ground.
  fs.writeFileSync("/tmp/logo-build/og.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${INK}"/></svg>`);
  const lockupPng = await sharp(Buffer.from(lockupSvg(BONE, "#E8B49A")), { density: 300 })
    .resize({ width: 780 })
    .png()
    .toBuffer();
  const lm = await sharp(lockupPng).metadata();
  await sharp("/tmp/logo-build/og.svg")
    .composite([{ input: lockupPng, left: Math.round((1200 - lm.width) / 2), top: Math.round((630 - lm.height) / 2) }])
    .png()
    .toFile("public/brand/og-image.png");
  console.log("og-image", lm.width + "x" + lm.height);
})();

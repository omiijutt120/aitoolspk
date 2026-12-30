import sharp from 'sharp';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';

// Brand binaries are generated from the text SVG master at build time so the
// repository never depends on binary uploads through text-only tooling.
const svg = readFileSync('public/brand/logo.svg');
await sharp(svg, { density: 300 }).resize(512, 512).png().toFile('public/brand/logo.png');
for (const [name, size] of [
  ['favicon-16', 16],
  ['favicon-32', 32],
  ['apple-touch-icon', 180],
  ['logo-192', 192],
])
  await sharp(svg, { density: 300 })
    .resize(size, size)
    .png()
    .toFile(`public/brand/${name}.png`);
await sharp(svg, { density: 300 })
  .resize(256, 256)
  .webp({ quality: 90 })
  .toFile('public/brand/symbol.webp');
const png = readFileSync('public/brand/favicon-32.png');
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header[6] = 32;
header[7] = 32;
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([header, png]));
const social = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#f7f8fa"/><path d="M60 525H1140" stroke="#dfe2e6"/><text x="65" y="290" font-family="Arial, sans-serif" font-size="95" font-weight="700" letter-spacing="-5" fill="#15171a">AiToolsPk</text><text x="70" y="365" font-family="Arial, sans-serif" font-size="32" fill="#626871">Digital tools. Clearer choices. Prices in PKR.</text><text x="70" y="572" font-family="Arial, sans-serif" font-size="23" fill="#626871">AiToolsPk.tech</text></svg>'
);
await sharp(social)
  .composite([
    {
      input: await sharp('public/brand/logo.png').resize(200).toBuffer(),
      top: 207,
      left: 935,
    },
  ])
  .png()
  .toFile('public/brand/social.png');

// Robot mascot was committed as base64 text through a text-only channel;
// decode it back to a real WebP when needed.
const robotPath = 'public/brand/robot-mascot.webp';
if (existsSync(robotPath)) {
  const raw = readFileSync(robotPath);
  if (raw.subarray(0, 4).toString('latin1') !== 'RIFF') {
    const decoded = Buffer.from(raw.toString('utf8').trim(), 'base64');
    if (decoded.subarray(0, 4).toString('latin1') === 'RIFF')
      writeFileSync(robotPath, decoded);
  }
}
// New supplier brands with no official logo asset in the repo get a clean
// initial tile generated at build time (the supplier API has no images).
// These are wordmark tiles, not official brand logos.
for (const [slug, initial, bg] of [
  ['pixverse', 'P', '#5b3df5'],
  ['crunchyroll', 'C', '#f47521'],
]) {
  const tile = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" rx="56" fill="${bg}"/><text x="128" y="172" font-family="Arial, sans-serif" font-size="140" font-weight="700" fill="#ffffff" text-anchor="middle">${initial}</text></svg>`
  );
  await sharp(tile).webp({ quality: 90 }).toFile(`public/logos/${slug}.webp`);
}
// Parent-fix logos (2026-12-30) ship as base64 text because the GitHub
// connector cannot push binaries; decode them to real WebP here, in
// predev/prebuild, before optimize-assets and validate-public run.
let decodedLogos = 0;
for (const name of readdirSync('public/logos')) {
  if (!name.endsWith('.webp.b64')) continue;
  const target = `public/logos/${name.slice(0, -4)}`;
  const bytes = Buffer.from(
    readFileSync(`public/logos/${name}`, 'utf8').replace(/\s+/g, ''),
    'base64'
  );
  if (bytes.subarray(0, 4).toString('latin1') !== 'RIFF')
    throw new Error(`Decoded logo ${name} is not WebP`);
  if (!existsSync(target) || !readFileSync(target).equals(bytes)) {
    writeFileSync(target, bytes);
    decodedLogos++;
  }
}
console.log(
  `Generated brand logo, favicon set and social card from logo.svg. Decoded ${decodedLogos} parent logos.`
);

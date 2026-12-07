// Renders the PNG app icons from icons/logo.svg: node tools/make-icons.mjs
// sharp is not a project dependency; it is loaded from the shared tool folder.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_PATH || '/opt/npm-tools/node_modules/sharp');

const icons = new URL('../icons/', import.meta.url);
const svg = readFileSync(new URL('logo.svg', icons), 'utf8')
  // iOS and Android round the corners themselves: render a full square, no transparency.
  .replace(/(<rect id="bg"[^>]*?) rx="\d+"/, '$1');

for (const size of [180, 192, 512]) {
  const out = fileURLToPath(new URL(`icon-${size}.png`, icons));
  await sharp(Buffer.from(svg), { density: 72 * 4 })
    .resize(size, size)
    .flatten({ background: '#FFF6E9' })
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log('wrote', out);
}

// Maskable: Android crops to a circle or squircle, so the logo sits inside the central 80%
// (the safe zone) on the cream background.
{
  const size = 512;
  const inner = Math.round(size * 0.8);
  const logo = await sharp(Buffer.from(svg), { density: 72 * 4 }).resize(inner, inner).png().toBuffer();
  const out = fileURLToPath(new URL('icon-512-maskable.png', icons));
  await sharp({ create: { width: size, height: size, channels: 3, background: '#FFF6E9' } })
    .composite([{ input: logo, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log('wrote', out);
}

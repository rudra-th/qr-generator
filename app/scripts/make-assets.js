/* Regenerates the Android launcher icons and splash screens from the web
   icon, so the APK carries the same mark as the site. Run after changing
   icons/icon-512.png:  npm run assets */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..', '..');
const source = path.join(root, 'icons', 'icon-512.png');
const res = path.resolve(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

const DARK = '#17150f';
const CREAM = '#f6f3ec';
const NIGHT = '#121110';

const LAUNCHER = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const FOREGROUND = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };

function isDark(r, g, b) {
  return r < 70 && g < 70 && b < 70;
}

async function glyph() {
  const { data, info } = await sharp(source)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    if (isDark(data[i], data[i + 1], data[i + 2])) data[i + 3] = 0;
  }

  const png = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 }
  }).png().toBuffer();

  const trimmed = await sharp(png).trim().png().toBuffer({ resolveWithObject: true });
  return { buffer: trimmed.data, width: trimmed.info.width, height: trimmed.info.height };
}

async function resizeGlyph(gl, size) {
  return sharp(gl.buffer)
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

async function roundedIcon(gl, size, radius) {
  const shape = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="${size}" height="${size}" rx="${Math.round(size * radius)}" fill="${DARK}"/>` +
    '</svg>'
  );
  const mark = await resizeGlyph(gl, Math.round(size * 0.58));
  return sharp(shape)
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function circleIcon(gl, size) {
  const shape = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">` +
    `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${DARK}"/>` +
    '</svg>'
  );
  const mark = await resizeGlyph(gl, Math.round(size * 0.56));
  return sharp(shape)
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function foreground(gl, size) {
  const mark = await resizeGlyph(gl, Math.round(size * 0.52));
  return sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  })
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function splash(gl, width, height, night) {
  const base = night ? NIGHT : CREAM;
  const min = Math.min(width, height);
  let mark;
  if (night) {
    mark = await resizeGlyph(gl, Math.round(min * 0.30));
  } else {
    mark = await roundedIcon(gl, Math.round(min * 0.26), 0.22);
  }
  return sharp({
    create: { width, height, channels: 3, background: base }
  })
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function main() {
  const gl = await glyph();

  for (const [density, size] of Object.entries(LAUNCHER)) {
    const dir = path.join(res, 'mipmap-' + density);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), await roundedIcon(gl, size, 0.22));
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), await circleIcon(gl, size));
  }

  for (const [density, size] of Object.entries(FOREGROUND)) {
    const dir = path.join(res, 'mipmap-' + density);
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), await foreground(gl, size));
  }

  const dirs = fs.readdirSync(res).filter((name) => name.startsWith('drawable'));
  let splashCount = 0;

  for (const name of dirs) {
    const file = path.join(res, name, 'splash.png');
    if (!fs.existsSync(file)) continue;

    const meta = await sharp(file).metadata();
    fs.writeFileSync(file, await splash(gl, meta.width, meta.height, false));

    let nightDir;
    if (name === 'drawable') nightDir = 'drawable-night';
    else if (name.startsWith('drawable-port-')) nightDir = 'drawable-port-night-' + name.slice('drawable-port-'.length);
    else if (name.startsWith('drawable-land-')) nightDir = 'drawable-land-night-' + name.slice('drawable-land-'.length);
    else continue;

    const nightPath = path.join(res, nightDir);
    fs.mkdirSync(nightPath, { recursive: true });
    fs.writeFileSync(path.join(nightPath, 'splash.png'), await splash(gl, meta.width, meta.height, true));
    splashCount++;
  }

  fs.writeFileSync(
    path.join(res, 'values', 'ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#17150F</color>\n</resources>\n'
  );

  console.log('icons: ' + Object.keys(LAUNCHER).length + ' densities, splash: ' + splashCount + ' sizes (light + night)');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

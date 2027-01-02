import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

/*
 * Makes every logo and icon of the website, the Admin Panel and the app from three files:
 *   brand/logo.png     the logo, on a transparent background
 *   brand/icon.png     the part of the logo that is still clear as a small app icon
 *   brand/brand.json   the names
 */

const names = JSON.parse(await readFile('brand/brand.json', 'utf8'));
if (!names.name || !names.short_name || !names.app_label) {
  console.error('brand/brand.json needs "name", "short_name" and "app_label".');
  process.exit(1);
}

const LOGO = 'brand/logo.png';
const ICON = 'brand/icon.png';
const shapeOf = async (file: string) => {
  const { width, height } = await sharp(file).metadata();
  return width / height;
};

/** Puts a picture in the middle of a new one. `share` is how much of the space it may fill. */
async function place(file: string, width: number, height: number, { share = 1, white = false } = {}) {
  const picture = await sharp(file).resize(Math.round(width * share), Math.round(height * share), { fit: 'inside' }).toBuffer();
  const made = sharp({ create: { width, height, channels: 4, background: { r: 255, g: 255, b: 255, alpha: white ? 1 : 0 } } }).composite([{ input: picture }]);
  return (white ? made.removeAlpha() : made).png({ compressionLevel: 9 }).toBuffer();
}

async function save(file: string, picture: Buffer) {
  await writeFile(file, picture);
  console.log(file);
}

const logoHeight = 320;
const logoWidth = Math.round(logoHeight * (await shapeOf(LOGO)));
const logo = await place(LOGO, logoWidth, logoHeight);

await save('public/brand/logo.png', logo);
await save('public/brand/mark.png', await place(ICON, 248, Math.round(248 / (await shapeOf(ICON)))));
await save('public/brand/favicon.png', await place(ICON, 96, 96));
await save('public/brand/touch-icon.png', await place(ICON, 180, 180, { share: 0.88, white: true }));

// Some browsers always ask for favicon.ico. Such a file may simply contain a PNG.
const small = await place(ICON, 48, 48);
const head = Buffer.alloc(22);
head.set([0, 0, 1, 0, 1, 0, 48, 48, 0, 0, 1, 0, 32, 0]);
head.writeUInt32LE(small.length, 14);
head.writeUInt32LE(head.length, 18);
await save('public/favicon.ico', Buffer.concat([head, small]));

// On a live server only the backend folder exists.
if (existsSync('../mobile/assets')) {
  await save('../mobile/assets/logo.png', logo);
  await save('../mobile/assets/splash.png', await place(LOGO, 1024, 1024, { share: 0.9 }));
  await save('../mobile/assets/icon.png', await place(ICON, 1024, 1024, { share: 0.88, white: true }));
  // Android cuts its icons into a circle, so only the middle is always visible.
  await save('../mobile/assets/adaptive-icon.png', await place(ICON, 1024, 1024, { share: 0.6 }));
  await save('../mobile/assets/favicon.png', await place(ICON, 96, 96));
  const shape = Math.round((logoWidth / logoHeight) * 10_000) / 10_000;
  await save('../mobile/brand.json', Buffer.from(`${JSON.stringify({ ...names, logo_shape: shape }, null, 4)}\n`));
}

console.log('\nDone. The app shows the change after a new app build, a live server after "npm run build".');

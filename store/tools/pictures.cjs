// Makes the pictures for Google Play and the App Store from pictures of the app:
//   node store/tools/pictures.cjs <folder with iphone/screens and android/screens from the release "app-screens">
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '../..');
const from = path.resolve(process.argv[2]);
const data = (file, type = 'image/png') => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
const font = (weight) => data(path.join(root, `mobile/node_modules/@expo-google-fonts/figtree/${weight}/Figtree_${weight}.ttf`), 'font/ttf');
const FONT = `@font-face{font-family:F;font-weight:700;src:url(${font('700Bold')})}@font-face{font-family:F;font-weight:500;src:url(${font('500Medium')})}*{margin:0;box-sizing:border-box;font-family:F}`;

const BLUE = ['#0069A8', '#fff'], NAVY = ['#0A2F49', '#fff'], LIME = ['#A5E02A', '#0E1A24'];
const PAGES = [
  ['06-home', 'Your family’s tennis in one place', BLUE],
  ['07-book', 'Find a trial or class near you', LIME],
  ['10-ticket', 'Your place, booked in a minute', NAVY],
  ['14-membership', 'Every membership at a glance', BLUE],
  ['47-paid', 'Pay safely and keep the receipt', LIME],
  ['12-messages', 'Never miss a change', NAVY],
];

const page = (picture, title, [back, ink], w, h) => `<style>${FONT}
body{width:${w}px;height:${h}px;background:${back};overflow:hidden;position:relative}
h1{color:${ink};font-weight:700;font-size:${w * 0.083}px;line-height:1.08;letter-spacing:-.025em;text-align:center;text-wrap:balance;padding:${h * 0.052}px ${w * 0.08}px 0}
.line{position:absolute;border:${w * 0.012}px solid ${ink};opacity:.13;border-radius:50%;width:${w * 1.25}px;height:${w * 1.25}px;left:${w * 0.45}px;top:${h * 0.3}px}
.phone{position:absolute;left:50%;transform:translateX(-50%);top:${h * 0.205}px;width:${Math.min(w * 0.8, h * 0.44)}px;border:${w * 0.017}px solid #0E1A24;border-radius:${w * 0.115}px;overflow:hidden;background:#fff}
.phone img{display:block;width:100%}</style><div class="line"></div><h1>${title}</h1><div class="phone"><img src="${picture}"></div>`;

(async () => {
  const browser = await chromium.launch();
  const save = async (html, w, h, file) => {
    const tab = await browser.newPage({ viewport: { width: w, height: h } });
    await tab.setContent(html);
    await tab.evaluate(() => document.fonts.ready);
    await tab.screenshot({ path: path.join(root, 'store', file) });
    await tab.close();
  };
  for (const [index, [name, title, colours]] of PAGES.entries()) {
    const file = `${index + 1}-${name.slice(3)}.png`;
    await save(page(data(`${from}/iphone/screens/${name}.png`), title, colours, 1320, 2868), 1320, 2868, `app-store/${file}`);
    await save(page(data(`${from}/android/screens/${name}.png`), title, colours, 1080, 2160), 1080, 2160, `google-play/${file}`);
  }
  const logo = data(path.join(root, 'backend/public/brand/logo.png'));
  await save(`<style>${FONT}body{width:1024px;height:500px;background:#0069A8;overflow:hidden;position:relative}
    .line{position:absolute;border:12px solid #fff;opacity:.14;border-radius:50%;width:760px;height:760px;left:560px;top:-90px}
    .logo{position:absolute;left:64px;top:62px;background:#fff;border-radius:28px;padding:20px 26px}.logo img{display:block;height:104px}
    h1{position:absolute;left:64px;top:252px;width:520px;color:#fff;font-weight:700;font-size:56px;line-height:1.06;letter-spacing:-.025em}
    .phone{position:absolute;right:86px;top:58px;width:270px;border:7px solid #0E1A24;border-radius:42px;overflow:hidden}.phone img{display:block;width:100%}</style>
    <div class="line"></div><div class="logo"><img src="${logo}"></div><h1>Trials, classes and memberships</h1><div class="phone"><img src="${data(`${from}/iphone/screens/06-home.png`)}"></div>`, 1024, 500, 'google-play/feature-graphic.png');
  await save(`<style>*{margin:0}img{display:block;width:512px;height:512px}</style><img src="${data(path.join(root, 'mobile/assets/icon.png'))}">`, 512, 512, 'google-play/icon.png');
  await browser.close();
})();

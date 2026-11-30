// The 1.6 app icon options (tools/icon16.js), drawn inside the game page and saved at 1024 by 1024:
// `node tools/make_icons16.mjs [out-folder] [only,...]` with the dev server on port 5410.
// The PNGs keep an alpha channel from the canvas: flatten them (tools/flatten.py) before Apple.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { openTab } = await import(pathToFileURL('C:/Users/Samjo/OneDrive/Desktop/MineToAustralia/scripts/trailer/cdp.mjs').href);
const out = process.argv[2] || 'App Store 1.6/icons';
const only = (process.argv[3] || '').split(',').filter(Boolean).map(Number);
mkdirSync(out, { recursive: true });

const t = await openTab({ width: 600, height: 800, scale: 1, headless: true });
await t.send('Page.navigate', { url: 'http://localhost:5410/?icons=1' });
await t.sleep(6000);
await t.evaluate(`(async () => { const x = await (await fetch('/tools/icon16.js?t=' + Date.now())).text(); (0, eval)(x); return 1; })()`);
const n = await t.evaluate('ICON16.count');
for (let i = 1; i <= n; i++) {
  if (only.length && !only.includes(i)) continue;
  const url = await t.evaluate(`ICON16.render(${i})`);
  writeFileSync(`${out}/option-${i}.png`, Buffer.from(String(url).split(',')[1], 'base64'));
  console.log('option', i);
}
if (t.errors && t.errors.length) console.log('errors', t.errors);
await t.close();
process.exit(0);

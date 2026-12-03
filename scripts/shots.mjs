// 提案資料用に、市の現行ページとサンプルサイトの画面を撮る（docs/shots/）。
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB = path.join(ROOT, 'public');
const OUT = path.join(ROOT, 'docs', 'shots');
await fs.mkdir(OUT, { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try {
    const buf = await fs.readFile(path.join(PUB, p));
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(buf);
  } catch { res.writeHead(404); res.end(); }
}).listen(4173);

const { items } = JSON.parse(await fs.readFile(path.join(ROOT, 'data/listings.json'), 'utf8'));
const pick = items.find((i) => i.id === '売246') || items[0];
const browser = await chromium.launch();
const shots = [
  ['before-list', 'https://www.city.hokuto.yamanashi.jp/teijyu_ijyu/bank/bukkenn/', 'desk'],
  ['before-detail', pick.officialUrl, 'desk'],
  ['before-list-sp', 'https://www.city.hokuto.yamanashi.jp/teijyu_ijyu/bank/bukkenn/', 'sp'],
  ['before-detail-sp', pick.officialUrl, 'sp'],
  ['after-list', 'http://localhost:4173/index.html', 'desk'],
  ['after-filter', 'http://localhost:4173/index.html', 'desk', async (pg) => { await pg.check('#f-kominka'); await pg.evaluate(() => document.getElementById('list').scrollIntoView()); }],
  ['after-detail', `http://localhost:4173/b/${pick.pageId}.html`, 'desk'],
  ['after-detail-eye', `http://localhost:4173/b/${pick.pageId}.html`, 'desk', async (pg) => { await pg.evaluate(() => document.querySelector('.facts').scrollIntoView()); }],
  ['after-list-sp', 'http://localhost:4173/index.html', 'sp'],
  ['after-detail-sp', `http://localhost:4173/b/${pick.pageId}.html`, 'sp'],
];
for (const [name, url, dev, fn] of shots) {
  const ctx = await browser.newContext(
    dev === 'sp'
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ja-JP' }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'ja-JP' }
  );
  const pg = await ctx.newPage();
  try {
    await pg.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await pg.waitForTimeout(800);
    if (fn) { await fn(pg); await pg.waitForTimeout(600); }
    await pg.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80 });
    // 縦長の全体像も撮っておく（現行ページの長さを見せる用）
    if (name.startsWith('before-list')) await pg.screenshot({ path: path.join(OUT, name + '-full.jpg'), type: 'jpeg', quality: 60, fullPage: true });
    console.log('shot', name);
  } catch (e) {
    console.warn('failed', name, e.message);
  }
  await ctx.close();
}
await browser.close();
server.close();

// 設定（config/site.json）のアダプターで物件を集め、画像を整えて data/listings.json に書く。
// GitHub Actions から毎朝実行する。
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const IMG_DIR = path.join(ROOT, 'public', 'img');
const cfg = JSON.parse(await fs.readFile(path.join(ROOT, 'config/site.json'), 'utf8'));
const UA = 'Mozilla/5.0 (compatible; akiya-bank-sample/1.0)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getBuf(src) {
  if (!/^https?:/.test(src)) return fs.readFile(path.resolve(ROOT, src)); // 手入力（CSV）の写真
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(src, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error(res.status + ' ' + src);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (i === 2) throw e;
      await sleep(1500 * (i + 1));
    }
  }
}

async function saveImages(item) {
  const dir = path.join(IMG_DIR, item.id);
  await fs.mkdir(dir, { recursive: true });
  let i = 0;
  for (const p of item.photos.slice(0, 16)) {
    const base = String(i).padStart(2, '0');
    const big = path.join(dir, base + '.jpg');
    const sm = path.join(dir, base + 's.jpg');
    p.file = `img/${item.id}/${base}.jpg`;
    p.thumb = `img/${item.id}/${base}s.jpg`;
    i++;
    try {
      await fs.access(sm);
      continue; // 取得済み
    } catch {}
    try {
      const buf = await getBuf(p.src);
      const img = sharp(buf).rotate();
      await img.clone().resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 74, mozjpeg: true }).toFile(big);
      await img.clone().resize({ width: 560, withoutEnlargement: true }).jpeg({ quality: 70, mozjpeg: true }).toFile(sm);
      await sleep(250);
    } catch (e) {
      console.warn('image failed', p.src, e.message);
      p.file = p.thumb = null;
    }
  }
}

const { fetchListings } = await import(`./sources/${cfg.source.adapter}.mjs`);
const items = await fetchListings(cfg, ROOT);
for (const it of items) {
  await saveImages(it);
  console.log(it.id, it.priceLabel, it.place, it.photos.length + ' photos');
}
await fs.writeFile(
  path.join(ROOT, 'data', 'listings.json'),
  JSON.stringify({ source: cfg.source.listUrl, fetchedAt: new Date().toISOString(), items }, null, 1)
);
console.log('saved', items.length);

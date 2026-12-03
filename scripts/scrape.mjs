// 北杜市公式サイトの空き家バンク物件ページを読み、data/listings.json と画像を作る。
// GitHub Actions から毎日実行する（市サイトに物件が載れば翌朝には反映される）。
import * as cheerio from 'cheerio';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ORIGIN = 'https://www.city.hokuto.yamanashi.jp';
const LIST = ORIGIN + '/teijyu_ijyu/bank/bukkenn/';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const IMG_DIR = path.join(ROOT, 'public', 'img');
const UA = 'Mozilla/5.0 (compatible; hokuto-akiya-sample/1.0)';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, type = 'text') {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error(res.status + ' ' + url);
      return type === 'buf' ? Buffer.from(await res.arrayBuffer()) : await res.text();
    } catch (e) {
      if (i === 2) throw e;
      await sleep(1500 * (i + 1));
    }
  }
}
const clean = (s) => (s || '').replace(/[\s　]+/g, ' ').trim();
const num = (s) => (s ? parseFloat(String(s).replace(/,/g, '')) : null);

function parseYear(s) {
  if (!s) return { year: null, label: '不明' };
  const t = s.replace(/\s/g, '');
  const era = { 明治: 1867, 大正: 1911, 昭和: 1925, 平成: 1988, 令和: 2018 };
  const m = t.match(/(明治|大正|昭和|平成|令和)(\d+|元)年/);
  if (m) return { year: era[m[1]] + (m[2] === '元' ? 1 : +m[2]), label: t };
  const y = t.match(/(19|20)\d\d/);
  if (y) return { year: +y[0], label: t };
  const old = t.match(/築約?(\d+)年/);
  if (old) return { year: new Date().getFullYear() - +old[1], label: t, approx: true };
  if (/大正/.test(t)) return { year: 1920, label: t, approx: true };
  return { year: null, label: t };
}

function parseArea(s) {
  if (!s) return { m2: null, tsubo: null, raw: '' };
  const m2 = s.match(/([\d,.]+)\s*(?:平米|㎡|m2)/);
  const ts = s.match(/([\d,.]+)\s*坪/);
  const m = m2 ? num(m2[1]) : null;
  return { m2: m, tsubo: ts ? num(ts[1]) : m ? Math.round((m / 3.30579) * 10) / 10 : null, raw: clean(s) };
}

async function listIds() {
  const $ = cheerio.load(await get(LIST));
  const out = [];
  $('article a[href*="/teijyu_ijyu/bank/bukkenn/"]').each((_, a) => {
    const href = $(a).attr('href');
    const m = href.match(/bukkenn\/(\d+)\.html/);
    if (!m) return;
    out.push({
      pageId: m[1],
      url: new URL(href, ORIGIN).href,
      cardTitle: clean($(a).find('h3').text()),
      place: clean($(a).find('.bukken_place').text().replace('場所', '')),
      cats: $(a).find('.bukken_cat span').map((_, s) => clean($(s).text())).get(),
      isNew: /NEW/i.test($(a).find('h3').text()),
    });
  });
  return out;
}

async function detail(card) {
  const $ = cheerio.load(await get(card.url));
  const body = $('article.body').first();
  const title = clean($('h1').first().text());
  const no = (title.match(/【([^】]+)】/) || [])[1] || card.pageId;
  const secByHead = (h) =>
    body.find('section').filter((_, s) => clean($(s).find('h2,h3').first().text()) === h).first();
  const lis = (sec) => sec.find('li').map((_, li) => clean($(li).text())).get();

  const intro = lis(secByHead('物件の紹介'));
  const introText = intro.length ? intro : [clean(secByHead('物件の紹介').find('article').text())].filter(Boolean);
  const gaiyou = lis(secByHead('概要'));
  const kv = {};
  for (const line of gaiyou) {
    const m = line.match(/^([^：:]+)[：:](.+)$/);
    if (m) kv[m[1].trim()] = m[2].trim();
  }
  const state = {};
  secByHead('物件の状態').find('tr').each((_, tr) => {
    state[clean($(tr).find('th').text())] = clean($(tr).find('td').text());
  });
  const otherText = secByHead('その他').find('p').map((_, p) => clean($(p).text())).get();
  const notes = otherText.filter((t) => /^※|優先|対象|補助金/.test(t) && !/電話番号|メール/.test(t));

  const photos = [];
  body.find('section.Akiya-Madori figure a, section.Akiya-Syashin figure a').each((_, a) => {
    const href = $(a).attr('href');
    if (!href || !/\.(jpe?g|png)$/i.test(href)) return;
    const sec = $(a).closest('section').hasClass('Akiya-Madori') ? 'plan' : 'photo';
    photos.push({ kind: sec, caption: clean($(a).find('figcaption').text()), src: new URL(href, ORIGIN).href });
  });
  const docs = [];
  secByHead('資料').find('a').each((_, a) => {
    docs.push({ label: clean($(a).text()), href: new URL($(a).attr('href'), ORIGIN).href });
  });

  const priceKey = Object.keys(kv).find((k) => /価格/.test(k));
  const priceRaw = priceKey ? kv[priceKey] : '';
  const isRent = /賃貸/.test(gaiyou.join(' ') + card.cats.join(' ')) || /^貸/.test(no);
  const pm = priceRaw.replace(/,/g, '').match(/([\d.]+)\s*万/);
  const all = [title, card.place, ...introText, ...notes, ...gaiyou].join(' ');

  return {
    id: no,
    pageId: card.pageId,
    officialUrl: card.url,
    isNew: card.isNew,
    deal: isRent ? '賃貸' : '売買',
    price: pm ? +pm[1] : null, // 万円（賃貸は月額）
    priceLabel: priceRaw,
    town: (card.cats.find((c) => /町$/.test(c)) || card.place.match(/^[^町]+町/)?.[0] || '').trim(),
    place: card.place.replace(/※.*/, '').trim(),
    land: parseArea(kv['土地']),
    building: parseArea(kv['建物']),
    farmland: kv['農地'] || null,
    built: parseYear(kv['建築年']),
    intro: introText,
    repair: { level: state['補修程度'] || '', payer: state['費用負担'] || '', points: state['補修箇所'] || '' },
    notes,
    hazard: {
      yellow: /イエローゾーン/.test(all),
      red: /レッドゾーン/.test(all),
      flood: /洪水/.test(all) || docs.some((d) => /洪水/.test(d.label)),
    },
    cats: card.cats,
    photos,
    docs,
  };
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
      const buf = await get(p.src, 'buf');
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

const cards = await listIds();
console.log('listings on official page:', cards.length);
const items = [];
for (const c of cards) {
  const it = await detail(c);
  await saveImages(it);
  items.push(it);
  console.log(it.id, it.priceLabel, it.place, it.photos.length + ' photos');
  await sleep(400);
}
await fs.writeFile(
  path.join(ROOT, 'data', 'listings.json'),
  JSON.stringify({ source: LIST, fetchedAt: new Date().toISOString(), items }, null, 1)
);
console.log('saved', items.length);

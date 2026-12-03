// 自治体から Excel（CSVで保存）と写真フォルダを受け取って載せるアダプター。
// data/manual/listings.csv … 1行1物件（見出しは data/manual/listings.example.csv と同じ）
// data/manual/photos/<番号>/*.jpg … 写真。ファイル名（拡張子なし）が写真の説明になる。名前に「間取り」を含むものは間取り図として扱う
import fs from 'node:fs/promises';
import path from 'node:path';

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((v) => v.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || '').trim()])));
}
const num = (s) => (s ? parseFloat(String(s).replace(/,/g, '')) : null);
const era = { 明治: 1867, 大正: 1911, 昭和: 1925, 平成: 1988, 令和: 2018 };
function year(s) {
  const m = s.match(/(明治|大正|昭和|平成|令和)(\d+|元)年/);
  if (m) return era[m[1]] + (m[2] === '元' ? 1 : +m[2]);
  const y = s.match(/(19|20)\d\d/);
  return y ? +y[0] : null;
}

export async function fetchListings(cfg, ROOT) {
  const dir = path.join(ROOT, 'data/manual');
  const text = (await fs.readFile(path.join(dir, 'listings.csv'), 'utf8')).replace(/^﻿/, '');
  const items = [];
  for (const r of parseCsv(text)) {
    const id = r['番号'];
    if (!id) continue;
    let files = [];
    try { files = (await fs.readdir(path.join(dir, 'photos', id))).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort(); } catch {}
    const land = num(r['土地㎡']), bld = num(r['建物㎡']);
    const hz = r['ハザード'] || '';
    items.push({
      id,
      pageId: encodeURIComponent(id).replace(/%/g, ''),
      officialUrl: r['公式ページURL'] || cfg.source.listUrl,
      isNew: /^(はい|1|新着)$/.test(r['新着'] || ''),
      deal: /賃貸|貸/.test(r['種別']) ? '賃貸' : '売買',
      price: num(r['価格（万円）']),
      priceLabel: r['価格（万円）'] ? `${/賃貸|貸/.test(r['種別']) ? '月額' : ''}${r['価格（万円）']}万円` : '要相談',
      town: r['地区'],
      place: r['所在地'] || r['地区'],
      land: { m2: land, tsubo: land ? Math.round((land / 3.30579) * 10) / 10 : null },
      building: { m2: bld, tsubo: bld ? Math.round((bld / 3.30579) * 10) / 10 : null },
      farmland: r['農地'] || null,
      built: { year: year(r['建築年'] || ''), label: r['建築年'] || '不明' },
      intro: (r['紹介'] || '').split(/[|｜]/).map((s) => s.trim()).filter(Boolean),
      repair: { level: r['補修'] || '', payer: '', points: '' },
      notes: (r['注意'] || '').split(/[|｜]/).map((s) => s.trim()).filter(Boolean),
      hazard: { yellow: /イエロー|土砂災害警戒/.test(hz), red: /レッド|特別警戒/.test(hz), flood: /洪水|浸水/.test(hz) },
      cats: [r['地区']],
      photos: files.map((f) => ({
        kind: /間取/.test(f) ? 'plan' : 'photo',
        caption: f.replace(/\.[^.]+$/, '').replace(/^\d+[_\-\s]*/, ''),
        src: path.join('data/manual/photos', id, f),
      })),
      docs: [],
    });
  }
  return items;
}

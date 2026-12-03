// data/listings.json と data/notes.json から public/ に静的サイトを書き出す。
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB = path.join(ROOT, 'public');
const { items: raw, fetchedAt, source } = JSON.parse(await fs.readFile(path.join(ROOT, 'data/listings.json'), 'utf8'));
const notes = JSON.parse(await fs.readFile(path.join(ROOT, 'data/notes.json'), 'utf8'));
const cfg = JSON.parse(await fs.readFile(path.join(ROOT, 'config/site.json'), 'utf8'));
const CITY = cfg.city;
const AREA = cfg.areaLabel || '地区';
const NOW_YEAR = 2026;
const TOWNS = cfg.areas;
const CONTACT = cfg.contact;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmtYen = (it) =>
  it.price == null ? esc(it.priceLabel) : it.deal === '賃貸' ? `月${it.price.toLocaleString()}<small>万円</small>` : `${it.price.toLocaleString()}<small>万円</small>`;
const tsubo = (a) => (a?.tsubo ? `${Math.round(a.tsubo)}坪` : '—');
const m2 = (a) => (a?.m2 ? `${a.m2.toLocaleString()}㎡` : '');

function enrich(it) {
  const n = notes[it.id] || {};
  const text = [...it.intro, ...it.notes, it.built.label].join(' ');
  const age = it.built.year ? NOW_YEAR - it.built.year : null;
  const kominka = /古民家/.test(text) || (it.built.year && it.built.year <= 1945) || /大正|築約?100|築100年以上/.test(it.built.label);
  const views = ['富士山', '八ヶ岳', '南アルプス', '甲斐駒', '茅ヶ岳'].filter((v) => text.includes(v));
  let kind = '住宅';
  for (const [re, k] of [
    [/ペンション/, '元ペンション'],
    [/動物病院/, '元動物病院'],
    [/ログハウス/, 'ログハウス'],
    [/店舗/, '店舗付き住宅'],
    [/高床/, '高床式の家'],
    [/平屋/, '平屋'],
    [/日本家屋/, '日本家屋'],
  ])
    if (re.test(text) || re.test(it.cats.join(' ')) || (k === '店舗付き住宅' && it.photos.some((p) => /店舗/.test(p.caption)))) {
      kind = k;
      break;
    }
  if (kominka) kind = '古民家';
  const placeShort = it.place.replace(new RegExp('^' + CITY), '');
  const hazardList = [];
  if (it.hazard.red) hazardList.push({ t: '土砂災害特別警戒区域（一部）', lv: 'red' });
  if (it.hazard.yellow) hazardList.push({ t: '土砂災害警戒区域', lv: 'yellow' });
  if (it.hazard.flood) hazardList.push({ t: '洪水浸水想定区域', lv: 'yellow' });
  const neighbor = { 集落内: '近い（集落の中）', 市街地近く: 'ほどほど（市街地の近く）', 別荘地: '離れている（別荘地）', 林の中: '離れている（林の中）' }[n.setting] || '掲載情報に記載なし';
  const cover = it.photos.find((p) => p.kind === 'photo' && p.thumb) || it.photos.find((p) => p.thumb);
  return {
    ...it,
    n,
    age,
    kominka: !!kominka,
    views,
    kind,
    placeShort,
    title: `${placeShort}の${kind}`,
    hazardList,
    neighbor,
    farm: !!it.farmland || it.cats.some((c) => /農地/.test(c)),
    cover: cover?.thumb || null,
    href: `b/${it.pageId}.html`,
  };
}
const items = raw.map(enrich);

const fonts = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@600;800&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap">`;
const head = (title, desc, depth = '') => `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${cfg.sample ? '<meta name="robots" content="noindex,nofollow,noarchive">' : ''}
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${fonts}<link rel="stylesheet" href="${depth}assets/style.css"></head><body>`;
const sampleBar = cfg.sample ? `<div class="samplebar"><div class="wrap">提案用サンプル（非公式）です。物件情報は${CITY}公式サイトの掲載内容をもとに表示しています。内覧・お問い合わせは${CITY}へ。</div></div>` : '';
const header = (depth = '') => `<header class="site"><div class="wrap"><a class="brand" href="${depth}index.html"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 24" width="40" height="24"><path d="M0 24 L13 6 L19 13 L27 2 L40 24 Z" fill="currentColor"/></svg></span><span><b>${CITY} 空き家バンク</b><em>${cfg.cityEn} AKIYA BANK</em></span></a><nav><a href="${depth}index.html#list">物件をさがす</a><a href="${depth}index.html#towns">${AREA}から</a><a href="${depth}guide.html">利用の流れ</a></nav></div></header>`;
const footer = (depth = '') => `<footer class="site"><div class="wrap"><div><b>${CITY} 空き家バンク${cfg.sample ? '（提案用サンプル）' : ''}</b><p>物件情報の出典：<a href="${source}" target="_blank" rel="noopener">${cfg.source.label}</a>。最終取得 ${new Date(fetchedAt).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })}。</p><p>「設計者の目」は掲載文と写真から読み取った参考情報で、現地は確認していません。</p></div><div><p>制作：未来エージェンシー株式会社</p><p><a href="${depth}guide.html">利用の流れ</a></p></div></div></footer>`;

function card(it) {
  const tags = [];
  if (it.isNew) tags.push('<span class="tag new">新着</span>');
  if (it.kominka) tags.push('<span class="tag kominka">古民家</span>');
  if (it.farm) tags.push('<span class="tag">農地付き</span>');
  if (it.views.length) tags.push(`<span class="tag">${esc(it.views[0])}の眺め</span>`);
  if (it.hazardList.length) tags.push(`<span class="tag warn">${it.hazard.red ? 'レッドゾーン一部' : it.hazard.yellow ? '土砂警戒区域' : '洪水想定'}</span>`);
  return `<a class="card" href="${it.href}" data-id="${esc(it.id)}">
<div class="ph">${it.cover ? `<img src="${it.cover}" alt="${esc(it.title)}の外観" loading="lazy">` : ''}<span class="no">${esc(it.id)}</span></div>
<div class="cb"><div class="price">${fmtYen(it)}</div><h3>${esc(it.title)}</h3>
<dl class="mini"><div><dt>土地</dt><dd>${tsubo(it.land)}</dd></div><div><dt>建物</dt><dd>${tsubo(it.building)}</dd></div><div><dt>築</dt><dd>${it.age != null ? `${it.age}年` : esc(it.built.label.replace(/[（(].*$/, '')) || '不明'}</dd></div></dl>
<div class="tags">${tags.join('')}</div></div></a>`;
}

const counts = Object.fromEntries(TOWNS.map((t) => [t, items.filter((i) => i.town === t).length]));
const nK = items.filter((i) => i.kominka).length;
const updated = new Date(fetchedAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric' });

const indexHtml = `${head(`${CITY} 空き家バンク${cfg.sample ? '（提案用サンプル）' : ''}`, `${CITY}の空き家バンク掲載物件を、${AREA}・価格・古民家・ハザードで探せるサイト`)}
${sampleBar}${header()}
<section class="hero"><div class="wrap hero-in">
<div><p class="eyebrow">${cfg.heroEyebrow}</p><h1>${cfg.heroTitle}</h1>
<p class="lead">${CITY}の空き家バンクに載っている物件を、${AREA}・価格・築年・ハザードで絞り込めます。古民家かどうか、集落の中か、どれくらい手を入れる家か。設計者の目で読んだメモも付けました。</p></div>
<dl class="stats"><div><dt>掲載中</dt><dd>${items.length}<small>件</small></dd></div><div><dt>古民家</dt><dd>${nK}<small>件</small></dd></div><div><dt>更新</dt><dd class="d">${updated}</dd></div></dl>
</div></section>

<section class="towns" id="towns"><div class="wrap"><h2 class="sec">${AREA}からさがす</h2><div class="town-grid">
${TOWNS.map((t) => `<button class="town" data-town="${t}" ${counts[t] ? '' : 'disabled'}><b>${t.replace(/[町村区]$/, '')}</b><span>${counts[t]}件</span></button>`).join('')}
</div></div></section>

<section class="list" id="list"><div class="wrap">
<div class="filters" role="search">
<div class="row">
<div class="seg" role="radiogroup" aria-label="種別"><button class="on" data-deal="">すべて</button><button data-deal="売買">買う</button><button data-deal="賃貸">借りる</button></div>
<label class="sel"><span>${AREA}</span><select id="f-town"><option value="">すべての${AREA}</option>${TOWNS.map((t) => `<option value="${t}">${t}（${counts[t]}）</option>`).join('')}</select></label>
<label class="sel"><span>価格</span><select id="f-price"><option value="">指定なし</option><option value="0-500">500万円未満</option><option value="500-1000">500〜1,000万円</option><option value="1000-2000">1,000〜2,000万円</option><option value="2000-99999">2,000万円以上</option></select></label>
<label class="sel"><span>並び順</span><select id="f-sort"><option value="new">新着順</option><option value="price">価格の安い順</option><option value="land">敷地の広い順</option><option value="old">築年の古い順</option></select></label>
<label class="q"><input id="f-q" type="search" placeholder="地名・キーワード（例：薪ストーブ、眺望）"></label>
</div>
<div class="row chips">
<label><input type="checkbox" id="f-kominka">古民家</label>
<label><input type="checkbox" id="f-small">手直しが少ない</label>
<label><input type="checkbox" id="f-farm">農地付き</label>
<label><input type="checkbox" id="f-view">眺望あり</label>
<label><input type="checkbox" id="f-safe">ハザード記載なし</label>
<label><input type="checkbox" id="f-wide">敷地300坪以上</label>
<label><input type="checkbox" id="f-fav">保存した物件</label>
</div></div>
<p class="result"><b id="count">${items.length}</b>件 <button id="reset" class="link">条件をクリア</button></p>
<div class="grid" id="grid">${items.map(card).join('\n')}</div>
<p class="empty" id="empty" hidden>条件に合う物件がありません。条件を少しゆるめてみてください。</p>
</div></section>
${footer()}
<script>window.AKIYA=${JSON.stringify(
  items.map((i) => ({
    id: i.id, deal: i.deal, town: i.town, price: i.price, land: i.land.tsubo, year: i.built.year, kominka: i.kominka,
    small: i.n.scale === '小', farm: i.farm, view: i.views.length > 0, safe: !i.hazardList.length,
    q: [i.id, i.title, i.place, ...i.intro, i.n.comment || '', ...i.photos.map((p) => p.caption)].join(' '),
  }))
)}</script><script src="assets/app.js"></script></body></html>`;

function detailHtml(it) {
  const photos = it.photos.filter((p) => p.kind === 'photo' && p.file);
  const plans = it.photos.filter((p) => p.kind === 'plan' && p.file);
  const scaleTxt = { 小: '小さい（設備の交換など）', 中: '中くらい（内装・水回りの一部）', 大: '大きい（全体の改修が前提）' }[it.n.scale] || '—';
  const freeTxt = { 高: '変えやすい（柱と梁で支える古い造り・広い間取り）', 中: 'ふつう', 低: '変えにくい（ログ壁・賃貸など）' }[it.n.freedom] || '—';
  const meter = (v, map) => `<span class="meter" data-v="${map[v] ?? 0}"><i></i><i></i><i></i></span>`;
  return `${head(`${it.title}（${it.id}）｜${CITY} 空き家バンク`, `${it.place} ${it.priceLabel} 土地${tsubo(it.land)} 建物${tsubo(it.building)}`, '../')}
${sampleBar}${header('../')}
<main class="detail"><div class="wrap">
<nav class="crumb"><a href="../index.html">物件一覧</a> / <a href="../index.html#town=${encodeURIComponent(it.town)}">${esc(it.town)}</a> / ${esc(it.id)}</nav>
<div class="d-head"><div><p class="eyebrow">${esc(it.id)}・${esc(it.deal)}${it.isNew ? '・新着' : ''}</p><h1>${esc(it.title)}</h1><p class="addr">${CITY}${esc(it.place.replace(new RegExp('^' + CITY), ''))}</p></div>
<div class="d-price">${fmtYen(it)}<button class="fav" data-id="${esc(it.id)}" aria-pressed="false">保存する</button></div></div>

<div class="gallery" id="gallery">${photos.map((p, i) => `<figure><img src="../${p.file}" alt="${esc(p.caption)}" ${i ? 'loading="lazy"' : ''}><figcaption>${esc(p.caption)}</figcaption></figure>`).join('')}</div>
<div class="gnav"><button data-g="-1" aria-label="前の写真">←</button><span id="gpos">1 / ${photos.length}</span><button data-g="1" aria-label="次の写真">→</button></div>

<div class="d-body">
<div class="d-main">
<section class="facts"><h2 class="sec">概要</h2><dl>
<div><dt>価格</dt><dd>${esc(it.priceLabel)}</dd></div>
<div><dt>土地</dt><dd>${tsubo(it.land)} <small>${m2(it.land)}</small></dd></div>
<div><dt>建物</dt><dd>${tsubo(it.building)} <small>${m2(it.building)}</small></dd></div>
<div><dt>建築年</dt><dd>${esc(it.built.label)}${it.age != null && !/築/.test(it.built.label) ? ` <small>築${it.age}年</small>` : ''}</dd></div>
${it.farmland ? `<div><dt>農地</dt><dd>${esc(it.farmland)}</dd></div>` : ''}
<div><dt>補修</dt><dd>${esc([it.repair.level, it.repair.points].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('／') || '記載なし')}${it.repair.payer ? ` <small>費用：${esc(it.repair.payer)}</small>` : ''}</dd></div>
</dl></section>

<section class="eye"><h2 class="sec">設計者の目</h2><p class="eye-note">掲載文と写真から読んだ参考メモです。現地は確認していません。</p>
<dl>
<div><dt>立地</dt><dd>${esc(it.n.setting || '記載なし')}</dd></div>
<div><dt>近所との距離</dt><dd>${esc(it.neighbor)}</dd></div>
<div><dt>改修の規模</dt><dd>${meter(it.n.scale, { 小: 1, 中: 2, 大: 3 })}${esc(scaleTxt)}</dd></div>
<div><dt>間取りの自由度</dt><dd>${meter(it.n.freedom, { 低: 1, 中: 2, 高: 3 })}${esc(freeTxt)}</dd></div>
<div><dt>古民家</dt><dd>${it.kominka ? 'はい（築年・掲載文から）' : 'いいえ'}</dd></div>
<div><dt>眺め</dt><dd>${it.views.length ? esc(it.views.join('・')) : '記載なし'}</dd></div>
<div><dt>ハザード</dt><dd>${it.hazardList.length ? it.hazardList.map((h) => `<span class="hz ${h.lv}">${esc(h.t)}</span>`).join(' ') : '掲載情報に記載なし'} <a href="https://disaportal.gsi.go.jp/" target="_blank" rel="noopener">重ねるハザードマップで確かめる</a></dd></div>
</dl>
${it.n.comment ? `<p class="comment">${esc(it.n.comment)}</p>` : ''}
</section>

<section><h2 class="sec">市の掲載情報</h2><ul class="intro">${it.intro.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
${it.notes.length ? `<ul class="notes">${it.notes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</section>

${plans.length ? `<section><h2 class="sec">間取り</h2><div class="plans">${plans.map((p) => `<a href="../${p.file}" target="_blank"><img src="../${p.file}" alt="${esc(p.caption)}" loading="lazy"></a>`).join('')}</div></section>` : ''}
</div>

<aside class="d-side">
<div class="contact"><h2>内覧・お問い合わせ</h2>
<p>この物件の窓口は<b>${CONTACT.name}</b>です。内覧には空き家バンクの利用登録が必要です。</p>
<ol><li><a href="${CONTACT.register}" target="_blank" rel="noopener">利用登録の方法を見る</a></li><li>登録後、電話かフォームで物件番号「${esc(it.id)}」を伝える</li></ol>
<p class="tel">電話 <span>${CONTACT.tel}</span></p>
<p class="mail">メール <span>${CONTACT.mail}</span></p>
<a class="btn" href="${CONTACT.form}" target="_blank" rel="noopener">問い合わせフォーム（${CONTACT.name}）</a>
</div>
<div class="side-links">
<a href="${it.officialUrl}" target="_blank" rel="noopener">${CONTACT.name}の公式ページで見る</a>
${it.docs.map((d) => `<a href="${d.href}" target="_blank" rel="noopener">${esc(d.label)}</a>`).join('')}
<a href="https://www.google.com/maps/search/${encodeURIComponent(cfg.pref + CITY + it.place.replace(new RegExp('^' + CITY), ''))}" target="_blank" rel="noopener">地図でエリアを見る</a>
<a href="${CONTACT.subsidy}" target="_blank" rel="noopener">リフォーム補助金について</a>
</div>
</aside>
</div></div></main>
${footer('../')}<script src="../assets/app.js"></script></body></html>`;
}

const guideHtml = `${head(`利用の流れ｜${CITY} 空き家バンク`, `${CITY}空き家バンクで物件を探して内覧するまでの流れ`)}
${sampleBar}${header()}
<main class="detail guide"><div class="wrap narrow">
<p class="eyebrow">利用の流れ</p><h1>見つけてから、内覧まで</h1>
<ol class="steps">
<li><h3>物件をさがす</h3><p>このサイトで町・価格・古民家などから絞り込み、気になる物件を「保存」しておきます。</p></li>
<li><h3>${CONTACT.name}に利用登録をする</h3><p>内覧には${CITY}空き家バンクの利用登録が必要です。<a href="${CONTACT.register}" target="_blank" rel="noopener">登録方法（市のページ）</a></p></li>
<li><h3>物件番号を伝えて内覧を申し込む</h3><p>電話 ${CONTACT.tel} または市の問い合わせフォームで、物件番号（例：売246）を伝えます。</p></li>
<li><h3>補助金を確かめる</h3><p>物件によっては市のリフォーム補助が使えます。<a href="${CONTACT.subsidy}" target="_blank" rel="noopener">補助金について</a></p></li>
</ol>
<p class="eye-note">${cfg.sample ? 'このサイトは提案用のサンプルです。' : ''}お問い合わせはすべて${CONTACT.name}が受け付けます。</p>
</div></main>${footer()}</body></html>`;

await fs.mkdir(path.join(PUB, 'b'), { recursive: true });
await fs.writeFile(path.join(PUB, 'index.html'), indexHtml);
await fs.writeFile(path.join(PUB, 'guide.html'), guideHtml);
for (const it of items) await fs.writeFile(path.join(PUB, 'b', `${it.pageId}.html`), detailHtml(it));
// サンプルの間は検索エンジンに載せない。本公開で sample:false にすると外れる
await fs.writeFile(path.join(PUB, 'robots.txt'), cfg.sample ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n');
await fs.writeFile(path.join(PUB, '_headers'), cfg.sample ? '/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n' : '');
console.log('built', items.length, 'pages');

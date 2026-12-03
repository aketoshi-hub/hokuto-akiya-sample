# 空き家バンク リニューアル（北杜市版がひな形）

自治体の空き家バンク掲載物件を毎朝自動で取り込み、探しやすい形で表示するサイト。北杜市版を提案用サンプルとして公開中（https://hokuto-akiya-sample.pages.dev 、検索には出さない設定）。同じ仕組みをほかの市町村・県へ横展開する前提で作っている。古民家に限らず、空き家バンクの全物件が対象。

## 仕組み
- `config/site.json` 自治体ごとに変わる設定はここだけ（名前、地区の一覧、問い合わせ先、取り込み元、サンプルかどうか）
- `scripts/scrape.mjs` 設定のアダプターで物件を集め、写真を整えて `data/listings.json` と `public/img/` を作る
- `scripts/sources/` 取り込み元ごとのアダプター
  - `hokuto.mjs` 北杜市公式サイトのページを読む
  - `csv.mjs` 自治体から Excel（CSV）と写真フォルダを受け取る方式。`data/manual/listings.csv` と `data/manual/photos/<番号>/` を置くだけ。見出しは `data/manual/listings.example.csv`
- `data/notes.json` 設計者目線のメモ（物件番号ごと、手で書く）
- `scripts/build.mjs` `public/` に静的サイトを書き出す
- `scripts/shots.mjs` 提案資料用の画面写真（`docs/shots/`）
- `.github/workflows/update.yml` 毎朝6時に取り込み→書き出し→コミット。Cloudflare Pages が `public/` を配信

## ほかの市町村を足す手順
1. このリポジトリを複製（例：`kofu-akiya-sample`）
2. `config/site.json` を書き換える。地区の一覧・問い合わせ先・取り込み元・トップの見出し
3. 取り込み元を決める
   - 自治体の公式サイトに物件ページがある：そのページ用のアダプターを `scripts/sources/` に足し、`source.adapter` にその名前を書く（`hokuto.mjs` が見本。返す形は同じ）
   - Excelで受け取る：`source.adapter` を `csv` にして、`data/manual/` に CSV と写真を置く
4. `data/notes.json` を空にして、新しい物件のメモを書く
5. Cloudflare Pages に新しいリポジトリをつなぐ（出力先 `public`）
6. 正式公開するときは `sample` を `false` にする（検索に載る設定に切り替わり、「提案用サンプル」の表示も消える）

# 北杜市 空き家バンク 提案用サンプル

北杜市公式サイトの空き家バンク掲載物件を毎朝自動で取り込み、探しやすい形で表示するサンプル（非公開・noindex）。

- `scripts/scrape.mjs` 市の物件ページを読み、`data/listings.json` と `public/img/` を作る
- `data/notes.json` 設計者目線のメモ（手で書く）
- `scripts/build.mjs` `public/` に静的サイトを書き出す
- `scripts/shots.mjs` 提案資料用の画面写真（`docs/shots/`）
- `.github/workflows/update.yml` 毎朝6時に取り込み→書き出し→コミット。Cloudflare Pages が `public/` を配信

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const s of process.argv.slice(2)) {
    const [slug, lang] = s.split(':');
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await p.goto('file:///home/user/hokuto-akiya-sample/inn-samples/dist/' + slug + '/index.html?shot=1&lang=' + (lang||'ja'));
    await p.waitForTimeout(400);
    await p.screenshot({ path: `/tmp/hk/${slug}_${lang||'ja'}_top.png` });
    await p.screenshot({ path: `/tmp/hk/${slug}_${lang||'ja'}_full.png`, fullPage: true });
    await p.close();
  }
  await b.close();
})();

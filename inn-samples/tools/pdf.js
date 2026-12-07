const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
for(const f of fs.readdirSync('/tmp/hk/letters').filter(f=>f.endsWith('.html'))){await p.goto('file:///tmp/hk/letters/'+f);await p.waitForTimeout(300);await p.pdf({path:'/tmp/hk/letters/'+f.replace('.html','.pdf'),format:'A4',printBackground:true});}
await b.close();})();

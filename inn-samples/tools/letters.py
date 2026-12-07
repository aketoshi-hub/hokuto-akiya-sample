import json,base64,io,qrcode,pathlib,html
BASE="https://claude-project-thread-87lel2.hokuto-akiya-sample.pages.dev/inn/"
INN=pathlib.Path('/home/user/hokuto-akiya-sample/inn-samples/inns')
hooks={
"rekio":"じゃらんで口コミ376件、評価5.0。それなのに公式ホームページは、いまも合併前の「北巨摩郡大泉村」の住所のままでした。",
"chacha":"じゃらんで口コミ106件、評価4.6。公式ホームページには、お部屋や料金の案内と予約の入口が見当たりませんでした。",
"moncheri":"じゃらんで口コミ153件、評価5.0。公式ホームページのトップには、電話番号も予約の方法も載っていませんでした。",
"owl":"じゃらんアワード2025で山梨県2位。おめでとうございます。ただ、その受賞のことは、公式ホームページではお知らせ欄に小さく出ているだけでした。",
"amour":"10月にも更新されていて、大切に手入れされているホームページだと感じました。ただ、予約はメールだけで、空室はお客さまから見えません。",
"peacepipe":"じゃらんで口コミ115件。公式ホームページは、プロバイダの個人ページで作られたものでした。",
"toimoi":"手作りケーキとフルコースの評判を拝見しました。公式ホームページは、無料のホームページサービスで作られたものでした。",
"edward":"じゃらんで口コミ71件。公式ホームページは、プロバイダの個人ページで作られたものでした。",
"euphony":"楽天トラベルで拝見しました。公式ホームページのトップは文字の情報がほとんどなく、検索で中身が拾われにくい作りでした。",
}
def qr(url):
    b=io.BytesIO();qrcode.make(url,box_size=8,border=2).save(b,format='PNG');return base64.b64encode(b.getvalue()).decode()
def img(p): return base64.b64encode(open(p,'rb').read()).decode()
for slug,hook in hooks.items():
    inn=json.load(open(INN/f'{slug}.json',encoding='utf-8'));name=inn['name']['ja'];url=BASE+slug+'/'
    page=f'''<!doctype html><html><head><meta charset="utf-8"><style>
@page{{size:A4;margin:0}}body{{margin:0;font-family:"Noto Serif CJK JP",serif;color:#222}}
.p{{width:210mm;height:297mm;padding:22mm 22mm 18mm;box-sizing:border-box;page-break-after:always;position:relative}}
.to{{font-size:15pt;margin-bottom:8mm}}p{{font-size:11pt;line-height:1.95;margin:0 0 4.2mm}}.hook{{background:#f6efe4;padding:4mm 5mm;border-left:3pt solid #c0663a}}
.price{{font-size:10.5pt;line-height:1.8;border:1px solid #ccc;padding:4mm 5mm;margin:0 0 4mm}}.sig{{position:absolute;right:22mm;bottom:18mm;text-align:right;font-size:10.5pt;line-height:1.7}}
.big{{font-family:"Noto Sans CJK JP",sans-serif;font-weight:700}}
.p2{{display:flex;gap:10mm;align-items:flex-start}}.shot img{{width:82mm;border-radius:6mm;box-shadow:0 0 0 1px #ddd}}.side{{flex:1;font-family:"Noto Sans CJK JP",sans-serif;font-size:10.5pt;line-height:1.8}}.side h2{{font-size:15pt;margin:0 0 4mm}}.qr img{{width:42mm}}
</style></head><body>
<div class="p"><div class="to">{html.escape(name)} さま</div>
<p>突然のお便り、失礼いたします。同じ北杜市の清里で建築とデジタル制作をしている、未来エージェンシー株式会社の多田朱利と申します。</p>
<p class="hook">{html.escape(hook)}</p>
<p>差し出がましいとは思いながら、「いまのホームページをスマホ向けに作り替えたら、こうなります」という見本を、{html.escape(name)}さまのために作りました。同封の紙のQRコードから、スマホでそのままご覧いただけます。この見本は{html.escape(name)}さまにだけお見せするもので、検索には出ません。</p>
<p>見本では、写真と料金と空室がスマホですぐわかるようにし、英語・中国語・韓国語のページも付けました。空室カレンダーから予約のリクエストが入ると、お客さまと宿の両方に自動でメールが届きます。予約サイトの手数料がかからない予約が増えるはずです。写真は、お預かりしたものに差し替えます。</p>
<div class="price"><span class="big">制作費 通常15万円（税別）</span><br>北杜市商工会の「企業・地域活力創出支援事業」をお使いになれる場合、ホームページ作成費の2分の1が助成されます。お使いになれない場合も、弊社の「北杜市内の事業者さま限定キャンペーン」で<span class="big">7万5千円</span>でお受けします（2027年3月末までのご契約、保守契約とセット）。<br>公開後の更新や不具合の対応は月5,000円から。写真と文章を送っていただくだけで、こちらで直します。</div>
<p>近くですので、ご興味があればお電話かメールでひとことください。すぐに伺ってご説明します。ご不要でしたら、この手紙はそのままお捨てください。見本もこちらで消去します。</p>
<div class="sig">未来エージェンシー株式会社<br>多田 朱利<br>【清里の住所】<br>電話 0551-45-7481　メール info@mirai-agency.com<br>https://www.mirai-agency.com/</div></div>
<div class="p"><div class="p2"><div class="shot"><img src="data:image/png;base64,{img(f'/tmp/hk/{slug}_ja_top.png')}"></div>
<div class="side"><h2>{html.escape(name)}さま<br>作り替えの見本</h2><p style="font-family:inherit">スマホのカメラで読み取ると、見本が開きます。</p><div class="qr"><img src="data:image/png;base64,{qr(url)}"></div>
<p style="font-family:inherit;font-size:9pt;word-break:break-all">{url}</p>
<p style="font-family:inherit">・画面右上で英語・中国語・韓国語に切り替わります<br>・「空室を見て予約する」から予約リクエストの流れを試せます（見本なので送信はされません）<br>・写真は、お預かりした宿の写真に差し替えます</p></div></div></div>
</body></html>'''
    open(f'/tmp/hk/letters/{slug}.html','w',encoding='utf-8').write(page)
print('ok')

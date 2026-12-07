#!/usr/bin/env python3
"""宿の作り替えサンプルを inns/*.json から dist/<slug>/index.html に書き出す。"""
import json, html, pathlib

ROOT = pathlib.Path(__file__).parent
LANGS = ["ja", "en", "zh", "ko"]
LABEL = {"ja": "日本語", "en": "English", "zh": "中文", "ko": "한국어"}

UI = {
 "book": {"ja": "空室を見て予約する", "en": "Check availability", "zh": "查看空房并预订", "ko": "빈방 보고 예약"},
 "points": {"ja": "この宿のいいところ", "en": "Highlights", "zh": "本店特色", "ko": "이 숙소의 매력"},
 "rooms": {"ja": "お部屋", "en": "Rooms", "zh": "客房", "ko": "객실"},
 "rooms_n": {"ja": "室", "en": " room(s)", "zh": "间", "ko": "실"},
 "price": {"ja": "料金とプラン", "en": "Rates & plans", "zh": "价格与套餐", "ko": "요금과 플랜"},
 "cal": {"ja": "空室カレンダー", "en": "Availability", "zh": "空房日历", "ko": "빈방 달력"},
 "cal_note": {"ja": "○ 空きあり　△ 残りわずか　× 満室　（日付を押すと予約リクエストへ）", "en": "○ available  △ few left  × full  (tap a date to request)", "zh": "○ 有空房　△ 剩余不多　× 已满（点日期即可申请）", "ko": "○ 빈방 있음  △ 얼마 안 남음  × 만실 (날짜를 누르면 예약 신청)"},
 "req": {"ja": "予約リクエスト", "en": "Booking request", "zh": "预订申请", "ko": "예약 신청"},
 "f_date": {"ja": "宿泊日", "en": "Date", "zh": "入住日期", "ko": "숙박일"},
 "f_n": {"ja": "人数", "en": "Guests", "zh": "人数", "ko": "인원"},
 "f_name": {"ja": "お名前", "en": "Name", "zh": "姓名", "ko": "이름"},
 "f_mail": {"ja": "メールアドレス", "en": "Email", "zh": "邮箱", "ko": "이메일"},
 "f_msg": {"ja": "ご要望（アレルギー・到着時間など）", "en": "Requests (allergies, arrival time…)", "zh": "需求（过敏、到达时间等）", "ko": "요청 사항(알레르기, 도착 시간 등)"},
 "send": {"ja": "リクエストを送る", "en": "Send request", "zh": "发送申请", "ko": "신청 보내기"},
 "flow": {"ja": "送ると、お客さまに「受け付けました」のメールが自動で届き、宿にも内容が届きます。宿が確定すると、確定のメールが自動でお客さまへ。", "en": "You'll get an automatic confirmation of receipt. Once the inn confirms, you'll receive a booking confirmation email.", "zh": "提交后会自动收到受理邮件，民宿确认后会再发送预订确认邮件。", "ko": "보내면 접수 메일이 자동으로 오고, 숙소가 확정하면 확정 메일이 자동으로 발송됩니다."},
 "access": {"ja": "アクセス", "en": "Access", "zh": "交通", "ko": "오시는 길"},
 "tel": {"ja": "電話で予約・問い合わせ", "en": "Call us", "zh": "电话预订・咨询", "ko": "전화 예약・문의"},
 "rev": {"ja": "の口コミ", "en": " reviews", "zh": " 评价", "ko": " 리뷰"},
 "demo_done": {"ja": "（見本のため送信はされません）実際には、この時点でお客さまと宿の両方にメールが届きます。", "en": "(Demo: nothing was sent.) In the live site, both guest and inn get an email now.", "zh": "（示例页面，不会真正发送）正式版会在此时向客人和民宿发送邮件。", "ko": "(견본이라 전송되지 않습니다) 실제로는 이 시점에 손님과 숙소 모두에게 메일이 갑니다."},
}

def t(d):
    """多言語の値を <span data-l=..> に展開"""
    if isinstance(d, str):
        return html.escape(d)
    return "".join(f'<span data-l="{l}">{html.escape(d.get(l, d["ja"]))}</span>' for l in LANGS)

def hero_svg(theme):
    if theme == "night":
        stars = "".join(f'<circle cx="{(i*137)%1200}" cy="{(i*71)%300}" r="{1+(i%3)*0.6}" fill="#fff" opacity="{0.4+(i%5)*0.12}"/>' for i in range(90))
        return f'''<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1633"/><stop offset=".7" stop-color="#2a3d6e"/><stop offset="1" stop-color="#d98a5b"/></linearGradient></defs><rect width="1200" height="600" fill="url(#g)"/>{stars}<path d="M0 470 L180 330 L300 400 L470 230 L600 330 L720 260 L880 380 L1020 300 L1200 420 L1200 600 L0 600Z" fill="#1a2440"/><path d="M0 530 L260 450 L520 500 L800 440 L1200 520 L1200 600 L0 600Z" fill="#0f1830"/><g fill="#ffd9a0" opacity=".9"><rect x="840" y="470" width="60" height="40" rx="3"/><polygon points="830,472 870,440 910,472"/><rect x="858" y="484" width="10" height="12" fill="#fff3d6"/></g></svg>'''
    if theme == "forest":
        trees = "".join(f'<polygon points="{x},{560-h} {x-h*0.28},{600} {x+h*0.28},{600}" fill="{c}"/>' for x,h,c in [((i*97)%1250-20, 140+(i*53)%160, ["#1f4d3a","#2a5e45","#163d2e"][i%3]) for i in range(34)])
        return f'''<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d9b5"/><stop offset="1" stop-color="#7fa38a"/></linearGradient></defs><rect width="1200" height="600" fill="url(#g)"/><circle cx="900" cy="170" r="70" fill="#fff4d6" opacity=".8"/><path d="M0 360 L240 230 L420 300 L640 190 L860 300 L1200 240 L1200 600 L0 600Z" fill="#9db6a6"/>{trees}</svg>'''
    return '''<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f5"/><stop offset="1" stop-color="#f5f1e3"/></linearGradient></defs><rect width="1200" height="600" fill="url(#g)"/><path d="M0 380 L200 220 L330 300 L520 150 L680 280 L800 210 L1000 330 L1200 260 L1200 600 L0 600Z" fill="#8fb3c9"/><path d="M470 185 L520 150 L572 190 L545 182 L520 196 L495 183Z" fill="#fff"/><path d="M0 450 C300 400 600 470 1200 420 L1200 600 L0 600Z" fill="#9cc77a"/><path d="M0 520 C400 480 800 540 1200 500 L1200 600 L0 600Z" fill="#7fb35d"/><g fill="#5a3b22"><ellipse cx="760" cy="505" rx="34" ry="16"/><circle cx="795" cy="490" r="13"/><polygon points="800,478 812,470 808,486"/><rect x="738" y="512" width="6" height="18"/><rect x="772" y="512" width="6" height="18"/><path d="M727 500 q-14 -10 -8 -22" stroke="#5a3b22" stroke-width="5" fill="none"/></g></svg>'''

def build(inn):
    a = inn["accent"]
    pts = "".join(f'<div class="pt"><div class="ic">{p["icon"]}</div><h3>{t(p["t"])}</h3><p>{t(p["d"])}</p></div>' for p in inn["points"])
    rooms = "".join(f'<li><b>{t(r["t"])}</b><span class="n">{(r["n"]+t(UI["rooms_n"])) if r["n"] else ""}</span><small>{t(r["d"])}</small></li>' for r in inn["rooms"])
    plans = "".join(f'<li>{t(p)}</li>' for p in inn["plans"])
    langs = "".join(f'<button data-set="{l}">{LABEL[l]}</button>' for l in LANGS)
    rt = inn["rating"]
    if not rt.get("src"):
        rtb = ""
    elif not rt.get("score"):
        rtb = f'<div class="rt">{rt["src"]}{t(UI["rev"])} {rt["count"]}件</div><br>'
    elif not rt["score"][0].isdigit():
        rtb = f'<div class="rt"><b>🏆</b> {rt["src"]} {rt["count"]} {rt["score"]}</div><br>'
    else:
        rtb = f'<div class="rt">{rt["src"]}{t(UI["rev"])} <b>★{rt["score"]}</b>（{rt["count"]}）</div><br>'
    telbtn = f'<a class="tel" href="tel:{inn["tel"]}">☎ {t(UI["tel"])} {inn["tel"]}</a>' if inn["tel"] else ""
    telfix = f'<a class="b2" href="tel:{inn["tel"]}">☎</a>' if inn["tel"] else ""
    return f'''<!doctype html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>{html.escape(inn["name"]["ja"])}（作り替え見本）</title>
<style>
:root{{--a:{a}}}*{{box-sizing:border-box}}body{{margin:0;font-family:"Noto Sans JP","Noto Sans CJK JP","Hiragino Sans",sans-serif;color:#2b2622;background:#fbf8f3;line-height:1.7}}
[data-l]{{display:none}}html[data-lang=ja] [data-l=ja],html[data-lang=en] [data-l=en],html[data-lang=zh] [data-l=zh],html[data-lang=ko] [data-l=ko]{{display:inline}}
.sample{{background:#2b2622;color:#fff;font-size:12px;text-align:center;padding:6px 10px}}
header{{position:relative;min-height:78vh;display:flex;align-items:flex-end;color:#fff;overflow:hidden}}header svg{{position:absolute;inset:0;width:100%;height:100%}}
.hin{{position:relative;padding:28px 22px 40px;max-width:980px;margin:0 auto;width:100%;text-shadow:0 2px 12px rgba(0,0,0,.45)}}
.area{{font-size:13px;letter-spacing:.15em;opacity:.9}}h1{{font-size:clamp(26px,6vw,46px);margin:.1em 0 .2em;font-family:"Noto Serif JP","Noto Serif CJK JP",serif;font-weight:700}}
.catch{{font-size:clamp(17px,3.6vw,24px);margin:0 0 .3em;font-family:"Noto Serif JP","Noto Serif CJK JP",serif}}.sub{{opacity:.92;margin:0 0 18px}}
.rt{{display:inline-block;background:rgba(255,255,255,.18);backdrop-filter:blur(4px);border-radius:99px;padding:4px 14px;font-size:14px;margin-bottom:16px}}.rt b{{color:#ffd166;font-size:17px}}
.cta{{display:inline-block;background:var(--a);color:#fff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:99px;box-shadow:0 6px 18px rgba(0,0,0,.25)}}
.lang{{position:absolute;top:12px;right:12px;z-index:2;display:flex;gap:4px}}.lang button{{border:0;background:rgba(255,255,255,.85);border-radius:99px;padding:5px 10px;font-size:12px;cursor:pointer}}.lang button.on{{background:var(--a);color:#fff}}
section{{max-width:980px;margin:0 auto;padding:46px 22px 10px}}h2{{font-family:"Noto Serif JP","Noto Serif CJK JP",serif;font-size:24px;border-left:5px solid var(--a);padding-left:12px;margin:0 0 20px}}
.pts{{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}}.pt{{background:#fff;border-radius:16px;padding:20px;box-shadow:0 2px 10px rgba(0,0,0,.05)}}.ic{{font-size:30px}}.pt h3{{margin:.3em 0;font-size:18px}}.pt p{{margin:0;color:#5b544d}}
ul.rooms{{list-style:none;padding:0;margin:0;display:grid;gap:10px}}ul.rooms li{{background:#fff;border-radius:12px;padding:14px 16px;display:grid;grid-template-columns:1fr auto;gap:2px 10px}}ul.rooms small{{grid-column:1/-1;color:#6b635b}}.n{{color:var(--a);font-weight:700}}.note{{color:#6b635b;font-size:14px;margin-top:8px}}
.price{{font-size:20px;font-weight:700;margin:0 0 10px}}ul.plans{{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0}}ul.plans li{{background:#fff;border:1px solid #e6ddd2;border-radius:99px;padding:6px 14px;font-size:14px}}
.cal{{background:#fff;border-radius:16px;padding:16px}}.cal h3{{margin:0 0 8px;text-align:center}}.grid{{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}}.grid div{{padding:8px 0;border-radius:8px;font-size:14px}}.grid .w{{font-size:12px;color:#8a8178}}
.grid .d{{background:#f6f1ea;cursor:pointer}}.grid .d i{{display:block;font-style:normal;font-size:13px;color:var(--a);font-weight:700}}.grid .d.x{{opacity:.45;cursor:default}}.grid .d.sel{{outline:2px solid var(--a)}}.calnote{{font-size:12px;color:#6b635b;margin-top:8px}}
form{{background:#fff;border-radius:16px;padding:18px;margin-top:16px;display:grid;gap:10px}}label{{font-size:13px;color:#6b635b}}input,select,textarea{{width:100%;font:inherit;padding:10px;border:1px solid #ddd3c7;border-radius:10px;background:#fffdfa}}
button.send{{background:var(--a);color:#fff;border:0;border-radius:99px;padding:14px;font-weight:700;font-size:16px;cursor:pointer}}.flow{{font-size:13px;color:#6b635b;margin:0}}.done{{display:none;background:#eef7ea;border-radius:12px;padding:12px;font-size:14px}}
.acc p{{margin:.2em 0}}.tel{{display:inline-block;margin-top:12px;background:#2b2622;color:#fff;text-decoration:none;padding:12px 22px;border-radius:99px}}
footer{{text-align:center;font-size:12px;color:#8a8178;padding:40px 20px 90px}}.fix{{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;padding:10px;background:rgba(251,248,243,.95);box-shadow:0 -2px 10px rgba(0,0,0,.08)}}.fix a{{flex:1;text-align:center;text-decoration:none;padding:12px;border-radius:99px;font-weight:700}}.fix .b1{{background:var(--a);color:#fff}}.fix .b2{{background:#2b2622;color:#fff}}
html.shot .fix{{display:none}}</style></head><body>
<div class="sample">これは未来エージェンシー株式会社が作った作り替えの見本です（公開されていません・検索に出ません）</div>
<header>{hero_svg(inn["theme"])}<div class="lang">{langs}</div><div class="hin">
<div class="area">{t(inn["area"])}</div><h1>{t(inn["name"])}</h1><p class="catch">{t(inn["catch"])}</p><p class="sub">{t(inn["sub"])}</p>
{rtb}<a class="cta" href="#book">{t(UI["book"])}</a></div></header>
<section><h2>{t(UI["points"])}</h2><div class="pts">{pts}</div></section>
<section><h2>{t(UI["rooms"])}</h2><ul class="rooms">{rooms}</ul><p class="note">{t(inn["roomnote"])}</p></section>
<section><h2>{t(UI["price"])}</h2><p class="price">{t(inn["price"])}</p><ul class="plans">{plans}</ul><p class="note">{t(inn["extras"])}</p></section>
<section id="book"><h2>{t(UI["cal"])}</h2><div class="cal"><h3 id="mon"></h3><div class="grid" id="grid"></div><p class="calnote">{t(UI["cal_note"])}</p></div>
<form id="f" onsubmit="return go()"><b>{t(UI["req"])}</b>
<label>{t(UI["f_date"])}<input id="dt" type="date" required></label>
<label>{t(UI["f_n"])}<select><option>2</option><option>1</option><option>3</option><option>4</option><option>5</option></select></label>
<label>{t(UI["f_name"])}<input required></label><label>{t(UI["f_mail"])}<input type="email" required></label>
<label>{t(UI["f_msg"])}<textarea rows="3"></textarea></label>
<button class="send">{t(UI["send"])}</button><p class="flow">{t(UI["flow"])}</p><div class="done" id="done">{t(UI["demo_done"])}</div></form></section>
<section class="acc"><h2>{t(UI["access"])}</h2><p>{t(inn["address"])}</p><p>{t(inn["access"])}</p>{telbtn}</section>
<footer>© {html.escape(inn["name"]["ja"])}　／　制作見本：未来エージェンシー株式会社（山梨県北杜市）</footer>
<div class="fix">{telfix}<a class="b1" href="#book">{t(UI["book"])}</a></div>
<script>
const H=document.documentElement;function setL(l){{H.dataset.lang=l;H.lang=l;document.querySelectorAll('.lang button').forEach(b=>b.classList.toggle('on',b.dataset.set==l))}}
document.querySelectorAll('.lang button').forEach(b=>b.onclick=()=>setL(b.dataset.set));const Q=new URLSearchParams(location.search);setL(Q.get('lang')||'ja');if(Q.get('shot'))H.classList.add('shot');
const now=new Date(),y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
document.getElementById('mon').textContent=y+' / '+(m+1);const g=document.getElementById('grid');
['日','月','火','水','木','金','土'].forEach(w=>g.insertAdjacentHTML('beforeend','<div class="w">'+w+'</div>'));
for(let i=0;i<first;i++)g.insertAdjacentHTML('beforeend','<div></div>');
for(let d=1;d<=days;d++){{const dow=(first+d-1)%7,s=d<now.getDate()?'-':(dow==6?(d%3?'△':'×'):(d*7%11==0?'×':'○'));const el=document.createElement('div');el.className='d'+(s=='×'||s=='-'?' x':'');el.innerHTML=d+'<i>'+s+'</i>';
if(s!='×'&&s!='-')el.onclick=()=>{{document.querySelectorAll('.d.sel').forEach(e=>e.classList.remove('sel'));el.classList.add('sel');document.getElementById('dt').value=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');document.getElementById('f').scrollIntoView({{behavior:'smooth'}})}};g.appendChild(el)}}
function go(){{document.getElementById('done').style.display='block';return false}}
</script></body></html>'''

if __name__ == "__main__":
    for p in sorted((ROOT / "inns").glob("*.json")):
        inn = json.loads(p.read_text(encoding="utf-8"))
        out = ROOT / "dist" / inn["slug"]
        out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(build(inn), encoding="utf-8")
        print("built", out)

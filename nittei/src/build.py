"""試験日程のページを作る。python3 nittei/src/build.py"""
import datetime, json, pathlib, sys

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parent.parent
TODAY = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date().isoformat()

def fail(m):
    sys.exit('エラー: ' + m)

def day(s, no):
    if not s:
        return ''
    try:
        return datetime.date.fromisoformat(s).isoformat()
    except ValueError:
        fail(f'{no}行目の日付が読めません: {s}')

drills = {}
for l in (ROOT / 'src100/list.txt').read_text(encoding='utf-8').splitlines():
    if l.strip() and not l.startswith('#'):
        slug, name, field = l.split('|')[:3]
        drills[slug] = (name, field)
FIELDS = list(dict.fromkeys(f for _, f in drills.values()))

def exam(s, no):
    """資格の欄を (名前, 分野, [(フォルダ, ドリル名)]) にする"""
    name, eq, right = s.partition('=')
    if eq and right in FIELDS:
        return name, right, []
    slugs = (right if eq else name).split(',')
    for x in slugs:
        if x not in drills:
            fail(f'{no}行目のフォルダ名か分野が見つかりません: {x}')
    return (name if eq else drills[slugs[0]][0]), drills[slugs[0]][1], [[x, drills[x][0]] for x in slugs]

rows, always, old, url, checked, all_checked = [], [], [], '', '', []
for no, l in enumerate((HERE / 'dates.txt').read_text(encoding='utf-8').splitlines(), 1):
    if not l.strip() or l.startswith('#'):
        continue
    if l.startswith('@'):
        url, checked = l[1:].rsplit('|', 1)
        day(checked, no)
        all_checked.append(checked)
        continue
    p = [x.strip() for x in l.split('|')]
    if p[0] == '随時':
        if len(p) != 5:
            fail(f'{no}行目は欄が5つ必要です: {l}')
        n, f, d = exam(p[1], no)
        always.append(dict(n=n, f=f, d=d, o=day(p[2], no), c=day(p[3], no), t=p[4], u=url, k=checked))
        if p[3] and p[3] < TODAY:
            old.append(f'{no}行目 {n}')
        continue
    if len(p) not in (7, 8):
        fail(f'{no}行目は欄が7つか8つ必要です: {l}')
    n, f, d = exam(p[0], no)
    o = checked if p[2] == '受付中' else day(p[2], no)
    c, s, e = day(p[3], no), day(p[4], no), day(p[5], no) or day(p[4], no)
    if not (o and c and s):
        fail(f'{no}行目は申込開始、締切、試験日が必要です: {l}')
    if o > c or s > e or c > e:
        fail(f'{no}行目の日付の順がおかしいです: {l}')
    if c < TODAY:
        old.append(f'{no}行目 {n} {p[1]}')
    rows.append(dict(n=n, g=p[1], f=f, d=d, o=o, q=p[2] == '受付中', c=c, s=s, e=e, t=p[6], p=p[7] if len(p) == 8 else '', u=url, k=checked))

used = {r['f'] for r in rows + always}
prefs = list(dict.fromkeys(r['p'] for r in rows if r['p']))
ORDER = '北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split()
for x in prefs:
    if x not in ORDER:
        fail('都道府県の名前が違います: ' + x)
page = (HERE / 'page.html').read_text(encoding='utf-8')
data = json.dumps(dict(rows=rows, always=always, checked=min(all_checked)), ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
for k, v in {'DATA': data,
             'OPTS': ''.join(f'<option>{f}</option>' for f in FIELDS if f in used),
             'PREFS': ''.join(f'<option>{x}</option>' for x in ORDER)}.items():
    page = page.replace('{{' + k + '}}', v)
(HERE.parent / 'index.html').write_text(page, encoding='utf-8')
print('日程', len(rows), '件、いつでも', len(always), '件、いちばん古い確認日', min(all_checked))
if old:
    print('締切を過ぎた行（消してよい）:', *old, sep='\n  ')

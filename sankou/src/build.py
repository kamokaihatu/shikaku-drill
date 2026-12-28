#!/usr/bin/env python3
"""refs.txt（リンク集）と top.html（日程つきの4試験）から ../index.html を作る。python3 sankou/src/build.py"""
import html, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CHECKED = '2026年12月27日'
FIELDS = ['電気・通信', '設備・エネルギー・環境', '建設・測量', '安全衛生', '不動産', '法律・労務', '会計・金融・経営',
          'IT・データ', '医療・福祉', '食・飲みもの', '美容・暮らし', '運輸・乗りもの', '観光・旅行', '語学', '教養', '公務員', '技能検定', 'レア検定']
# 同じ系列とみなす試験。書いていないものは、名前から級や種を除いた部分が同じなら同じ系列になる
SERIES = ['高圧ガス製造保安責任者', '小型船舶操縦士', '海上特殊無線技士', '陸上特殊無線技士', '労働安全コンサルタント', '労働衛生コンサルタント',
          'ボイラー溶接士', '公害防止', '環境計量士', '電気通信主任技術者', '原価計算', '自動車免許', '二輪免許', '自動車整備士',
          '秘書検定', '車両系建設機械', '個人情報保護', '漢検', '英検', '世界遺産検定', '旅行業務取扱管理者', '建設業経理', '統計検定', '技術士第1次試験']
SAME = {'労働衛生コンサルタント': '労働安全コンサルタント', '二輪免許': '自動車免許'}

e = html.escape

def fail(msg):
    sys.exit('refs.txt: ' + msg)

def links(parts, no):
    out = []
    for p in parts:
        m = re.fullmatch(r'(\S+) (https?://\S+)', p.strip())
        if not m:
            fail(f'{no}行目のリンクが読めません: {p}')
        out.append(m.groups())
    return out

drills = {}
for line in (ROOT / 'src100/list.txt').read_text(encoding='utf-8').splitlines():
    if line.strip() and not line.startswith('#'):
        slug, name, field = line.split('|')[:3]
        if slug in ('kaiwa', 'kojutsu'):  # 試験ではないので載せない
            continue
        drills[slug] = (name, field)

items, org, shared, field, seen = [], None, [], None, set()
for no, line in enumerate((HERE / 'refs.txt').read_text(encoding='utf-8').splitlines(), 1):
    if not line.strip() or line.startswith('#'):
        continue
    head, *rest = line.split('|')
    note = ''.join(p.strip()[1:] for p in rest if p.strip().startswith('※'))
    rest = [p for p in rest if not p.strip().startswith('※')]
    ls = links(rest, no)
    if head[0] == '@':
        org, shared = head[1:], ls
        continue
    if head[0] == '>':
        field = head[1:]
        if field not in FIELDS:
            fail(f'{no}行目の分野がありません: {field}')
        continue
    for key in head.split(';'):
        slug = key if key in drills else None
        if not slug and re.fullmatch(r'[a-z0-9]+', key):
            fail(f'{no}行目のフォルダがありません: {key}')
        name, f = drills[key] if slug else (key, field)
        if name in seen:
            fail(f'{no}行目の名前が重複しています: {name}')
        seen.add(name)
        merged = [x for i, x in enumerate(shared + ls) if x[1] not in {y[1] for y in (shared + ls)[:i]}]
        if not merged:
            fail(f'{no}行目にリンクがありません: {name}')
        items.append((f, name, slug, org, merged, note))

missing = [s for s in drills if s != 'chiri' and s not in {i[2] for i in items}]
if missing:
    fail('リンクのないドリルがあります: ' + ' '.join(missing))

# 免除と近道（extra.txt）。名前 -> [(文, URL, 確認した日)]
names, extra = {i[1] for i in items}, {}
for no, line in enumerate((HERE / 'extra.txt').read_text(encoding='utf-8').splitlines(), 1):
    if not line.strip() or line.startswith('#'):
        continue
    if line[0] == '@':
        src = line[1:].rsplit('|', 1)
        continue
    keys, text = line.split('|')
    for key in keys.split(','):
        name = drills[key][0] if key in drills else key
        if name not in names:
            sys.exit(f'extra.txt: {no}行目の資格がありません: {key}')
        extra.setdefault(name, []).append((text, *src))

# 関連資格。診断ページの「つながり」から、下の分野の資格に4つまで出す
REL_FIELDS = FIELDS[:4]
related = {}
for line in (ROOT / 'osusume/src/links.txt').read_text(encoding='utf-8').splitlines():
    if line.startswith('> '):
        a, b = ([x.split('#')[0] for x in s.strip().split(',')] for s in line[2:].split('|')[0].split('>'))
        for x in a:
            related.setdefault(x, ([], []))[0].extend(b)
        for x in b:
            related.setdefault(x, ([], []))[1].extend(a)

def rel(slug):
    if slug not in related or drills[slug][1] not in REL_FIELDS:
        return []
    out = [s for s in dict.fromkeys(related[slug][0] + related[slug][1])
           if s in drills and drills[s][0] in names and series(drills[s][0]) != series(drills[slug][0])]
    return out[:4]

def more(name, slug):
    s = ''
    if name in extra:
        li = ''.join(f'<p>{e(t)}<br><a href="{e(u)}" target="_blank" rel="noopener">公式の案内</a><small>{int(k[:4])}年{int(k[5:7])}月{int(k[8:])}日に確認</small></p>' for t, u, k in extra[name])
        s += f'<details class="ex"><summary>免除と近道<span class="vh">（{e(name)}）</span></summary>{li}</details>'
    rs = rel(slug)
    if rs:
        s += '<p class="rel">関連資格 ' + ''.join(f'<a href="#r-{x}">{e(drills[x][0])}</a>' for x in rs) + '</p>'
    return s

def row(name, slug, org, ls, note):
    a = ''.join(f'<a href="{e(u)}" target="_blank" rel="noopener">{e(k)}<span class="vh">（{e(name)}）</span></a>' for k, u in ls)
    d = f'<a class="drill" href="../{slug}/">ドリル<span class="vh">（{e(name)}）</span></a>' if slug else ''
    n = f'<p class="nt">{e(note)}</p>' if note else ''
    i = f' id="r-{slug}"' if slug else ''
    return f'<li{i}><b>{e(name)}</b><small>{e(org)}</small>{n}<div class="ln">{d}{a}</div>{more(name, slug)}</li>'

def series(name):
    """系列の名前。第2種電気工事士 も 第1種電気工事士 も 電気工事士 になる"""
    for s in SERIES:
        if s in name and not name.startswith('国連'):
            return SAME.get(s, s)
    s = re.sub(r'（[^）]*）', '', name)
    s = re.sub(r'第?準?\d+[級種類等次]|[甲乙丙]種|[特初]級|認定講習|\s', '', s)
    return s or name

def level(name):
    """やさしい順の並び。小さいほどやさしい"""
    if re.search(r'初級|特殊小型|レーダー級|国内電信級|^普通ボイラー|事務士', name):
        return -20
    if '（' in name and re.search(r'\d級.*・.*\d級', name):
        return 99  # いくつかの級をまとめた行は系列の最後
    if re.search(r'特級|特別ボイラー', name):
        return 0
    m = re.search(r'(準?)(\d+)[級種等]', name)
    if m:
        return -int(m[2]) - (0.5 if m[1] else 0)
    m = re.search(r'([甲乙丙])種(?:第(\d)類)?', name)
    if m:
        return {'丙': -3, '乙': -2, '甲': -1}[m[1]] + int(m[2] or 0) / 100
    return 0

order = {s: n for n, s in enumerate(drills)}
home = {series(drills[s][0]): drills[s][1] for s in drills}
items = [(home.get(series(i[1]), i[0]),) + i[1:] for i in items]

body, opts = [], []
for f in FIELDS:
    group = [i for i in items if i[0] == f]
    # ドリルのある系列を一覧ページと同じ順で先に出し、系列の中はやさしい順にする
    first = {}
    for n, i in enumerate(group):
        k = series(i[1])
        first[k] = min(first.get(k, 10**6), order[i[2]] if i[2] else 10**4 + n)
    group.sort(key=lambda i: (first[series(i[1])], level(i[1])))
    opts.append(f'<option value="{e(f)}">{e(f)}（{len(group)}）</option>')
    body.append(f'<section data-f="{e(f)}"><h3>{e(f)}</h3><ul>\n' + '\n'.join(row(*i[1:]) for i in group) + '\n</ul></section>')

page = (HERE / 'page.html').read_text(encoding='utf-8')
for k, v in {'TOP': (HERE / 'top.html').read_text(encoding='utf-8').strip(), 'LIST': '\n'.join(body), 'OPTS': ''.join(opts),
             'N': str(len(items)), 'DATE': CHECKED}.items():
    page = page.replace('{{' + k + '}}', v)
(HERE.parent / 'index.html').write_text(page, encoding='utf-8')
print(len(items), '件、ドリルあり', sum(1 for i in items if i[2]))

#!/usr/bin/env python3
"""refs.txt（リンク集）と top.html（日程つきの4試験）から ../index.html を作る。python3 sankou/src/build.py"""
import html, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CHECKED = '2026年12月27日'
FIELDS = ['電気・通信', '設備・エネルギー・環境', '建設・測量', '安全衛生', '不動産', '法律・労務', '会計・金融・経営',
          'IT・データ', '医療・福祉', '食・飲みもの', '美容・暮らし', '運輸・乗りもの', '観光・旅行', '語学', '教養', '公務員', '技能検定', 'レア検定']
# 一覧ページの分野を、このページではさらに細かく分ける
MOVE = {s: f for f, names in {
    '食・飲みもの': 'chori seika shokuseikatsu3',
    '美容・暮らし': 'biyoshi shikisai2 shikisai3',
    '語学': 'eiken2 eiken3', '教養': 'kanken2 kanken3',
    '会計・金融・経営': 'hisho2',
}.items() for s in names.split()}
MOVE_FIELD = {'医療・福祉・食': '医療・福祉', '運輸・語学・教養': '運輸・乗りもの'}
MAIN = {
    'denko1': ('第1種電気工事士', '電気・通信'), 'denkiseko1': ('1級電気工事施工管理技士', '電気・通信'),
    'shobo': ('消防設備士（甲種・乙種の全類と特類）', '設備・エネルギー・環境'), 'kisho': ('気象予報士', '教養'),
    'ryoko': ('旅行業務取扱管理者（総合・国内）', '観光・旅行'), 'cruise': ('クルーズ・コンサルタント', '観光・旅行'),
    'sekaken': ('世界遺産検定2級', '観光・旅行'), 'keiri1': ('建設業経理士1級', '会計・金融・経営'),
    'shiwake': ('建設業経理士2級', '会計・金融・経営'),
}
# 通称でも検索に当たるようにする
ALIAS = {
    '宅地建物取引士': '宅建 たっけん', '電気主任技術者': '電験 でんけん', '電気工事士': '電工', '乙種第4類': '乙四 乙4',
    'マンション管理士': 'マン管', '管理業務主任者': '管業', '簿記': 'ぼき', '社会保険労務士': '社労士', '建築物環境衛生管理技術者': 'ビル管',
    '玉掛け': 'たまかけ', '実用英語技能検定': '英検', '日本漢字能力検定': '漢検', '介護支援専門員': 'ケアマネ',
    '賃貸不動産経営管理士': '賃管', '施工管理': 'セコカン', 'フォークリフト': 'リフト', '世界遺産検定': '世界遺産 せかけん',
}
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

drills = dict(MAIN)
for line in (ROOT / 'src100/list.txt').read_text(encoding='utf-8').splitlines():
    if line.strip() and not line.startswith('#'):
        slug, name, field = line.split('|')[:3]
        drills[slug] = (name, MOVE.get(slug) or MOVE_FIELD.get(field, field))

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

missing = [s for s in drills if s not in {i[2] for i in items}]
if missing:
    fail('リンクのないドリルがあります: ' + ' '.join(missing))

def row(name, slug, org, ls, note):
    a = ''.join(f'<a href="{e(u)}" target="_blank" rel="noopener">{e(k)}<span class="vh">（{e(name)}）</span></a>' for k, u in ls)
    d = f'<a class="drill" href="../{slug}/">ドリル<span class="vh">（{e(name)}）</span></a>' if slug else ''
    al = ' '.join(v for k, v in ALIAS.items() if k in name)
    k = f' data-k="{e(al)}"' if al else ''
    n = f'<p class="nt">{e(note)}</p>' if note else ''
    return f'<li{k}><b>{e(name)}</b><small>{e(org)}</small>{n}<div class="ln">{d}{a}</div></li>'

body, opts = [], []
for f in FIELDS:
    group = [i for i in items if i[0] == f]
    # ドリルがあるものを先に出す
    group.sort(key=lambda i: i[2] is None)
    opts.append(f'<option value="{e(f)}">{e(f)}（{len(group)}）</option>')
    body.append(f'<section data-f="{e(f)}"><h3>{e(f)}</h3><ul>\n' + '\n'.join(row(*i[1:]) for i in group) + '\n</ul></section>')

page = (HERE / 'page.html').read_text(encoding='utf-8')
for k, v in {'TOP': (HERE / 'top.html').read_text(encoding='utf-8').strip(), 'LIST': '\n'.join(body), 'OPTS': ''.join(opts),
             'N': str(len(items)), 'DATE': CHECKED}.items():
    page = page.replace('{{' + k + '}}', v)
(HERE.parent / 'index.html').write_text(page, encoding='utf-8')
print(len(items), '件、ドリルあり', sum(1 for i in items if i[2]))

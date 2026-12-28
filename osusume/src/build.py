#!/usr/bin/env python3
"""data.txt（資格ごとの条件）と links.txt（級の並びとつながり）から ../index.html を作る。python3 osusume/src/build.py
資格の名前は src100/list.txt、公式サイトのリンクは sankou/src/refs.txt から取る。"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CHECKED = '2026年12月27日'
TOPICS = [('電気・設備', 'denki:電気 musen:通信・無線 shobo:消防・防災 biru:ビルの設備管理 mizu:水道・配管 gas:危険物・ガス・ボイラー kankyo:環境・化学・計測'),
          ('建設・現場', 'kenchiku:建築・インテリア doboku:土木・測量 juki:クレーン・重機 anzen:職場の安全と衛生'),
          ('仕事全般', 'fudosan:不動産 horitsu:法律 roumu:人事・労務 kaikei:会計・お金 keiei:経営・販売・品質 jimu:事務・語学・漢字 it:IT ai:AI・データ'),
          ('人と暮らし', 'fukushi:介護・福祉・保育 iryo:医療・健康 shoku:食・お酒 biyo:美容・ファッション・色 norimono:運転・乗りもの kanko:観光・歴史・文化 shumi:趣味・雑学')]
TOPICS = [(g, [t.split(':') for t in s.split()]) for g, s in TOPICS]
TOPIC = {k for _, ts in TOPICS for k, _ in ts}
DEPS = dict(denki='電気・電子', kikai='機械', kenchiku='建築', doboku='土木', kagaku='化学', rikei='そのほかの理系')
EXPS = dict(denki='電気工事・電気設備', setsubi='管工事・空調・給排水', kenchiku='建築', doboku='土木・舗装の施工管理', concrete='コンクリート',
            ashiba='足場の作業', anzen='安全管理の計画・教育', eisei='職場の衛生管理（労働衛生）', hozen='機械の保全', reito='冷凍・空調機器の保守',
            biru='ビルの環境衛生の管理', shobo='消防設備の工事・整備', kiken='危険物の取り扱い', seibi='自動車の整備', unko='運送会社の運行管理',
            roumu='労務・社会保険の事務', chizai='知的財産', kinyu='FP・金融の相談', chori='飲食店などの調理', kashi='菓子の製造',
            kaigo='介護', fukushi='福祉の相談、医療・福祉の資格での仕事', hoiku='児童福祉施設（保育所など）', ryoko='旅行業')
EDUS = ['jhs', 'hs', 'sen', 'col', 'univ']

def fail(msg):
    sys.exit(msg)

def rows(path):
    for no, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        if line.strip() and not line.startswith('#'):
            yield no, line.strip()

names, field = {}, {}
for _, line in rows(ROOT / 'src100/list.txt'):
    slug, name, f = line.split('|')[:3]
    if slug in ('kaiwa', 'kojutsu'):  # 試験ではないので診断に出さない
        continue
    names[slug], field[slug] = name, f

# 参考資料ページのリンク集から、公式サイト（なければ最初のリンク）を取る
official, shared = {}, []
for _, line in rows(ROOT / 'sankou/src/refs.txt'):
    head, *rest = line.split('|')
    ls = [p.strip().rsplit(' ', 1) for p in rest if not p.strip().startswith('※')]
    if head[0] == '@':
        shared = ls
    elif head[0] != '>':
        for key in head.split(';'):
            al = shared + ls
            best = [x for x in al if x[0].startswith('公式') and 'テキスト' not in x[0]] or [x for x in al if x[0].startswith('案内')] or al
            if best:
                official[key] = best[0] if best[0][0].startswith('案内') or best[0][0] != '公式' else ['公式サイト', best[0][1]]

items = {}
for no, line in rows(HERE / 'data.txt'):
    c = line.split('|')
    if len(c) not in (8, 9):
        fail(f'data.txt {no}行目: 項目が{len(c)}個です')
    key, topics, lv, hours, pop, kind, elig, note = c[:8]
    slug = key.split('#')[0]
    name = c[8] if len(c) == 9 else names.get(key, '').replace('（仕訳ドリル）', '') or fail(f'data.txt {no}行目: 名前がありません {key}')
    if key in items:
        fail(f'data.txt {no}行目: 重複 {key}')
    if not (ROOT / slug / 'index.html').exists() or slug not in official:
        fail(f'data.txt {no}行目: ドリルか公式リンクがありません {slug}')
    if set(topics.split(',')) - TOPIC or kind not in '試講' or not 1 <= int(lv) <= 5:
        fail(f'data.txt {no}行目: 分野か種類か難しさが違います')
    if elig != '-' and not note:
        fail(f'data.txt {no}行目: 条件の説明がありません')
    items[key] = dict(k=key, n=name, t=topics.split(','), l=int(lv), h=int(hours), p=int(pop), c=int(kind == '講'),
                      e=[] if elig == '-' else [a.split('+') for a in elig.split('/')], m=note, u=official[slug])

def known(key, where):
    if key.endswith('*'):
        ok = any(k.startswith(key[:-1]) for k in items)
    else:
        ok = key in items
    if not ok:
        fail(f'{where}: 知らない資格 {key}')

for it in items.values():
    for alt in it['e']:
        for tok in alt:
            k, _, v = tok.partition(':')
            if k == 'o':
                [known(x, it['k']) for x in v.split(',')]
            elif k == 'o4':
                [known(x, it['k']) for x in re.split('[;~]', v)]
            elif not (tok in ('S', 'C', '?') or re.fullmatch(r'a\d+', tok) or k == 'e' and v in EDUS
                      or k == 'd' and (v == 'R' or not set(v.split(',')) - set(DEPS))
                      or k == 'x' and re.sub(r'\d+$', '', v) in EXPS and re.search(r'\d$', v)):
                fail(f"{it['k']}: 式が読めません {tok}")

ladders, covers, kin, steps = [], [], [], []
for no, line in rows(HERE / 'links.txt'):
    w = f'links.txt {no}行目'
    if line[0] in '^x=':
        ks = line[1:].split()
        [known(k, w) for k in ks]
        {'^': ladders, 'x': covers, '=': kin}[line[0]].append(ks)
    else:
        m = re.fullmatch(r'> (\S+) > (\S+) \| (.+)', line) or fail(w + ': 読めません')
        a, b = m[1].split(','), m[2].split(',')
        [known(k, w) for k in a + b]
        steps.append([a, b, m[3]])

# 観光地理ワークは資格ではないので入れない
lost = [s for s in names if s != 'chiri' and s not in {k.split('#')[0] for k in items}]
if lost:
    fail('data.txt に足りない資格: ' + ' '.join(lost))

# 持っている資格の一覧は、一覧ページの分野と並びに合わせる
order = {k: i for i, k in enumerate(names)}
groups = {}
for k in sorted(items, key=lambda k: order[k.split('#')[0]]):
    groups.setdefault(field[k.split('#')[0]], []).append(k)
groups = [[f, ks] for f, ks in groups.items()]

data = dict(items=list(items.values()), groups=groups, ladders=ladders, covers=covers, kin=kin, steps=steps, topics=TOPICS, deps=DEPS, exps=EXPS)
page = (HERE / 'page.html').read_text(encoding='utf-8')
for k, v in {'DATA': json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c'),
             'APP': (HERE / 'app.js').read_text(encoding='utf-8'), 'N': str(len(items)), 'DATE': CHECKED}.items():
    page = page.replace('{{' + k + '}}', v)
(HERE.parent / 'index.html').write_text(page, encoding='utf-8')
print(len(items), '件')

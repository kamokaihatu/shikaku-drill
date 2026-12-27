# 資格試験ドリル

スマホのブラウザで解ける、資格試験の勉強ドリルです。1資格につき1フォルダで、公開ページは https://kamokaihatu.github.io/shikaku-drill/ です。

- `denko1/` 第1種電気工事士
- `denkiseko1/` 1級電気工事施工管理技士（一次・二次）
- `shobo/` 消防設備士（甲種・乙種の全類と特類）
- `kisho/` 気象予報士
- `ryoko/` 旅行業務取扱管理者（国内・総合）
- `chiri/` 観光地理ワーク
- `cruise/` クルーズ・コンサルタント（元データは `cruise/src/`、`python3 cruise/src/build.py` で作り直す）
- `sekaken/` 世界遺産検定2級
- `kaiwa/` 日常会話ドリル（英語・ドイツ語・フランス語）。試験用ではない。`kaiwa/src/phrases.txt` に会話を足し、`python3 kaiwa/src/build.py` で作り直す。場面も組も後ろに足す（番号が記録の id になる）
- `keiri1/` 建設業経理士1級（財務諸表・財務分析・原価計算）
- `shiwake/` 建設業経理士（仕訳ドリル）の写し

- `src100/` 資格100本シリーズ（追加分を含めて241本）の元データ。`list.txt`（全ドリルの名前と分野。この並びが一覧ページの並びになります）、`data/`（問題）、`template.html`（画面）から、`python3 src100/build.py` で各フォルダの `index.html` と一覧ページの数字を作ります。各フォルダの `index.html` は直接直さず、`src100/data/` を直して作り直します。

  問題をまとめて足すときは `python3 src100/add.py <フォルダ名> <ファイル>` を使うと、照合した根拠が `src100/check/<フォルダ名>.tsv` に残ります（根拠が `-` の問題は未照合）。このファイルがあるドリルは、照合した問題の数がページの下に出ます。条文の確認には `src100/law.py`（使い方はファイルの先頭）、画面のテストには `NODE_PATH=$(npm root -g) node src100/test.cjs <フォルダ名>` を使います。

- `check/` 問題集のチェック。https://kamokaihatu.github.io/shikaku-drill/check/ を開くと、公開中の全問題集をその場で調べて、要修正、見直し候補、照合がまだの問題を出します（一覧ページからのリンクはなし）。
  - 問題を足したり直したりしたら、main に送る前に `node check/run.mjs`（全部）か `node check/run.mjs <フォルダ名>` を実行し、「要修正 0件」にします。`-v` を付けると見直し候補も出ます。`src100/build.py` も最後に同じチェックをかけ、要修正があると止まります。
  - 調べるのは、問題の形、選択肢や番号の重複、式の計算、同じ問題で正解が違うもの（問題集どうしも）、解説と正解のずれ、文字化け、公開済みの番号の消失、画面と元データの違いなどです。書いてある知識が正しいかは分からないので、資料との照合は別に行い、`src100/check/<フォルダ名>.tsv` に根拠を残します。記録の形が違う問題集の状況は `check/shogo.txt` に書きます。
  - 見直して問題がなかったものは、`check/ok.txt` に理由をつけて1行足すと出なくなります。
  - 決まりは `check/rules.js` にあり、画面と `run.mjs` で共通です。変えたら `node check/test.mjs` で確かめます。

- `sankou/` 試験の参考資料（公式サイト、過去問、教材のリンク集）。`sankou/src/refs.txt`（リンク）と `top.html`（日程つきの4試験）を直し、`python3 sankou/src/build.py` で作り直します。ドリルを足したら `refs.txt` にも1行足します。 免除と受験資格の近道は `sankou/src/extra.txt`（公式の案内で確かめたことだけ、確認した日つき）、関連資格は `osusume/src/links.txt` の「>」の行から作ります。

- `nittei/` 今日申し込める試験の一覧。開いた日（日本時間）で自動的に並べ替え、締切を過ぎた試験は出しません。`nittei/src/dates.txt`（申込期間、試験日、公式URL、確認した日）を直し、`python3 nittei/src/build.py` で作り直します。書き方は `dates.txt` の先頭にあります。公式の案内で確かめた日程だけを載せます。
- `osusume/` おすすめ資格の診断（一覧ページからのリンクは外してある。AIは使わず、決まった条件で選ぶ）。`osusume/src/data.txt`（分野、難しさ、受験資格）と `links.txt`（級の並び、資格のつながりと理由）を直し、`python3 osusume/src/build.py` で作り直します。資格の名前は `src100/list.txt`、公式リンクは `sankou/src/refs.txt` から取るので、そちらを直したときも作り直します。ドリルを足したら `data.txt` にも1行足します。

仕訳ドリルの元は https://github.com/kamokaihatu/shiwake-drill です。直すときは元を先に直し、`shiwake/index.html` に写します。

学習記録は、使っている端末のブラウザの中（localStorage）に残ります。記録のキーと問題の id は、変えると記録が読めなくなるので変えません。

一覧ページの問題数は手で書いた数字です。問題を足したり減らしたりしたら、`index.html` のそのドリルの数を直し、`python3 src100/build.py` で合計を作り直します。

一覧の並びは、系列ごとにまとめて、やさしい級から難しい級の順です。級や種の数字は算用数字で書きます（第1種、2級、1次）。検索は `search.js` で、漢数字でも見つかります。ドリルを足すときは `src100/list.txt` の合う場所に1行足します。

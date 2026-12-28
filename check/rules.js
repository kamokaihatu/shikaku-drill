/* 問題集のチェックの決まり。ブラウザ（check/index.html）と node（check/run.mjs）の両方で使う。
   err = 必ず直す、warn = 人かAIが見直す。見直して問題なければ check/ok.txt に理由を書くと出なくなる。 */
(function(root){
const RULES={
  kata:['err','問題の形','問題文、正解、誤答、解説のどれかが欠けている'],
  sentaku:['err','選択肢の重複','同じ内容の選択肢がある'],
  id:['err','番号の重複','同じ番号の問題が2つある'],
  kesu:['err','公開後の番号','公開済みの問題が消えたか、別の問題に入れ替わった（学習記録がずれる）'],
  moji:['err','文字化け','読めない文字や、作りかけの印が残っている'],
  keisan:['err','計算','式の左と右が合わない'],
  mujun:['err','答えの食い違い','同じ問題文なのに正解が違う'],
  onaji:['warn','同じ問題','問題集の中に同じ問題文がある'],
  niteru:['warn','よく似た問題','答えが同じで、問題文もほとんど同じ'],
  kuichigai:['warn','別の問題集との食い違い','よく似た問題で、片方の正解がもう片方の誤答になっている'],
  gotou:['warn','解説と誤答','解説の計算結果が、正解ではなく誤答と一致する'],
  hint:['warn','答えが見える','問題文に正解がそのまま入っている'],
  kigou:['warn','記号での説明','選択肢は並びが毎回変わるのに、解説や選択肢が位置や記号を指している'],
  kakko:['warn','かっこ','かっこの数が合わない'],
  kanji:['warn','日本語にない漢字','中国語の字などがまざっている'],
  nagai:['warn','正解だけ長い','正解が一番長い問題が半分を超えていて、長さで当てられる'],
  kazu:['err','画面との違い','一覧ページの問題数や、公開する画面の中身が、元の問題と違う'],
  yomu:['err','読み込み','問題集を読み込めない']
};
const nz=s=>String(s).normalize('NFKC').replace(/[\s、。，．,.?？!！「」『』"'・]/g,'').toLowerCase();
// 数字の小数点と桁区切り、正負の符号が消えると別の選択肢が同じに見えるので、選択肢の比較では残す
const no=s=>String(s).normalize('NFKC').replace(/\s/g,'').replace(/(\d),(?=\d{3})/g,'$1');

/* ---- 計算の検算 ---- */
const SUP={'⁰':0,'¹':1,'²':2,'³':3,'⁴':4,'⁵':5,'⁶':6,'⁷':7,'⁸':8,'⁹':9};
function evalx(s){
  let i=0;const pk=()=>s[i];
  const num=()=>{const m=/^\d+(?:\.\d+)?/.exec(s.slice(i));if(!m)throw 0;i+=m[0].length;return +m[0]};
  const prim=()=>{let v;
    if(pk()==='√'){i++;v=Math.sqrt(prim());return v}
    if(pk()==='('){i++;v=sum();if(pk()!==')')throw 0;i++}else v=num();
    for(;;){
      if(pk()==='%'){i++;v/=100;continue}
      let e='',neg=false;if(s[i]==='⁻'&&s[i+1] in SUP){neg=true;i++}
      while(s[i] in SUP)e+=SUP[s[i++]];
      if(e){v=Math.pow(v,neg?-e:+e);continue}
      return v}};
  const un=()=>{if(pk()==='-'){i++;return -un()}return prim()};
  const mul=()=>{let v=un();for(;;){const c=pk();if(c==='×'||c==='*'){i++;v*=un()}else if(c==='÷'||c==='/'){i++;v/=un()}
    else if(c==='√'||c==='('){v*=prim()}else return v}};
  const sum=()=>{let v=mul();for(;;){if(pk()==='+'){i++;v+=mul()}else if(pk()==='-'){i++;v-=mul()}else return v}};
  const v=sum();if(i!==s.length||!isFinite(v))throw 0;return v}
const toH=s=>s.replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/，(?=\d{3})/g,',').replace(/．(?=\d)/g,'.').replace(/(\d),(?=\d{3}(?!\d))/g,'$1').replace(/(\d),(?=\d{3})/g,'$1')
  .replace(/[（]/g,'(').replace(/[）]/g,')').replace(/[－−–]/g,'-').replace(/＋/g,'+').replace(/＝/g,'=').replace(/≈/g,'≒').replace(/％/g,'%').replace(/／/g,'/').replace(/＊/g,'×').replace(/ +/g,'');
// 書いてある桁まで合っているか。途中で丸めて続けることもあるので、少しのずれは見逃す
function near(a,b,sb){
  const d=(/\.(\d+)/.exec(sb)||['',''])[1].length,z=d?0:(/0+$/.exec(sb)||[''])[0].length;
  const tol=Math.max(Math.pow(10,-d)*1.01,Math.abs(b)*0.006,z>=2&&Math.abs(b)>=1000?Math.pow(10,z)*.51:0);
  if(Math.abs(a-b)<=tol)return true;
  if(a&&b&&a/b>0){const r=a/b,k=Math.log10(r);          // 単位を直したもの（kWとW、時間と秒、％など）
    if(Math.abs(k-Math.round(k))<.003)return true;
    for(const u of [60,3600,3.6,24,1440,12])for(const x of [r/u,r*u]){const k=Math.log10(x);if(Math.abs(k-Math.round(k))<.0008)return true}}
  return false}
function calcs(txt){
  const s=toH(String(txt)),bad=[],res=[],re=/[\d.+\-×÷*\/()√⁰¹²³⁴⁵⁶⁷⁸⁹⁻%=≒]+/g;let m;
  while((m=re.exec(s))){
    if(!/[=≒]/.test(m[0]))continue;
    const pre=s[m.index-1]||'',post=s[m.index+m[0].length]||'';
    let seg=m[0].split(/([=≒])/);
    const v=seg.map((x,i)=>{if(i%2)return null;
      if(i===0&&pre&&!/[、。:：\n「は、・]/.test(pre)&&!(pre==='('))return null;
      if(i===0&&/^[-+]/.test(x))return null;
      let y=x;                                               // 前後にはみ出たかっこを外す
      const cnt=c=>y.split(c).length-1;while(cnt(')')>cnt('(')&&y.endsWith(')'))y=y.slice(0,-1);while(cnt('(')>cnt(')')&&y.startsWith('('))y=y.slice(1);
      if(i===seg.length-1&&/[×÷+\-*\/^]$/.test(y))return null;
      try{return [evalx(y),y]}catch(e){return null}});
    const last=v[v.length-1];
    // 最後の数の直後に式が続くとき（5a など）は、その数だけでは比べられない
    const cont=/[A-Za-zπθφ^√兆億万千百]/.test(post);
    for(let i=0;i+2<v.length;i+=2){
      const a=v[i],b=v[i+2];if(!a||!b)continue;
      if(i+2===v.length-1&&cont&&/[πθφ^√a-z]/.test(post)&&!/^(m|k|c|g|s|t|h|b|d|p)/.test(post))continue;
      const op=/[×÷+*\/√(]|\d-/.test(a[1])||/[×÷+*\/√(]|\d-/.test(b[1]);if(!op)continue;
      const pl=z=>/^[\d.]+%?$/.test(z);
      if(!near(a[0],b[0],pl(b[1])?b[1]:'.00001')&&!(pl(a[1])&&near(b[0],a[0],a[1])))bad.push(a[1]+seg[i+1]+b[1])}
    if(last&&v.length>1&&/^\d[\d.]*%?$/.test(last[1]))res.push(parseFloat(last[1]))}
  return {bad,res}}
const lead=s=>{const m=/^[^\d]{0,3}(\d+(?:\.\d+)?)[^\d]*$/.exec(toH(String(s)));return m?+m[1]:null};

/* ---- 1問の形をそろえる: {id,t,q,a（正解）,o（誤答の配列か null）,e,past,fig,all} ---- */
function fromTxt(txt){
  const out=[];let t='';
  txt.split('\n').forEach((l,n)=>{l=l.trimEnd();if(!l)return;if(l[0]==='#'){t=l.slice(1).trim();return}
    const m=/^(q\d+)~(.*)$/.exec(l),f=(m?m[2]:l).split('|').map(x=>x.trim());
    out.push({id:m?m[1]:'行'+(n+1),t,q:f[0],a:f[1],o:f.slice(2,5),e:f[5],n:f.length})});
  return out}
// しぼる一覧（src100/keep/<フォルダ>.txt、1行に1つの番号）があれば、その問題だけを残す。なければ全問
function keep(items,txt){if(txt===null||txt===undefined)return items;const k=new Set(txt.split(/\s+/).filter(Boolean));return items.filter(x=>k.has(x.id))}
// 単独で作ったドリルは、読み込んだ中身 D={ALL,QB,QT,QJ,IT,COURSE} から
function fromPage(D){
  const out=[];
  for(const x of D.ALL||[]){
    if(!x||x.kind==='map'||x.kind==='exam'&&!x.q||(!x.q&&!x.w))continue;
    const b={id:x.id,t:x.t||'',e:x.e||x.ex||'',fig:x.fig,past:!!(x.y||x.kind==='past'||x.img||/^p\d+-/.test(x.id))};
    if(x.kind==='class'||x.g===1||/^g:/.test(x.id)||(x.g&&x.g.groups))b.group=true;
    if(x.f&&typeof x.f==='string'&&x.ans!==undefined){b.f=x.f}
    b.q=(x.ask?x.ask+' ':'')+(x.q||x.w);
    if(b.group&&x.g&&x.g.groups){b.a=x.g.groups[x.a];b.o=x.g.groups.filter((_,i)=>i!==x.a);b.e=b.e||'-'}
    else if(typeof x.a==='string'&&Array.isArray(x.o)){b.a=x.a;b.o=x.o}
    else if(typeof x.a==='string'&&x.kind!=='past'){b.a=x.a;b.o=null}
    else if(x.kind==='past'){b.o=null;b.a=JSON.stringify(x.ans||x.a||'-');b.opts=x.o}
    else if(Array.isArray(x.o)){const k=typeof x.a==='number'?x.a:0;b.a=x.o[k];b.o=x.o.filter((_,i)=>i!==k)}
    else if(x.ans!==undefined){b.a=String(x.ans);b.o=null}
    else if(x.L){b.a=JSON.stringify([x.L,x.R]);b.o=null;const w=a=>(a||[]).map(z=>Array.isArray(z)?z[0]:z);const h=new Set([...w(x.L),...w(x.R)]);if((x.x||[]).some(z=>h.has(z)))b.dup=(x.x||[]).find(z=>h.has(z))}
    else if(x.seq){b.a=x.seq.join('→');b.o=null}
    else if(x.r){b.a=x.r;b.o=null}
    else if(x.p){b.a=x.p.join('／');b.o=null;b.e=b.e||'-'}
    else if(x.m){b.a=x.m;b.o=null}
    else b.a='';
    if(D.slug==='cruise'&&/^w/.test(x.id)){b.a=x.o.join('／');b.o=null}      // カタカナの記述。o は認める書き方
    if(D.slug==='keiri1'&&(x.k==='c'||/^rf:/.test(x.id)))continue;            // 数字を毎回作る計算と、比率の表から作る問題
    if(!b.e&&(x.m||x.p))b.e='-';
    out.push(b)}
  const arr=(l,g)=>(l||[]).forEach(x=>out.push(g(x)));
  if(D.slug==='sekaken'){
    arr(D.QJ,x=>({id:x[0],t:'日本の遺産',q:x[2],a:x[3],o:x[4],e:x[5]}));
    arr([...(D.QB||[]),...(D.QT||[])],x=>({id:x[0],t:x[1],q:x[2],a:x[3],o:x[4],e:x[5]}));
    arr((D.IT||[]).filter(x=>x.cz),x=>({id:'遺産'+x.k,t:x.n,q:x.n+'：'+x.cz.replace(/【.*?】/,'【?】'),a:x.ca,o:x.cd,e:x.h}))}
  if(D.slug==='chiri'){
    arr(D.COURSE,x=>({id:x[0],t:'モデルコース',q:x[2],a:x[3][0],o:x[3].slice(1),e:x[4]}));
    arr(D.IT,x=>({id:'地点'+x.n,t:x.n,q:x.n+'の場所と説明',a:x.la>-90&&x.la<90&&x.lo>=-180&&x.lo<=180?(x.loc||[]).join()||x.w||'-':'',o:null,e:x.h,spot:true}))}
  return out}

/* ---- 1本のチェック ---- */
let JIS=null;
function jis(){if(JIS)return JIS;JIS=new Set();const d=new TextDecoder('shift_jis');const b=[];
  for(let h=0x81;h<=0xfc;h++){if(h>=0xa0&&h<0xe0)continue;for(let l=0x40;l<=0xfc;l++)if(l!==0x7f)b.push(h,l,10)}
  for(const c of d.decode(new Uint8Array(b)))JIS.add(c);for(const c of '塡鷗份崁酛')JIS.add(c);return JIS}
const grams=s=>{const g=new Set();for(let i=0;i<s.length-1;i++)g.add(s.slice(i,i+2));return g};
function sim(a,b){let n=0;for(const x of a)if(b.has(x))n++;return n/(a.size+b.size-n||1)}
function check(items){
  const out=[],add=(r,x,d)=>out.push({r,id:x.id,q:x.q,d}),ids=new Set(),qs=new Map();let long=0,ch=0;
  for(const x of items){
    if(ids.has(x.id))add('id',x,x.id);ids.add(x.id);
    if(x.n&&x.n!==6){add('kata',x,'項目が'+x.n+'個（6個のはず）');continue}
    if(!x.q||!x.a||!x.e||(x.o&&(!x.o.length||x.o.some(z=>!z)))){add('kata',x,!x.e?'解説がない':!x.a?'正解がない':'空の項目がある');continue}
    if(x.dup)add('sentaku',x,'「'+x.dup+'」が正解と余分な札の両方にある');
    const op=x.o?[x.a,...x.o]:x.opts||[],s=[x.q,...op,x.a,x.e].join('\n');
    if(op.length&&!x.past){const d=op.map(no).filter((z,i,a)=>a.indexOf(z)!==i);if(d.length)add('sentaku',x,'「'+d[0]+'」が2つ')}
    const mj=/[\uFFFD\u0000-\u0008\u000b\u000c\u000e-\u001f\uE000-\uF8FF]|undefined|\bNaN\b|TODO|FIXME|\{\{|\}\}|\[object/.exec(s);if(mj)add('moji',x,JSON.stringify(mj[0]));
    const kj=[...new Set(s.match(/[\u3400-\u9fff]/g)||[])].filter(c=>!jis().has(c));if(kj.length)add('kanji',x,kj.join(' '));
    for(const [k,t] of [['問題文',x.q],['解説',x.e],...op.map(z=>['選択肢',z])])for(const [a,b] of ['「」','『』','()','【】'].map(z=>[...z])){
      let y=String(t).replace(/（/g,'(').replace(/）/g,')'),y0;do{y0=y;y=y.replace(/[(][^()]*[)]/g,'')}while(y!==y0);
      y=y.replace(/(^|[^(])[0-9a-zA-Zア-ン①-⑳]{1,2}[)]/g,'$1');
      if(y.split(a).length!==y.split(b).length)add('kakko',x,k+'の '+a+b)}
    const seen=new Set();for(const t of [x.f,x.e,x.past?'':x.q,x.a]){if(!t)continue;for(const b of calcs(t).bad)if(!seen.has(b)){seen.add(b);add('keisan',x,b)}}
    if(x.o&&!x.group){
      const r=calcs(x.e).res,av=lead(x.a);
      if(r.length&&av!==null&&!(toH(x.e).match(/\d+(\.\d+)?/g)||[]).some(v=>+v===av)){const z=r[r.length-1],w=x.o.map(lead);if(w.some(v=>v!==null&&Math.abs(v-z)<1e-9))add('gotou',x,'解説は'+z+'、正解は'+x.a)}
      if(!x.past){
        const a=nz(x.a),q=nz(x.q);if(a.length>=4&&!/^\d/.test(a)&&q.includes(a)&&!x.o.some(z=>q.includes(nz(z))))add('hint',x,x.a);
        if(/選択肢?[のはが]?(ア|イ|ウ|エ|[1-5１-５A-DＡ-Ｄ])(?![ァ-ヶー0-9A-Za-z])|[1-4１-４]番目の選択肢|(上|下|左|右)の選択肢/.test(x.e))add('kigou',x,'解説');
        if(op.some(z=>/^(上記|以上|いずれも|すべて|全て)(の|は)?(すべて|全て|いずれも)?(正しい|該当|選択肢|誤り|あてはま|当てはま)/.test(z)||/選択肢/.test(z)))add('kigou',x,'選択肢');
        ch++;if(x.a.length>Math.max(...x.o.map(z=>z.length)))long++}}
    if(x.spot||x.group)continue;
    const key=nz(x.q)+'|'+(x.fig===undefined?'':x.fig),p=qs.get(key);
    if(x.past){}
    else if(p){if(no(p.a)===no(x.a))add('onaji',x,p.id+' と同じ');else if(x.o&&p.o&&(p.o.map(no).includes(no(x.a))||x.o.map(no).includes(no(p.a))))add('mujun',x,p.id+' の正解は「'+p.a+'」、こちらは「'+x.a+'」')}
    else qs.set(key,x)}
  // 似た問題
  const by=new Map();for(const x of items)if(x.o&&!x.group&&!x.past&&x.a&&x.q){const k=no(x.a)+'|'+(x.fig===undefined?'':x.fig);(by.get(k)||by.set(k,[]).get(k)).push(x)}
  for(const l of by.values())if(l.length>1){const g=l.map(x=>grams(nz(x.q)));for(let i=1;i<l.length;i++)for(let j=0;j<i;j++)if(nz(l[i].q)!==nz(l[j].q)&&sim(g[i],g[j])>=.8&&String(l[i].q).replace(/\D+/g,' ')===String(l[j].q).replace(/\D+/g,' ')){add('niteru',l[i],l[j].id+'「'+l[j].q+'」');break}}
  if(ch>=20&&long>ch*.5)out.push({r:'nagai',id:'全体',q:'',d:long+'問 / '+ch+'問'});
  return out}
// 問題集どうしの食い違い。sets = {slug:items}
function cross(sets){
  const m=new Map(),out=[];
  for(const s in sets)for(const x of sets[s]){if(!x.o||x.past||x.group||!x.a||!x.q||x.fig!==undefined)continue;
    const k=nz(x.q),p=m.get(k);if(!p){m.set(k,[s,x]);continue}
    if(p[0]===s||no(p[1].a)===no(x.a))continue;
    if(p[1].o.map(no).includes(no(x.a))||x.o.map(no).includes(no(p[1].a)))out.push({s,r:'mujun',id:x.id,q:x.q,d:p[0]+' の '+p[1].id+' は「'+p[1].a+'」、こちらは「'+x.a+'」'})}
  // 文は少し違うが、答えが逆になっているもの
  const by=new Map(),l=[];for(const s in sets)for(const x of sets[s])if(x.o&&!x.past&&!x.group&&x.a&&x.q&&x.fig===undefined&&!x.spot){const k=no(x.a),r={s,x,g:null,z:nz(x.q)};l.push(r);(by.get(k)||by.set(k,[]).get(k)).push(r)}
  // 助詞や言い回しだけが違う文を探す。漢字・カタカナ・英数字の並びが同じものだけ比べる
  const core=r=>r.c=r.c||(r.z.match(/[^ぁ-ん]+/g)||[]).join('|')+(/ない|なし|ず[^ぁ-ん]|以外/.test(r.x.q)?'否':'');
  const num=z=>z.replace(/\D+/g,' '),done=new Set();
  for(const r of l)for(const w of r.x.o)for(const p of by.get(no(w))||[]){
    if(p===r||p.z===r.z||num(p.z)!==num(r.z)||Math.min(p.z.length,r.z.length)<8)continue;
    const k=[r.s+r.x.id,p.s+p.x.id].sort().join();if(done.has(k))continue;done.add(k);
    if(core(p)===core(r)&&sim(p.g=p.g||grams(p.z),r.g=r.g||grams(r.z))>=.5)out.push({s:r.s,r:'kuichigai',id:r.x.id,q:r.x.q,d:'こちらは「'+r.x.a+'」、'+p.s+' の '+p.x.id+'「'+p.x.q+'」は「'+p.x.a+'」'})}
  return out}
// 公開済みの版と比べる（node だけ）
function compare(old,now){
  const n=new Map(now.map(x=>[x.id,x])),out=[];
  for(const o of old){const x=n.get(o.id);if(!x){out.push({r:'kesu',id:o.id,q:o.q,d:'なくなっている'});continue}
    if(nz(o.q)!==nz(x.q)&&no(o.a)!==no(x.a)&&sim(grams(nz(o.q)),grams(nz(x.q)))<.25)out.push({r:'kesu',id:o.id,q:x.q,d:'前は「'+o.q+'」'})}
  return out}
// 見直して問題なかったもの: フォルダ|番号|決まりの名前|理由
function parseOk(t){const m=new Map();for(const l of t.split('\n')){if(!l.trim()||l[0]==='#')continue;const f=l.split('|');m.set(f.slice(0,3).join('|'),f[3]||'')}return m}
function list(t){return t.split('\n').filter(l=>l.trim()&&l[0]!=='#').map(l=>l.trim().split('|')).map(([slug,name,field])=>({slug,name,field}))}
function shogo(tsv,items){const m=new Map(tsv.split('\n').filter(Boolean).map(l=>l.split('\t')));const i=items.filter(x=>/^q\d+$/.test(x.id));return {n:i.length,ok:i.filter(x=>(m.get(x.id)||'-')!=='-').length}}
// 単独ドリルのHTMLに、問題の配列を外へ渡す1行を足す
function inject(h){return h.replace(/^(const ALL=.*)$/m,'$1\n;window.__ALL=ALL;')}
const NAMES=['ALL','QB','QT','QJ','IT','COURSE'];
root.Kensa={RULES,check,cross,compare,fromTxt,keep,fromPage,parseOk,list,shogo,inject,NAMES,calcs};
})(typeof window==='undefined'?globalThis:window);

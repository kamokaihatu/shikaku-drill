{
/*DATA*/
const KEY="tsushinseko1-drill-v1",IV=[2,4,9,20,45],CONF=["自信あり","たぶん","全然わからない"],SELF=["書けた","だいたい","書けない"];
const C2="二次：工程の計算",L2="二次：法規（穴埋め）",S2="二次：図記号",AP="応用能力";
const SRC={first:Q.filter(q=>!q.t.startsWith("二次")),term:CARD,essay:ESS,sym:Q.filter(q=>q.t===S2),calc2:Q.filter(q=>q.t===C2),law2:Q.filter(q=>q.t===L2)};
const MN={first:"一次",term:"二次の用語",essay:"二次の記述",sym:"二次の図記号",calc2:"二次の工程計算",law2:"二次の法規"};
const ALL=[...Q,...CARD,...ESS],BY=Object.fromEntries(ALL.map(q=>[q.id,q])),MODE={};for(const m in SRC)for(const q of SRC[m])MODE[q.id]=m;
// 模試：令和7・8年度の第一次検定と同じ出題数と解答数。[区分名, 解答数, {分野:出題数}]
const AM=[["電気通信工学",14,{"電気理論・電子回路":9,"通信理論・コンピュータ":10}],["電気通信設備",14,{"有線・光通信":5,"無線・アンテナ":5,"ネットワーク":5,"情報設備・セキュリティ":6,"放送・映像":5,"レーダ・交通・防災設備":2}],["関連分野",5,{"関連分野（電源・空調・土木・建築）":8}]];
const PM=[["設計・契約",2,{"設計・契約":2}],["法規",8,{"建設業法・労働法":7,"通信・道路などの法規":7}],["施工管理法",12,{"工事施工":4,"施工計画・工程・品質":7,"安全管理":3}],["応用能力",5,{[AP]:5}]];
const MINI=[["20問",20,{"電気理論・電子回路":2,"通信理論・コンピュータ":2,"有線・光通信":1,"無線・アンテナ":1,"ネットワーク":1,"情報設備・セキュリティ":1,"放送・映像":1,"関連分野（電源・空調・土木・建築）":1,"建設業法・労働法":2,"通信・道路などの法規":2,"工事施工":1,"施工計画・工程・品質":2,"安全管理":1,[AP]:2}]];
const MK={full:["全体",[...AM,...PM],270],am:["午前",AM,150],pm:["午後",PM,120],mini:["20問",MINI,40]};
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const blank=()=>({turn:0,items:{},log:[],range:"all",mode:"first",sec:"term",mocks:[],memo:{}});
const valid=v=>v&&typeof v==="object"&&v.items&&typeof v.items==="object"&&Array.isArray(v.log);
// 入門用だったときの記録（rec と hist）を、いまの形に直す。自信は 3=自信あり、2=たぶん、1=わからない だった
const isOld=v=>v&&typeof v==="object"&&v.rec&&typeof v.rec==="object"&&Array.isArray(v.hist);
function fromOld(v){
  const s=blank();s.turn=+v.turn||0;
  for(const id in v.rec){const r=v.rec[id];if(BY[id]&&r)s.items[id]={box:Math.max(0,Math.min(4,+r.box||0)),due:+r.due||0,n:+r.n||0,ok:+r.ok||0}}
  s.log=v.hist.filter(h=>h&&BY[h.id]).map(h=>({id:h.id,ok:!!h.ok,c:h.c>=1&&h.c<=3?3-h.c:1,d:String(h.d||"")}));
  return s}
let S=blank();
try{const v=JSON.parse(localStorage.getItem(KEY)||"null");if(valid(v))S=Object.assign(S,v);else if(isOld(v)){S=fromOld(v);localStorage.setItem(KEY,JSON.stringify(S))}}catch(e){}
let saveOk=true,cur=null,order=[],pick=null,peek=false,timer=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));saveOk=true}catch(e){saveOk=false}};
const src=()=>SRC[S.mode]||[],card=q=>!q.o,inR=(q,t)=>t==="all"||q.t===t;
const topics=()=>[...new Set(src().map(q=>q.t))];
const done=t=>{const a=src().filter(q=>inR(q,t));return a.length>0&&a.every(q=>S.items[q.id]&&S.items[q.id].box>=2)};
const label=q=>q.w||(q.q+(q.fig!==undefined?(q.t===S2?"（"+q.o[0]+"）":"（工程表"+(q.fig+1)+"）"):""));
const figHTML=q=>q.fig!==undefined?'<div class="fig">'+FIG[q.fig]+'</div>':"";
const pts=q=>'<ul class="pts">'+q.p.map(p=>'<li>'+esc(p)+'</li>').join("")+'</ul>';
const ansHTML=q=>card(q)?pts(q):'<div class="wa">'+esc(q.o[0])+'</div><p class="we">'+esc(q.e)+'</p>';
const ansText=q=>card(q)?q.p[0]:q.o[0];

function fillBar(){
  const kd=S.mode==="first"||S.mode==="mock"?S.mode:"second";
  for(const b of $$("[data-kind]"))b.setAttribute("aria-pressed",b.dataset.kind===kd);
  for(const b of $$("[data-mode]"))b.setAttribute("aria-pressed",b.dataset.mode===S.mode);
  $("#sub").hidden=kd!=="second";
  const ts=topics();$("#range").hidden=ts.length<2;if(!ts.includes(S.range))S.range="all";
  $("#range").innerHTML='<option value="all">すべての範囲</option>'+ts.map(t=>'<option value="'+esc(t)+'">'+esc(t)+(done(t)?"（済）":"")+'</option>').join("");
  $("#range").value=S.range;
}
$("#range").addEventListener("change",e=>{S.range=e.target.value;save();next()});
function setMode(m){if(m===S.mode)return;S.mode=m;if(SRC[m]&&m!=="first")S.sec=m;S.range="all";$("#exp").hidden=true;save();fillBar();next()}
for(const b of $$("[data-mode]"))b.addEventListener("click",()=>setMode(b.dataset.mode));
for(const b of $$("[data-kind]"))b.addEventListener("click",()=>{const k=b.dataset.kind;if(k!=="second")setMode(k);else if(S.mode==="first"||S.mode==="mock")setMode(S.sec||"term")});

function choose(){
  const it=S.items,no=cur&&cur.id,p=src().filter(q=>inR(q,S.range));
  const seen=p.filter(q=>it[q.id]&&q.id!==no),byDue=(a,b)=>it[a.id].due-it[b.id].due,due=seen.filter(q=>it[q.id].due<=S.turn);
  const bad=due.filter(q=>it[q.id].box===0).sort(byDue);if(bad.length)return bad[0];
  const fresh=p.filter(q=>!it[q.id]);
  // 「すべての範囲」では分野が偏らないよう、分野を順番に回す
  if(fresh.length){if(S.range!=="all")return fresh[0];const ts=[...new Set(fresh.map(q=>q.t))],t=ts[S.turn%ts.length];return fresh.find(q=>q.t===t)}
  if(due.length)return due.sort((a,b)=>it[a.id].box-it[b.id].box||byDue(a,b))[0];
  return seen.sort(byDue)[0]||p[0]||null;
}
const optsHTML=(q,ord,sel)=>{const two=ord.every(i=>q.o[i].length<=9);return '<div class="opts'+(two?" two":"")+'">'+ord.map((i,n)=>'<button class="opt'+(two?"":" l")+'" data-i="'+i+'" aria-pressed="'+(sel===i)+'">'+(n+1)+"．"+esc(q.o[i])+'</button>').join("")+'</div>'};
const row=(a,at)=>'<div class="row3">'+a.map((c,i)=>'<button '+at+'="'+i+'">'+c+'</button>').join("")+'</div>';
function next(){
  clearInterval(timer);pick=null;peek=false;
  if(S.mode==="mock"){cur=null;renderMock();return}
  cur=choose();if(!cur){$("#card").innerHTML='<p class="empty">この範囲の問題はありません。</p>';return}
  let h='<div class="meta">'+esc(cur.t)+'</div>';
  if(card(cur)){
    h+=cur.w?'<p class="q" style="text-align:center;margin:0">技術的な内容を2つ書く</p><p class="q big">'+esc(cur.w)+'</p>':'<p class="q">'+esc(cur.q)+'</p>';
    h+='<textarea class="ta" id="memo" rows="'+(cur.w?3:6)+'" aria-label="自分の答え" placeholder="ここに書いてみる（書かなくてもよい）">'+esc(S.memo[cur.id]||"")+'</textarea><button class="exb" id="show">'+(cur.w?"書ける内容を見る":"解答例を見る")+'</button><div id="ca" hidden><div class="exv">'+pts(cur)+'</div><div class="conf on"><div class="lb">自分の答えと比べて</div>'+row(SELF,"data-s")+'</div></div>';
  }else{
    order=shuffle(cur.o.map((_,i)=>i));
    h+='<p class="q">'+esc(cur.q)+'</p>'+figHTML(cur)+optsHTML(cur,order,null)+'<button class="exb" id="exb">解説を見る</button><div class="exv" id="exv" hidden></div><div class="conf" id="conf"><div class="lb">自信は？（押すと答え合わせ）</div>'+row(CONF,"data-c")+'</div>';
  }
  $("#card").innerHTML=h;
}
$("#card").addEventListener("input",e=>{if(e.target.id==="memo"&&cur){const v=e.target.value.slice(0,1500);if(v)S.memo[cur.id]=v;else delete S.memo[cur.id];save()}});
$("#card").addEventListener("click",e=>{
  const at=s=>e.target.closest(s);
  if(S.mode==="mock"){mockClick(at);return}
  if(!cur)return;
  if(at("#show")){$("#ca").hidden=false;at("#show").hidden=true;return}
  const s=at("[data-s]");if(s){answer(+s.dataset.s);return}
  if(at("#exb")){peek=true;const v=$("#exv");v.hidden=!v.hidden;v.innerHTML='<b>答え：'+esc(cur.o[0])+'</b><div>'+esc(cur.e)+'</div>';return}
  const c=at("[data-c]");if(c){answer(+c.dataset.c);return}
  const o=at(".opt");if(o){pick=+o.dataset.i;for(const b of $$(".opt"))b.setAttribute("aria-pressed",b===o);$("#conf").classList.add("on")}
});
function record(q,ok,c,mine,pk,mock){
  const it=S.items[q.id]||{box:0,due:0,n:0,ok:0},cc=pk?2:c;S.turn++;it.n++;
  if(ok){it.ok++;it.box=Math.min(4,cc===0?it.box+2:cc===1?it.box+1:it.box)}else it.box=0;
  it.due=S.turn+(ok&&cc===2?2:IV[it.box]);S.items[q.id]=it;
  const lg={id:q.id,ok,c,d:today()};if(!ok&&mine)lg.a=String(mine).slice(0,120);if(pk)lg.p=1;if(mock)lg.m=1;
  S.log.push(lg);if(S.log.length>3000)S.log=S.log.slice(-3000);
}
function answer(c){
  const q=cur,cd=card(q);if(!cd&&pick===null)return;
  const ok=cd?c<2:pick===0,mine=cd?"":q.o[pick],was=done(q.t);
  record(q,ok,c,mine,peek);save();
  let step="";
  if(done(q.t)&&(!was||S.range===q.t)){
    const ts=topics(),i=ts.indexOf(q.t),nx=ts.slice(i+1).concat(ts.slice(0,i)).find(t=>!done(t));
    step='<div class="step"><b>「'+esc(q.t)+'」がひと通りできました。</b>'+(nx?(S.range==="all"?"":'<br><button class="exb" data-go="'+esc(nx)+'">次へ：'+esc(nx)+'</button>'):"<br>"+MN[S.mode]+"は全部の範囲ができています。このあとは復習が出ます。")+'</div>';
    fillBar();
  }
  const ex=$("#exp");ex.hidden=false;ex.className="exp"+(ok?"":" ng");
  ex.innerHTML=(cd?'<div class="hd">前の問題：'+SELF[c]+'</div><p>'+esc(label(q))+'</p>'+(ok?"":'<p>もう一度出します。</p>'):
    '<div class="hd">前の問題：'+(ok?"正解":"不正解")+"（"+CONF[c]+(peek?"・解説を見た":"")+'）</div><div class="ans">'+(ok?"":"正解は ")+esc(q.o[0])+'</div>'+(ok?"":'<p>あなたの答え：'+esc(mine)+'</p>')+'<p>'+esc(q.e)+'</p>'+(ok?"":'<button class="exb" id="again">問題をもう一度見る</button><div id="agv" hidden><p>'+esc(q.q)+'</p>'+figHTML(q)+'</div>'))+step+(saveOk?"":'<p>この端末に記録を保存できませんでした。</p>');
  stats();next();window.scrollTo(0,0);
}
$("#exp").addEventListener("click",e=>{
  const g=e.target.closest("[data-go]");if(g){S.range=g.dataset.go;save();fillBar();next();g.closest(".step").innerHTML="<b>「"+esc(S.range)+"」に進みました。</b>";return}
  if(e.target.closest("#again")){const v=$("#agv");v.hidden=!v.hidden}
});

// ===== 模試 =====
// 問題は分野の中で内容の順に並んでいるので、n個の区間に分けて1問ずつ引くと内容が偏らない
const draw=(t,n)=>{const a=Q.filter(q=>q.t===t);return Array.from({length:n},(_,i)=>{const s=Math.floor(i*a.length/n),e=Math.floor((i+1)*a.length/n);return a[s+Math.floor(Math.random()*(e-s))].id})};
function newMock(k){
  const B=MK[k][1].map(([n,need,p])=>({n,need,ids:Object.entries(p).flatMap(([t,c])=>draw(t,c))})),ids=B.flatMap(b=>b.ids);
  return {k,B:B.map(b=>[b.n,b.need,b.ids.length]),ids,ord:ids.map(id=>shuffle(BY[id].o.map((_,i)=>i))),ans:ids.map(()=>null),i:0,end:Date.now()+MK[k][2]*60000};
}
const blk=(M,i)=>{let s=0;for(const [n,need,len] of M.B){if(i<s+len){const u=M.ans.slice(s,s+len).filter(a=>a!==null).length;return {n,need,len,s,u}}s+=len}};
const needAll=M=>M.B.reduce((a,b)=>a+b[1],0),usedAll=M=>M.ans.filter(a=>a!==null).length;
const left=()=>Math.max(0,Math.ceil((S.mock.end-Date.now())/1000)),clock=s=>(s>=3600?Math.floor(s/3600)+"時間":"")+Math.floor(s%3600/60)+"分"+String(s%60).padStart(2,"0")+"秒";
function renderMock(){
  const M=S.mock,el=$("#card");
  if(!M||!MK[M.k]||!M.ids.every(id=>BY[id])){
    S.mock=null;
    el.innerHTML='<p class="q"><b>第一次検定の模試</b></p><p style="margin:0 0 8px;font-size:14px">本番と同じで、区分ごとに決められた数だけ問題を選んで答えます。全体で60問中36問以上、応用能力で5問中2問以上の正解が合格の基準です。時間は目安です。途中で閉じても続きから解けますが、残り時間は進みます。</p><div class="opts"><button class="btn main" data-new="full">本番1回分（90問から60問・4時間30分）</button><button class="btn" data-new="am">午前だけ（55問から33問・2時間30分）</button><button class="btn" data-new="pm">午後だけ（35問から27問・2時間）</button><button class="btn" data-new="mini">短い模試（20問・40分）</button></div>'+(S.mocks.length?'<table class="tb">'+S.mocks.slice(-10).reverse().map(m=>'<tr><td>'+m.d+'　'+MK[m.k][0]+'</td><td>'+m.ok+' / '+m.n+'（'+m.p+'%）'+(m.ap===undefined?"":"応用"+m.ap+"/5")+'</td></tr>').join("")+'</table>':"");
    return}
  if(left()<=0){grade(true);return}
  const q=BY[M.ids[M.i]],b=blk(M,M.i),full=b.u>=b.need&&M.ans[M.i]===null,n=M.ids.length;let s=0;
  el.innerHTML='<div class="mh"><span>問 <b>'+(M.i+1)+'</b> / '+n+'（解答 '+usedAll(M)+' / '+needAll(M)+'）</span><span>残り <b id="clk">'+clock(left())+'</b></span></div><div class="blk">'+esc(b.n)+"："+(b.need===b.len?b.len+"問すべてに答える":b.len+"問から"+b.need+"問を選んで答える")+"（いま"+b.u+'問）</div><p class="q">'+esc(q.q)+'</p>'+figHTML(q)+optsHTML(q,M.ord[M.i],M.ans[M.i])+'<p class="warn" id="mw"'+(full?"":" hidden")+'>この区分は'+b.need+'問を選び終えています。変えるときは、ほかの問題の答えをもう一度押して外します。</p><div class="row3" style="margin-top:10px"><button data-mv="-1"'+(M.i?"":" disabled")+'>前へ</button><button data-list="1">一覧</button><button data-mv="1"'+(M.i<n-1?"":" disabled")+'>次へ</button></div><div id="ml" hidden><div class="grid">'+M.B.map(([nm,need,len])=>{const r='<h4>'+esc(nm)+"（"+len+"問から"+need+'問）</h4>'+M.ids.slice(s,s+len).map((_,j)=>{const i=s+j;return '<button data-to="'+i+'" aria-label="問'+(i+1)+(M.ans[i]!==null?"（解答ずみ）":"")+'" class="'+(M.ans[i]!==null?"dn ":"")+(i===M.i?"cu":"")+'">'+(i+1)+'</button>'}).join("");s+=len;return r}).join("")+'</div></div><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn'+(usedAll(M)===needAll(M)?" main":"")+'" id="mg">採点する</button><button class="btn" id="mq">やめる</button></div>';
  clearInterval(timer);timer=setInterval(()=>{const c=$("#clk");if(!c||S.mode!=="mock"||!S.mock){clearInterval(timer);return}const t=left();c.textContent=clock(t);if(t<=0)grade(true)},1000);
}
function twice(b,txt,fn){if(b.classList.contains("arm")){fn();return}const o=b.textContent;b.classList.add("arm");b.textContent=txt;setTimeout(()=>{if(b.classList.contains("arm")){b.classList.remove("arm");b.textContent=o}},4000)}
function mockClick(at){
  const n=at("[data-new]");if(n){S.mock=newMock(n.dataset.new);save();$("#exp").hidden=true;renderMock();window.scrollTo(0,0);return}
  if(at("#mback")){renderMock();window.scrollTo(0,0);return}
  const M=S.mock;if(!M)return;
  const go=i=>{M.i=i;save();renderMock();window.scrollTo(0,0)};
  const o=at(".opt");if(o){const v=+o.dataset.i,b=blk(M,M.i);if(M.ans[M.i]===v)M.ans[M.i]=null;else if(M.ans[M.i]===null&&b.u>=b.need)return;else M.ans[M.i]=v;save();renderMock();return}
  const mv=at("[data-mv]");if(mv){go(M.i+ +mv.dataset.mv);return}
  const to=at("[data-to]");if(to){go(+to.dataset.to);return}
  if(at("[data-list]")){const l=$("#ml");l.hidden=!l.hidden;return}
  if(at("#mg")){const r=needAll(M)-usedAll(M);twice(at("#mg"),(r?"あと"+r+"問たりません。":"")+"もう一度押すと採点",()=>grade(false));return}
  if(at("#mq"))twice(at("#mq"),"もう一度押すと破棄",()=>{S.mock=null;save();renderMock()});
}
function grade(over){
  clearInterval(timer);const M=S.mock;if(!M)return;
  const R=M.ids.map((id,i)=>({q:BY[id],a:M.ans[i],ok:M.ans[i]===0})),n=needAll(M),okN=R.filter(r=>r.ok).length,p=Math.floor(okN*100/n);
  for(const r of R)if(r.a!==null)record(r.q,r.ok,r.ok?1:2,r.q.o[r.a],false,true);
  let s=0,ap;const T=M.B.map(([nm,need,len])=>{const k=R.slice(s,s+len).filter(r=>r.ok).length;s+=len;if(nm==="応用能力")ap=k;return '<tr><td>'+esc(nm)+'</td><td>'+k+' / '+need+'</td></tr>'}).join("");
  const line=Math.ceil(n*.6),pass=okN>=line,apOk=ap===undefined||ap>=2;
  S.mocks=S.mocks.concat({d:today(),k:M.k,n,ok:okN,p,...(ap===undefined?{}:{ap})}).slice(-50);S.mock=null;save();stats();
  const li=r=>'<details><summary>'+esc(label(r.q))+'</summary>'+figHTML(r.q)+(r.a===null||r.ok?"":'<div class="wm">あなたの答え：'+esc(r.q.o[r.a])+'</div>')+ansHTML(r.q)+'</details>',bad=R.filter(r=>r.a!==null&&!r.ok),un=R.filter(r=>r.a===null);
  $("#card").innerHTML='<div class="meta">模試の結果　'+MK[M.k][0]+(over?"（時間切れ）":"")+'</div><div class="score">'+okN+' / '+n+'問</div><p style="margin:0 0 8px"><b>'+(pass&&apOk?"合格の基準に届いています。":"合格の基準に届いていません。")+'</b>'+(M.k==="full"?"全体は":"60%の目安は")+line+'問以上で、'+(pass?"届いています。":"あと"+(line-okN)+"問です。")+(ap===undefined?"":"応用能力は2問以上で、"+ap+"問でした。")+'</p><table class="tb">'+T+'</table><div class="wl"><details open><summary><h3>間違えた問題（'+bad.length+'問）</h3></summary>'+(bad.map(li).join("")||"<p>なし</p>")+'</details><details><summary><h3>答えなかった問題（'+un.length+'問）</h3></summary>'+(un.map(li).join("")||"<p>なし</p>")+'</details></div><button class="btn main" id="mback" style="margin-top:12px">模試の一覧へ</button>';
  window.scrollTo(0,0);
}

// ===== 記録・まとめ =====
function stats(){const t=S.log.filter(x=>x.d===today());$("#sToday").textContent=t.length;$("#sTodayOk").textContent=t.filter(x=>x.ok).length;$("#sAll").textContent=S.log.length}
const showSum=t=>{const s=$("#sum");s.hidden=false;s.textContent=t;const b=$("#btnCopy");b.hidden=false;b.textContent="まとめをコピー"};
const pct=(a,b)=>b?Math.round(a*100/b)+"%":"-",mockLine=()=>S.mocks.slice(-5).map(m=>m.d.slice(5)+" "+MK[m.k][0]+" "+m.ok+"/"+m.n).join("、")||"なし";
$("#btnSum").addEventListener("click",()=>{
  const L=S.log,t=L.filter(x=>x.d===today()),recent=L.slice(-60),bad={};
  for(const x of recent){const q=BY[x.id];if(q&&(!x.ok||x.c===2))bad[q.t]=(bad[q.t]||0)+1}
  const weak=Object.entries(bad).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+"（"+v+"回）"),wq=[...new Set(recent.filter(x=>!x.ok).map(x=>x.id))].slice(-3).map(id=>BY[id]).filter(Boolean).map(q=>"・"+label(q));
  showSum("1級電気通信工事施工管理ドリルのまとめ（"+today()+"）\n今日："+t.length+"問中"+t.filter(x=>x.ok).length+"問正解\n累計："+L.length+"問中"+L.filter(x=>x.ok).length+"問正解\n模試："+mockLine()+"\n苦手（最近60問で不正解か自信なし）："+(weak.join("、")||"なし")+"\n最近間違えた問題：\n"+(wq.join("\n")||"なし"));
});
function gather(){
  const info={};S.log.forEach((x,i)=>{const q=BY[x.id];if(!q)return;const r=info[x.id]||(info[x.id]={q,bad:0,good:0,c2:0});if(x.ok)r.good++;else{r.bad++;if(x.a)r.mine=x.a}if(x.c===2)r.c2++;r.last=x.ok;r.i=i});
  return Object.values(info).sort((a,b)=>b.i-a.i);
}
$("#btnAi").addEventListener("click",()=>{
  const L=S.log.filter(x=>BY[x.id]),rows=gather(),tp={};
  const out=["1級電気通信工事施工管理ドリルの記録（"+today()+"時点）","回答数："+L.length+"回（正解率"+pct(L.filter(x=>x.ok).length,L.length)+"）","模試："+mockLine(),"","形式ごと（解いた問題数／全問、正解率）"];
  for(const m in SRC){const g=L.filter(x=>MODE[x.id]===m);out.push(MN[m]+"："+new Set(g.map(x=>x.id)).size+"／"+SRC[m].length+"問、"+pct(g.filter(x=>x.ok).length,g.length))}
  for(const r of rows){const o=tp[r.q.t]||(tp[r.q.t]={n:0,ok:0});o.n+=r.good+r.bad;o.ok+=r.good}
  const tw=Object.entries(tp).filter(([,o])=>o.ok<o.n).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n),still=rows.filter(r=>!r.last);
  out.push("","正解率の低い範囲（回答数、正解率）",...(tw.length?tw.map(([k,o])=>k+"："+o.n+"回、"+pct(o.ok,o.n)):["なし"]),"","まだ間違えたままの問題（"+still.length+"問、新しい順）",...(still.length?still.slice(0,40).map(r=>"・"+label(r.q).slice(0,90)+"（間違い"+r.bad+"回"+(r.mine?"、最後の答え「"+r.mine+"」":"")+"、正解「"+ansText(r.q)+"」）"):["なし"]));
  showSum(out.join("\n"));
});
$("#btnCopy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#sum").textContent);$("#btnCopy").textContent="コピーしました"}catch(e){$("#btnCopy").textContent="長押しで選んでコピーしてください"}});
$("#btnWrong").addEventListener("click",()=>{
  const w=$("#wl");w.hidden=!w.hidden;if(w.hidden)return;
  const rows=gather(),li=r=>'<details><summary>'+esc(label(r.q))+'<div class="wm">'+esc(r.q.t)+"・正解"+r.good+"回・間違い"+r.bad+'回</div></summary>'+figHTML(r.q)+(r.mine?'<div class="wm">最後に間違えた答え：'+esc(r.mine)+'</div>':"")+ansHTML(r.q)+'</details>';
  const sec=(t,a,op)=>'<details class="sec"'+(op?" open":"")+'><summary><h3>'+t+"（"+a.length+'問）</h3></summary>'+(a.map(li).join("")||"<p>なし</p>")+'</details>';
  w.innerHTML=rows.length?sec("まだ間違えたまま",rows.filter(r=>!r.last),true)+sec("前は間違えたが、その後は正解",rows.filter(r=>r.last&&r.bad),false)+sec("ずっと正解",rows.filter(r=>!r.bad),false):"<p>解いた問題はまだありません。</p>";
});
$("#btnBk").addEventListener("click",()=>{const b=$("#bk");b.hidden=!b.hidden;if(!b.hidden){$("#bkText").value=JSON.stringify(S);$("#bkMsg").textContent=""}});
$("#bkCopy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#bkText").value);$("#bkMsg").textContent="コピーしました"}catch(e){$("#bkMsg").textContent="長押しで全部選んでコピーしてください"}});
$("#bkLoad").addEventListener("click",()=>{
  let v=null;try{v=JSON.parse($("#bkText").value)}catch(e){}
  if(isOld(v)&&Object.keys(v.rec).every(id=>BY[id]))v=fromOld(v);
  // 問題の番号がほかの資格と重なるので、このドリルだけにある memo と sec で見分ける
  if(!valid(v)||!v.memo||!v.sec||!Array.isArray(v.mocks)){$("#bkMsg").textContent="読み込めませんでした。このドリルで保存した文字を、そのまま貼り付けてください";return}
  S=Object.assign(blank(),v);if(!SRC[S.mode]&&S.mode!=="mock")S.mode="first";cur=null;save();fillBar();stats();next();$("#bkMsg").textContent="戻しました（"+S.log.length+"問分）";
});
$("#danger").addEventListener("click",e=>twice(e.target,"もう一度押すと記録を消します",()=>{S=Object.assign(blank(),{mode:S.mode,sec:S.sec});cur=null;save();e.target.classList.remove("arm");e.target.textContent="記録を消す";for(const s of ["#exp","#sum","#wl","#bk","#btnCopy"])$(s).hidden=true;fillBar();stats();next()}));
if(!SRC[S.mode]&&S.mode!=="mock")S.mode="first";
fillBar();stats();next();
}

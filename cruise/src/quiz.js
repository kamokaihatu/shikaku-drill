function inRange(x){return S.range==="all"||x.t===S.range||"s"+x.s===S.range;}
function pool(){return ALL.filter(function(x){return inRange(x)&&(S.mode!=="write"||x.kind==="write");});}
function pick(){
  var list=pool();
  if(!list.length){return null;}
  if(list.length>1){list=list.filter(function(x){return x.id!==S.last;});}
  var T=S.turn;
  var wrong=list.filter(function(x){var r=S.rec[x.id];return r&&r.box===0&&r.n>0&&r.due<=T;});
  if(wrong.length){return wrong[0];}
  var unseen=list.filter(function(x){return !S.rec[x.id]||!S.rec[x.id].n;});
  if(unseen.length){return unseen[Math.floor(Math.random()*unseen.length)];}
  return list.sort(function(a,b){return S.rec[a.id].due-S.rec[b.id].due;})[0];
}

/* ===== 画面 ===== */
var cur=null, sel=null, typed="";
function $(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
/* 記述の答え合わせ: ひらがな・半角・中点・空白・長音の違いは問わない */
function norm(s){return String(s).normalize("NFKC").replace(/[ぁ-ゖ]/g,function(c){return String.fromCharCode(c.charCodeAt(0)+96);}).replace(/&/g,"アンド").replace(/[\s・･ー\-‐－=＝]/g,"").toUpperCase();}
function judge(x,s,t){return x.kind==="write"?x.o.some(function(a){return norm(a)===norm(t)&&norm(t)!=="";}):s===0;}

function renderHead(){
  var d=today(),n=0,ok=0;
  S.hist.forEach(function(h){if(h.d===d){n++;if(h.ok)ok++;}});
  var done=ALL.filter(function(x){return S.rec[x.id]&&S.rec[x.id].n;}).length;
  $("stat").textContent="今日 "+n+"問中 "+ok+"正解・累計 "+S.turn+"問・解いた種類 "+done+"/"+ALL.length;
}
function renderSwitch(){
  var M=[["choose","練習"],["write","記述"],["test","模試"]];
  $("modes").innerHTML=M.map(function(m){return '<button data-m="'+m[0]+'" class="'+(S.mode===m[0]?"on":"")+'">'+m[1]+'</button>';}).join("");
  var ok=function(f){return ALL.some(function(x){return f(x)&&(S.mode!=="write"||x.kind==="write");});};
  var h='<option value="all">すべての範囲</option>';
  SEC.forEach(function(s){
    if(!ok(function(x){return x.s===s[0];}))return;
    h+='<option value="s'+s[0]+'">'+s[0]+' '+esc(s[1])+'（全部）</option>';
    UNITS.forEach(function(u){if(u.charAt(0)===s[0]&&ok(function(x){return x.t===u;}))h+='<option value="'+esc(u)+'">　'+esc(u.split("：")[1])+'</option>';});
  });
  $("range").innerHTML=h;$("range").value=S.range;
  if($("range").selectedIndex<0){S.range="all";$("range").value="all";}
}

/* ===== 模試 ===== */
function startExam(full){
  var ids=[];
  if(full){SEC.forEach(function(s){
    var a=function(k,n){return shuffle(ALL.filter(function(x){return x.s===s[0]&&x.kind===k;})).slice(0,n);};
    a("choose",s[2]-s[3]).concat(a("write",s[3])).forEach(function(x){ids.push(x.id);});
  });}else{ids=shuffle(ALL.filter(inRange).map(function(x){return x.id;})).slice(0,20);}
  S.exam={full:full,ids:ids,ans:[],t0:Date.now()};save();nextQ();
}
function examMenu(){
  $("card").innerHTML='<div class="unit">模試</div><p class="q">本番と同じ100問・60分を目安に、5つの分野を続けて解きます。答え合わせは最後にまとめて出ます。途中で閉じても続きから解けます。</p><button class="go" data-a="full">本番形式 100問を始める</button><button class="go alt" data-a="mini">上で選んだ範囲から20問</button>';
}
function showResult(){
  var E=S.exam,n=E.ids.length,ok=0,by={},miss=[];
  E.ids.forEach(function(id,i){var x=BYID[id];if(!x)return;by[x.s]=by[x.s]||[0,0];by[x.s][1]++;if(E.ans[i].ok){ok++;by[x.s][0]++;}else miss.push([x,E.ans[i].p]);});
  var pct=Math.round(ok*100/n),low=false,min=Math.max(1,Math.round((E.t1-E.t0)/60000));
  var h='<div class="unit">模試の結果</div><div class="word">'+n+'問中 '+ok+'問正解（'+pct+'%）</div><table class="tb">';
  SEC.forEach(function(s){var b=by[s[0]];if(!b)return;var bad=b[0]/b[1]<0.6;if(bad)low=true;h+='<tr><td>'+esc(s[1])+'</td><td>'+b[0]+' / '+b[1]+(E.full&&bad?'　60%未満':'')+'</td></tr>';});
  h+='</table>';
  if(E.full)h+='<p class="q">'+(ok/n>=0.7&&!low?'合格の目安に届いています。':'合格の目安（各分野60%・全体70%）には、まだ届いていません。')+'</p><p class="hint">かかった時間 '+min+'分'+(min>60?'（本番は60分）':'')+'</p>';
  h+=miss.length?'<p class="q">間違えた問題</p>'+miss.map(function(m){var x=m[0];return '<div class="miss">'+esc(x.q)+'<br><b>'+esc(x.o[0])+'</b>　<span class="hint">あなたの答え：'+esc(m[1])+'</span><br><span class="hint">'+esc(x.e)+'</span></div>';}).join(""):'<p class="q">全問正解です。</p>';
  $("card").innerHTML=h+'<button class="go" data-a="again">模試の最初に戻る</button>';
  cur=null;window.scrollTo(0,0);
}
function nextQ(){
  sel=null;typed="";cur=null;
  if(S.mode==="test"){
    var E=S.exam;
    $("fb").style.display="none";
    if(!E){examMenu();return;}
    if(E.ans.length>=E.ids.length){showResult();return;}
    cur=BYID[E.ids[E.ans.length]];
  }else{$("fb").style.display="";cur=pick();}
  if(cur)cur.order=shuffle(cur.o.map(function(_,i){return i;}));
  renderCard();window.scrollTo(0,0);
}
function ready(){return cur.kind==="write"?norm(typed)!=="":sel!==null;}
function renderCard(){
  var el=$("card"),test=S.mode==="test";
  if(!cur){el.innerHTML='<div class="q">この範囲には、この形式の問題がありません。</div>';return;}
  var h='<div class="unit">'+(test?'模試 '+(S.exam.ans.length+1)+'/'+S.exam.ids.length+'　'+Math.floor((Date.now()-S.exam.t0)/60000)+'分経過　':'')+esc(cur.t)+'</div><p class="q">'+esc(cur.q)+'</p>';
  if(cur.kind==="write")h+='<input class="wr" id="wr" aria-label="答え" placeholder="カタカナで入力" autocomplete="off" autocapitalize="off" value="'+esc(typed)+'">';
  else h+='<div class="opts">'+cur.order.map(function(i){return '<button class="opt'+(sel===i?" sel":"")+'" data-i="'+i+'">'+esc(cur.o[i])+'</button>';}).join("")+'</div>';
  var d=ready()?"":" disabled";
  h+=test?'<button class="go" data-c="2"'+d+'>'+(S.exam.ans.length+1===S.exam.ids.length?"答え合わせ":"次へ")+'</button><div class="ctl"><button data-a="skip">わからない</button><button data-a="quit">模試をやめる</button></div>'
    :'<div class="conf"><button class="c3" data-c="3"'+d+'>自信あり</button><button class="c2" data-c="2"'+d+'>たぶん</button><button class="c1" data-c="1">全然わからない</button></div>';
  el.innerHTML=h;
}
function grade(c){
  var ok=judge(cur,sel,typed),ans=cur.o[0],p=cur.kind==="write"?(typed.trim()||"(未記入)"):(sel===null?"(未選択)":cur.o[sel]);
  var r=S.rec[cur.id]||{box:0,due:0,n:0,ok:0},box=r.box;
  if(!ok){box=0;}else if(c===3){box=Math.min(4,box+2);}else if(c===2){box=Math.min(4,box+1);}
  S.turn++;r.n++;if(ok)r.ok++;r.box=box;
  r.due=S.turn+((ok&&c!==1)?GAP[box]:2);
  S.rec[cur.id]=r;
  S.hist.push({d:today(),id:cur.id,ok:ok,c:c});
  if(S.hist.length>3000){S.hist=S.hist.slice(-3000);}
  if(S.mode==="test"){S.exam.ans.push({ok:ok,p:p});if(S.exam.ans.length===S.exam.ids.length)S.exam.t1=Date.now();}
  else{
    $("fb").className="fb "+(ok?"ok":"ng");
    $("fb").innerHTML='<span class="ex">'+esc(cur.q)+'</span><br><b class="r">'+(ok?"正解":"不正解")+'</b>'+(ok?"":'　あなたの答え：'+esc(p))+'<br><span class="ans">答え：'+esc(ans)+'</span><br><span class="ex">'+esc(cur.e)+'</span>';
  }
  S.last=cur.id;
  save();renderHead();nextQ();
}


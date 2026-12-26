(function(){
  var $=function(i){return document.getElementById(i)},KEY='osusume-v1';
  var I={};D.items.forEach(function(x){I[x.k]=x});
  var TN={};D.topics.forEach(function(g){g[1].forEach(function(t){TN[t[0]]=t[1]})});
  var EDU=[['jhs','中学校'],['hs','高校'],['sen','専門学校'],['col','短大・高専'],['univ','大学・大学院']];
  var RANK={};EDU.forEach(function(e,i){RANK[e[0]]=i});
  var LV=['','やさしい','ややさしい','ふつう','難しい','とても難しい'];
  function blank(){return {topics:[],own:[],age:'',edu:'',deps:[],exp:[],nox:false,mode:'',kind:'',wk:'',hr:''}}
  var A=blank();
  try{var s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object')for(var k in A)if(typeof s[k]===typeof A[k])A[k]=s[k];}catch(e){}
  A.own=A.own.filter(function(k){return I[k]});A.topics=A.topics.filter(function(k){return TN[k]});
  function save(){try{localStorage.setItem(KEY,JSON.stringify(A))}catch(e){}}
  function el(t,p,c){var n=document.createElement(t);for(var k in p||{})k==='text'?n.textContent=p[k]:k in n?n[k]=p[k]:n.setAttribute(k,p[k]);(c||[]).forEach(function(x){if(x)n.append(x)});return n}
  // 持っている資格の欄では、試験の段階の名前を外す
  function lic(n){return n.replace(/[（(](?:1次(?:・2次)?|学科|短答式)[）)]$/,'').replace('、1次）','）')}
  // 検索のしかたは、一覧ページと同じ search.js に合わせる
  D.items.forEach(function(x){x.s=searchText(x.n,true)});
  function toggle(list,v,on){var i=list.indexOf(v);if(on&&i<0)list.push(v);if(!on&&i>=0)list.splice(i,1)}
  function chip(list,v,label){
    var i=el('input',{type:'checkbox',value:v,checked:list.indexOf(v)>=0});
    i.onchange=function(){toggle(list,v,i.checked);save()};
    return el('label',{},[i,label]);
  }
  function pick(k){
    var i=el('input',{type:'checkbox',value:k,checked:A.own.indexOf(k)>=0});
    i.onchange=function(){toggle(A.own,k,i.checked);save();owned()};
    return el('label',{className:'pick'},[i,lic(I[k].n)]);
  }
  function owned(){
    document.querySelectorAll('#hits input,#all input').forEach(function(i){i.checked=A.own.indexOf(i.value)>=0});
    $('own').replaceChildren.apply($('own'),A.own.map(function(k){
      var b=el('button',{type:'button',text:lic(I[k].n)+' ×'});b.setAttribute('aria-label',lic(I[k].n)+'を外す');
      b.onclick=function(){toggle(A.own,k,false);save();owned();$('q').focus()};return b}));
  }
  function find(){
    var w=searchText($('q').value).split(/\s+/).filter(Boolean),h=$('hits');h.hidden=!w.length;if(!w.length)return;
    var r=D.items.filter(function(x){return w.every(function(y){return x.s.indexOf(y)>=0})});
    h.replaceChildren.apply(h,r.length?r.slice(0,20).map(function(x){return pick(x.k)}):[el('p',{className:'note',text:'見つかりませんでした。別の言葉で探してください。'})]);
    if(r.length>20)h.append(el('p',{className:'note',text:'ほかにも'+(r.length-20)+'件あります。言葉を足すと絞れます。'}));
  }
  function opts(sel,list,v){sel.replaceChildren.apply(sel,list.map(function(o){return el('option',{value:o[0],text:o[1]})}));sel.value=v;if(sel.selectedIndex<0)sel.selectedIndex=0}
  var YR=[['0','1年未満'],['1','1年'],['2','2年'],['3','3年'],['4','4年'],['5','5年'],['6','6年'],['7','7年'],['8','8年'],['9','9年'],['10','10年'],['11','11年以上']];
  function exps(){
    $('exps').replaceChildren.apply($('exps'),A.exp.map(function(x,i){
      var a=el('select',{'aria-label':'仕事の種類'}),b=el('select',{'aria-label':'年数'}),c=el('button',{type:'button',text:'消す'});
      opts(a,[['','仕事を選ぶ']].concat(Object.keys(D.exps).map(function(k){return [k,D.exps[k]]})),x[0]);opts(b,YR,String(x[1]));
      a.onchange=function(){x[0]=a.value;save()};b.onchange=function(){x[1]=+b.value;save()};
      c.onclick=function(){A.exp.splice(i,1);save();exps();$('addx').focus()};
      return el('div',{className:'xr'},[a,b,c])}));
    $('nox').checked=A.nox;$('nox').disabled=A.exp.length>0;
  }
  function form(){
    $('topics').replaceChildren.apply($('topics'),D.topics.map(function(g){return el('fieldset',{},[el('legend',{text:g[0]}),el('div',{className:'chips'},g[1].map(function(t){return chip(A.topics,t[0],t[1])}))])}));
    $('all').replaceChildren.apply($('all'),D.groups.map(function(g){return el('details',{},[el('summary',{text:g[0]}),el('div',{},g[1].map(pick))])}));
    opts($('age'),[['','答えない'],['15','15歳以下']].concat([16,17,18,19,20].map(function(n){return [''+n,n+'歳']}),[['21','21歳以上']]),A.age);
    opts($('edu'),[['','答えない']].concat(EDU),A.edu);
    $('deps').replaceChildren.apply($('deps'),Object.keys(D.deps).map(function(k){return chip(A.deps,k,D.deps[k])}));
    ['mode','kind','wk','hr'].forEach(function(k){$(k).value=A[k]});
    exps();owned();$('q').value='';find();
  }
  ['age','edu','mode','kind','wk','hr'].forEach(function(k){$(k).onchange=function(){A[k]=$(k).value;save()}});
  $('q').oninput=find;$('q').onkeydown=function(e){if(e.key==='Enter')e.preventDefault()};
  $('addx').onclick=function(){A.exp.push(['',1]);A.nox=false;save();exps();$('exps').lastChild.querySelector('select').focus()};
  $('nox').onchange=function(){A.nox=$('nox').checked;save()};

  // 受験資格。式の1つずつを 1=満たす 0=満たさない null=答えがない、文字=S C ? で返す
  function has(k){return k.slice(-1)==='*'?A.own.some(function(o){return o.indexOf(k.slice(0,-1))===0}):A.own.indexOf(k)>=0}
  function tok(t){
    if(t==='S'||t==='C'||t==='?')return t;
    var i=t.indexOf(':'),k=i<0?'a':t.slice(0,i),v=t.slice(i+1);
    if(k==='a')return A.age?+(+A.age>=+t.slice(1)):null;
    if(k==='o')return +v.split(',').some(has);
    if(k==='o4')return +v.split(';').every(function(g){return g.split('~').some(has)});
    if(k==='e')return A.edu?+(RANK[A.edu]>=RANK[v]):null;
    if(k==='d'){if(A.deps.length)return +(v==='R'||v.split(',').some(function(d){return A.deps.indexOf(d)>=0}));return A.edu==='jhs'?0:null}
    var m=v.match(/^(\D+)(\d+)$/),x=A.exp.filter(function(e){return e[0]});
    if(!x.length)return A.nox?0:null;
    return +x.some(function(e){return e[0]===m[1]&&e[1]>=+m[2]});
  }
  // open=だれでも ok=満たしていそう check=確かめが必要 weak=今の答えでは当てはまらない school=学校が必要 no=足りない
  function elig(x){
    if(!x.e.length)return 'open';
    var best='no',o=['no','school','weak','check','ok'];
    x.e.forEach(function(alt){
      var r=alt.map(tok),s=r.indexOf(0)>=0?'no':r.indexOf('S')>=0?'school':alt.length===1&&r[0]==='?'?'weak':r.some(function(v){return v!==1})?'check':'ok';
      if(o.indexOf(s)>o.indexOf(best))best=s});
    return best;
  }
  function hoursText(h){return h<=8?'1日ほど':h>=1000?'約'+h.toLocaleString()+'時間以上':'約'+h+'時間'}
  function diagnose(){
    var hide={},up={},own=A.own;
    own.forEach(function(k){hide[k]=1});
    D.ladders.forEach(function(l){var top=-1;l.forEach(function(k,i){if(has(k))top=i});
      l.forEach(function(k,i){if(top>=0&&i<top)hide[k]=1;if(top>=0&&i>top)up[k]={from:l[top],d:i-top}})});
    D.covers.forEach(function(c){if(has(c[0]))c.slice(1).forEach(function(k){hide[k]=1})});
    var step={};D.steps.forEach(function(s){var f=s[0].filter(has);if(f.length)s[1].forEach(function(k){(step[k]=step[k]||[]).push([f[f.length-1],s[2]])})});
    var mine={},lvl={},nOwn=0;own.forEach(function(k){I[k].t.forEach(function(t,i){mine[t]=(mine[t]||0)+(i?1:2);lvl[t]=Math.max(lvl[t]||0,I[k].l)});nOwn++});
    var maxMine=Math.max.apply(0,[1].concat(Object.keys(mine).map(function(t){return mine[t]})));
    var avail=A.wk&&A.hr?A.wk*A.hr:0,out=[];
    D.items.forEach(function(x){
      if(hide[x.k]||A.kind==='s'&&x.c||A.kind==='k'&&!x.c)return;
      var s=0,why=[],hit=x.t.filter(function(t){return A.topics.indexOf(t)>=0}),u=up[x.k],st=step[x.k],near=x.t.filter(function(t){return mine[t]});
      if(A.topics.length&&!hit.length&&!(u||st))return;
      if(!A.topics.length&&!near.length&&!(u||st)&&A.mode!=='new')return;
      if(hit.length){s+=(hit[0]===x.t[0]?40:24)+(hit.length-1)*6;why.push('選んだ分野「'+hit.map(function(t){return TN[t]}).join('」「')+'」の資格です。')}
      else if(A.topics.length)s-=12;
      var f=A.mode==='up'?1.4:A.mode==='new'?.25:1;
      if(u){s+=(u.d===1?34:12)*f;why.push('持っている「'+lic(I[u.from].n)+'」の'+(u.d===1?'次に進む資格です。':'先にある資格です。'))}
      if(st){s+=(26+Math.min(st.length-1,2)*4)*f;why.push('「'+lic(I[st[0][0]].n)+'」が生かせます。'+st[0][1])}
      if(near.length&&!hit.length){s+=14*mine[near[0]]/maxMine*f;if(!u&&!st&&A.mode!=='new')why.push('持っている資格と同じ「'+TN[near[0]]+'」の分野です。')}
      if(A.mode==='new'){if(near.length)s-=hit.length?12:40;else why.push('持っている資格とは違う分野です。')}
      var e=elig(x);
      if(e==='ok'){s+=8;if(x.e.some(function(a){return a.some(function(t){return t[0]==='x'})&&a.every(function(t){return tok(t)===1})})){s+=16;why.push('答えた仕事の経験が、受験資格に当てはまりそうです。')}}if(e==='check')s-=8;
      if(avail){if(x.h<=avail){s+=8+6*x.h/avail;why.push('勉強時間の目安は'+hoursText(x.h)+'で、答えた時間（約'+avail.toLocaleString()+'時間）に収まりそうです。')}
        else{s-=x.h<=avail*1.3?6:34;why.push('勉強時間の目安は'+hoursText(x.h)+'で、答えた時間（約'+avail.toLocaleString()+'時間）では足りないかもしれません。')}}
      var base=Math.max.apply(0,[0].concat(near.map(function(t){return lvl[t]}))),want=base?Math.min(base+.5,4):2;
      if(!u||u.d>1)s-=Math.abs(x.l-want)*(avail?3:6);
      s+=x.p*4;
      out.push({x:x,s:s,why:why,e:e})});
    out.sort(function(a,b){return b.s-a.s||a.x.h-b.x.h});
    // 同じ系列は上位に1つだけ
    var fam={};D.ladders.concat(D.kin).forEach(function(l,i){l.forEach(function(k){(fam[k]=fam[k]||[]).push(i)})});
    var top=[],more=[],later=[],used={},cnt={};
    out.forEach(function(r){
      if(r.e==='no'||r.e==='weak'||r.e==='school'){if(r.s>10&&later.length<6)later.push(r);return}
      var fs=fam[r.x.k]||[],t=r.x.t[0],dup=fs.some(function(i){return used[i]});
      // 分野をいくつも選んだときは、1つの分野に偏らせない
      var lim=A.topics.length>1?Math.max(1,Math.ceil(5/Math.min(A.topics.length,5))):5;
      if(top.length<5&&!dup&&(cnt[t]||0)<lim){fs.forEach(function(i){used[i]=1});cnt[t]=(cnt[t]||0)+1;top.push(r)}
      else if(more.length<12)more.push(r)});
    while(top.length<5&&more.length)top.push(more.shift());
    top.sort(function(a,b){return b.s-a.s});
    return {top:top,more:more,later:later};
  }
  var EL={open:['受験資格','条件はありません。'],ok:['受けられそうです。',''],check:['条件があります。',''],weak:['今の答えだけでは、条件に当てはまるか分かりません。',''],school:['学校や養成施設の卒業が必要です。',''],no:['今の答えでは、条件に届いていません。','']};
  function eligText(r){
    if(r.e==='open')return [r.x.c?'だれでも受講できます。':'だれでも受験できます。',r.x.m.replace(/^試験はだれでも受けられます。/,'')];
    return [r.e==='ok'?(r.x.c?'受講できそうです。':'受験できそうです。'):EL[r.e][0],r.x.m];
  }
  function links(x){
    var v=el('span',{className:'vh',text:'（'+x.n+'）'});
    return el('div',{className:'ln'},[el('a',{className:'drill',href:'../'+x.k.split('#')[0]+'/'},['ドリル',v]),el('a',{href:x.u[1],target:'_blank',rel:'noopener'},[x.u[0],v.cloneNode(true)])]);
  }
  function meta(x){return (x.c?'講習':'試験')+'、難しさは'+LV[x.l]+'、'+(x.c?'かかる時間':'勉強時間')+'は'+hoursText(x.h)}
  function eligNode(r){var t=eligText(r);return el('p',{className:'el'+(r.e==='open'||r.e==='ok'?'':' ck')},[el('b',{text:t[0]}),t[1]])}
  function item(r){return el('li',{},[el('b',{text:r.x.n}),el('p',{className:'meta',text:meta(r.x)}),r.why[0]?el('p',{text:r.why[0]}):null,eligNode(r),links(r.x)])}
  var last=null;
  function show(r){
    var h=$('res');h.replaceChildren();last=r;
    var t=el('h2',{tabIndex:-1,text:r.top.length?'おすすめの資格':'合う資格が見つかりませんでした'});h.append(t);
    if(!r.top.length)h.append(el('p',{text:'分野を増やすか、取り方を「試験と講習の両方」にすると見つかりやすくなります。'}));
    r.top.forEach(function(x,i){h.append(el('article',{className:'card'},[el('h3',{text:(i+1)+'. '+x.x.n}),el('p',{className:'meta',text:meta(x.x)}),x.why.length?el('ul',{},x.why.map(function(w){return el('li',{text:w})})):null,eligNode(x),links(x.x)]))});
    if(r.more.length)h.append(el('details',{},[el('summary',{text:'ほかの候補（'+r.more.length+'件）'}),el('ul',{className:'rows'},r.more.map(item))]));
    if(r.later.length)h.append(el('h2',{text:'条件をそろえてから目指す資格'}),el('p',{className:'note',text:'分野は合っていますが、今の答えでは条件に届いていないか、当てはまるか分からないものです。'}),el('ul',{className:'rows'},r.later.map(item)));
    h.hidden=false;$('ai').hidden=!r.top.length;prompt();t.focus({preventScroll:true});t.scrollIntoView({block:'start'});
  }
  function prompt(){
    if(!last)return;
    var L=['日本の資格について相談です。次の情報をもとに、私に合う資格と取る順番を提案してください。','','## 相談したいこと',$('ask').value.trim()||'どの資格から取るとよいか、理由と一緒に教えてください。','','## 私について'];
    function add(k,v){if(v)L.push('- '+k+': '+v)}
    function lab(id){return $(id).value?$(id).selectedOptions[0].textContent:''}
    add('興味のある分野',A.topics.map(function(t){return TN[t]}).join('、'));
    add('持っている資格',A.own.map(function(k){return lic(I[k].n)}).join('、'));
    add('年齢',lab('age'));add('最後に卒業した学校',lab('edu'));add('学科',A.deps.map(function(d){return D.deps[d]}).join('、'));
    add('仕事の経験',A.exp.filter(function(e){return e[0]}).map(function(e){return D.exps[e[0]]+' '+YR[e[1]][1]}).join('、')||(A.nox?'関係する経験はない':''));
    add('進み方',lab('mode'));add('取り方',lab('kind'));add('いつまでに',lab('wk'));add('1週間の勉強時間',lab('hr'));
    function row(r){var t=eligText(r);L.push('- '+r.x.n+'（'+meta(r.x)+'）: '+(t[0]+t[1]))}
    L.push('','## 診断ページで出た候補（難しさと時間は目安）');last.top.forEach(row);last.more.slice(0,7).forEach(row);
    if(last.later.length){L.push('','## 条件をそろえてから目指す候補');last.later.forEach(row)}
    L.push('','## お願い','- 候補にない資格でも、合うものがあれば挙げてください。','- 受験資格と日程は変わるので、公式サイトの最新の情報で確かめて、確かめられなかったことはそう書いてください。','- 足りない情報があれば、先に質問してください。');
    $('txt').value=L.join('\n');
  }
  $('ask').oninput=prompt;
  $('copy').onclick=function(){
    prompt();var x=$('txt'),ok=function(){$('cp').textContent='コピーしました。AIの入力欄に貼ってください。'},ng=function(){x.closest('details').open=true;x.focus();x.select();$('cp').textContent='自動でコピーできませんでした。下の文を選んでコピーしてください。'};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(x.value).then(ok,ng);else ng();
  };
  $('fm').onsubmit=function(e){
    e.preventDefault();var n=!A.topics.length&&!A.own.length;$('err').hidden=!n;
    if(n){$('err').textContent='興味のある分野か、持っている資格を1つ以上選んでください。';return}
    $('cp').textContent='';show(diagnose());
  };
  $('clr').onclick=function(){A=blank();try{localStorage.removeItem(KEY)}catch(e){}last=null;$('ask').value='';$('txt').value='';$('cp').textContent='';$('res').hidden=$('ai').hidden=true;$('err').hidden=true;form();scrollTo(0,0)};
  form();
})();

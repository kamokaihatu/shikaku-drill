// 画面の確認。node tsushinseko1/src/test.mjs （画像は /tmp/tst に出る）
import {createRequire} from "module";import fs from "fs";const {chromium}=createRequire("/opt/node22/lib/node_modules/")("playwright");
const b=await chromium.launch();const x=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});const p=await x.newPage();
await p.route(/fonts\./,r=>r.abort());let bad=0;const err=(...a)=>{bad++;console.log("NG",...a)};p.on("pageerror",e=>err(e.message));
const U="file:///home/user/shikaku-drill/tsushinseko1/index.html",K="tsushinseko1-drill-v1";await p.goto(U);
const S=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),K);
const src=fs.readFileSync("/home/user/shikaku-drill/tsushinseko1/index.html","utf8");const D=new Function(src.match(/const Q=[\s\S]*?;\nconst KEY/)[0].replace("const KEY","")+"return {Q,CARD,ESS,FIG}")();
const wide=async t=>{if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))err("横にはみ出し",t)};
const T0=Date.now();
// 全問を解く
const first=D.Q.filter(q=>!q.t.startsWith("二次"));let seen=new Set();
for(let i=0;i<first.length;i++){await p.click('.opt[data-i="0"]');await p.click('[data-c="0"]');if(i%40===0)await wide(i)}
let s=await S();s.log.forEach(l=>seen.add(l.id));if(seen.size!==first.length||s.log.some(l=>!l.ok))err("first",seen.size,first.length);
await p.screenshot({path:"/tmp/tst/s1.png"});
await p.click('[data-kind=second]');for(const [m,n] of [["term",D.CARD.length],["essay",D.ESS.length]]){await p.click(`[data-mode=${m}]`);for(let i=0;i<n;i++){if(i===1){await p.fill("#memo","てすと")}await p.click("#show");if(i===1)await p.screenshot({path:"/tmp/tst/"+m+".png",fullPage:true});await p.click('[data-s="'+(i===2?2:0)+'"]')}await wide(m)}
for(const m of ["sym","calc2","law2"]){await p.click(`[data-mode=${m}]`);const n=D.Q.filter(q=>q.t.startsWith({sym:"二次：図記号",calc2:"二次：工程",law2:"二次：法規"}[m])).length;for(let i=0;i<n;i++){await p.click('.opt[data-i="0"]');await p.click('[data-c="0"]')}await wide(m)}
s=await S();const u=new Set(s.log.map(l=>l.id)).size;console.log("解いた種類",u,"/",D.Q.length+D.CARD.length+D.ESS.length);if(u<D.Q.length+D.CARD.length+D.ESS.length-2)err("coverage",u);
// 模試 本番
await p.click("[data-kind=mock]");await p.screenshot({path:"/tmp/tst/mock0.png",fullPage:true});await p.click("[data-new=full]");s=await S();
if(s.mock.ids.length!==90||new Set(s.mock.ids).size!==90)err("90",s.mock.ids.length);
let k=0;for(let i=0;i<90;i++){const need=await p.isHidden("#mw");if(need){await p.click(`.opt[data-i="${k%3?0:1}"]`);k++}else{await p.click('.opt[data-i="0"]');const z=await S();if(z.mock.ans[i]!==null)err("over",i)}if(i===10){await p.click('[data-list]');await p.screenshot({path:"/tmp/tst/mock1.png",fullPage:true})}if(i===30)await p.reload();if(i<89)await p.click('[data-mv="1"]')}
if(k!==60)err("60",k);s=await S();console.log("区分",JSON.stringify(s.mock.B));
await p.click("#mg");await p.click("#mg");console.log(await p.textContent(".score"));if((await p.textContent(".score"))!=="40 / 60問")err("score");await p.screenshot({path:"/tmp/tst/res.png"});await wide("res");await p.click("#mback");
// 答えの取り消し・時間切れ・ほか3種
for(const [m,n] of [["am",55],["pm",35],["mini",20]]){await p.click(`[data-new=${m}]`);s=await S();if(s.mock.ids.length!==n||new Set(s.mock.ids).size!==n)err(m);await p.click('.opt[data-i="0"]');await p.click('.opt[data-i="0"]');if((await S()).mock.ans[0]!==null)err("undo");
 await p.evaluate(k=>{const v=JSON.parse(localStorage.getItem(k));v.mock.end=Date.now()-1;localStorage.setItem(k,JSON.stringify(v))},K);await p.reload();if(!(await p.textContent("#card")).includes("時間切れ"))err("expiry");await p.click("#mback")}
// 誤答と道具
await p.click("[data-kind=first]");await p.selectOption("#range","通信・道路などの法規");await p.click('.opt[data-i="1"]');await p.click('[data-c="1"]');await p.click("#again");await p.screenshot({path:"/tmp/tst/wrong.png"});
await p.click("#btnSum");await p.click("#btnAi");await p.click("#btnWrong");await wide("list");await p.click("#btnBk");const bk=await p.inputValue("#bkText"),n0=(await S()).log.length;await p.click("#danger");await p.click("#danger");if((await S()).log.length)err("clear");
await p.click("#btnBk");await p.fill("#bkText",'{"items":{},"log":[{"id":"a1"}],"mocks":[]}');await p.click("#bkLoad");if((await S()).log.length)err("foreign");await p.fill("#bkText",bk);await p.click("#bkLoad");if((await S()).log.length!==n0)err("restore");
// 工程表の図 明・暗
// 入門用だったときの記録の引き継ぎ（開いたとき・バックアップから戻すとき）
const old={turn:5,rec:{q001:{box:2,due:9,n:2,ok:2},q030:{box:0,due:4,n:1,ok:0}},hist:[{d:"2026-12-27",id:"q001",ok:true,c:3},{d:"2026-12-27",id:"q030",ok:false,c:1}],range:"法規",mode:"choose"};
await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[K,old]);await p.reload();s=await S();
if(s.log.length!==2||s.log[0].c!==0||s.log[1].c!==2||s.items.q001.box!==2||s.items.q030.box!==0||s.turn!==5||s.mode!=="first"||await p.textContent("#sAll")!=="2")err("migrate",JSON.stringify(s));
await p.click("#danger");await p.click("#danger");await p.click("#btnBk");await p.fill("#bkText",JSON.stringify(old));await p.click("#bkLoad");if((await S()).log.length!==2)err("old backup");
for(const c of ["light","dark"]){await p.emulateMedia({colorScheme:c});await p.setViewportSize({width:1000,height:700});await p.evaluate(f=>{document.querySelector(".wrap").style.maxWidth="980px";document.querySelector(".wrap").innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+f.map(x=>'<div class="fig">'+x+'</div>').join("")+'</div>'},D.FIG);await p.screenshot({path:"/tmp/tst/net-"+c+".png",fullPage:true})}
await b.close();console.log(bad?"FAILED "+bad:"ALL OK",Date.now()-T0,"ms");

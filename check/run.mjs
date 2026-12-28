#!/usr/bin/env node
// 問題集のチェック。リポジトリの直下で
//   node check/run.mjs                 全部
//   node check/run.mjs takken boiler2  選んだものだけ
//   node check/run.mjs --src100        src100/data から作るものだけ（build.py が最後に実行する）
//   -v で見直し候補（warn）も1件ずつ出す。必ず直すもの（err）があると終了コード 1。
import fs from 'fs';import path from 'path';import vm from 'vm';import {execFileSync} from 'child_process';import './rules.js';
const K=globalThis.Kensa,R=path.dirname(path.dirname(new URL(import.meta.url).pathname)),rd=f=>fs.readFileSync(path.join(R,f),'utf8'),has=f=>fs.existsSync(path.join(R,f));
const arg=process.argv.slice(2),verb=arg.includes('-v'),s100=arg.includes('--src100'),pick=arg.filter(a=>a[0]!=='-');
const ok=K.parseOk(rd('check/ok.txt')),L=K.list(rd('src100/list.txt')),home=rd('index.html');
const git=f=>{for(const r of ['origin/main','HEAD'])try{return execFileSync('git',['-C',R,'show',r+':'+f],{encoding:'utf8',maxBuffer:1e9,stdio:['ignore','pipe','ignore']})}catch(e){}return null};
// 画面の部品のかわりをする空の箱。問題の配列を読むだけなので、画面は作らない
function page(html){
  const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?function*(){}:k==='length'?0:k==='then'?undefined:any(),apply:()=>any(),construct:()=>any(),set:()=>true});
  const st={getItem:()=>null,setItem(){},removeItem(){}},g={document:any(),localStorage:st,navigator:any(),addEventListener(){},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},clearInterval(){},requestAnimationFrame(){},matchMedia:()=>any(),scrollTo(){},location:{search:'',hash:'',href:''},console:{log(){},warn(){},error(){}},atob:()=>'',TextDecoder};
  g.window=g;g.self=g;vm.createContext(g);let er='';
  for(const m of K.inject(html).matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)){if(/json/.test(m[1]))continue;try{vm.runInContext(m[2],g,{timeout:20000})}catch(e){er=er||String(e)}}
  const D={};for(const n of K.NAMES)try{D[n]=vm.runInContext(`typeof ${n}==='undefined'?undefined:${n}`,g)}catch(e){}
  if(g.__ALL)D.ALL=g.__ALL;if(!D.ALL)throw new Error(er||'問題の配列が見つからない');return D}
const sets={},res={},cnt={};let ne=0,nw=0;
for(const {slug} of L){
  const f=`src100/data/${slug}.txt`,tx=has(f);if(s100&&!tx)continue;
  try{
    if(tx){const full=K.fromTxt(rd(f)),kf=`src100/keep/${slug}.txt`;sets[slug]=K.keep(full,has(kf)?rd(kf):null);res[slug]=K.check(sets[slug]);cnt[slug]=sets[slug].length;
      if(!pick.length||pick.includes(slug)){const o=git(f);if(o)res[slug].push(...K.compare(K.fromTxt(o),full))}
      const same=D=>{const m=new Map(D.ALL.map(q=>[q.id,q])),d=sets[slug].filter(x=>{const y=m.get(x.id);return !y||y.q!==x.q||y.o[0]!==x.a||y.e!==x.e||y.o.slice(1).join('|')!==x.o.join('|')});if(d.length||has(kf)&&D.ALL.length!==sets[slug].length)res[slug].push({r:'kazu',id:'全体',q:'',d:`直した${d.length}問（${d.slice(0,3).map(x=>x.id)}）が画面に入っていない。python3 src100/build.py で作り直す`})};
      if(!s100&&has(slug+'/img')){const D=page(rd(slug+'/index.html'));same(D);cnt[slug]=D.ALL.length;
        for(const q of D.ALL)for(const k of ['img','fig'])if(typeof q[k]==='string'&&/\.webp$/.test(q[k])&&!has(slug+'/'+q[k]))res[slug].push({r:'yomu',id:q.id,q:q.q,d:'画像がない '+q[k]})}
      else if(!s100)same(page(rd(slug+'/index.html')))
    }else{const D=page(rd(slug+'/index.html'));D.slug=slug;sets[slug]=K.fromPage(D);res[slug]=K.check(sets[slug]);cnt[slug]=D.ALL.length}
    const m=new RegExp(`<a href="${slug}/">.*?<em>([\\d,]+)問`).exec(home);
    if(!s100&&(!m||+m[1].replace(/,/g,'')!==cnt[slug]))res[slug].push({r:'kazu',id:'全体',q:'',d:`一覧は${m?m[1]:'なし'}、実際は${cnt[slug]}問`});
  }catch(e){res[slug]=[{r:'yomu',id:'全体',q:'',d:String(e.message||e).slice(0,200)}]}}
for(const x of K.cross(sets))res[x.s].push(x);
let total=0,done=0,all=0;
for(const {slug,name} of L){
  if(!res[slug]||(pick.length&&!pick.includes(slug)))continue;total++;
  const l=res[slug].filter(x=>!ok.has([slug,x.id,x.r].join('|')));
  const c=`src100/check/${slug}.tsv`;if(has(c)){const h=K.shogo(rd(c),sets[slug]);done+=h.ok;all+=h.n}
  for(const x of l){const e=K.RULES[x.r][0]==='err';e?ne++:nw++;if(e||verb)console.log(`${e?'要修正':'見直し'} ${slug} ${x.id} [${K.RULES[x.r][1]}|${x.r}] ${x.d}${x.q?' ／ '+String(x.q).replace(/\s+/g,' ').slice(0,80):''}`)}}
console.log(`チェック ${total}本 / 要修正 ${ne}件 / 見直し候補 ${nw}件${nw&&!verb?'（-v で一覧）':''}`);
process.exit(ne?1:0);

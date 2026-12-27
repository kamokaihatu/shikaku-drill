// 画面のテスト。リポジトリの直下で  NODE_PATH=$(npm root -g) node src100/test.cjs <フォルダ名>...
// 全問を正解で1回ずつ答え、累計と記録、再読み込み、模試の結果を確かめる
const {chromium}=require('playwright'),path=require('path');
(async()=>{
  const b=await chromium.launch();let ng=0;
  for(const s of process.argv.slice(2)){
    const c=await b.newContext({viewport:{width:360,height:740}}),p=await c.newPage(),er=[];
    p.on('pageerror',e=>er.push(e.message));
    await p.route('https://**',r=>r.abort());
    await p.goto('file://'+path.resolve(s,'index.html'));
    const r=await p.evaluate(()=>{
      const n=ALL.length,seen=new Set();
      const go=()=>{const i=cur.a;seen.add(cur.id);document.querySelector('.opt[data-i="'+i+'"]').click();document.querySelector('[data-c="3"]').click();return document.getElementById('fb').className.includes('ok');};
      let ok=0;for(let k=0;k<n;k++)ok+=go();
      const wide=document.documentElement.scrollWidth-innerWidth,rec=Object.keys(S.rec).length;
      document.querySelector('[data-m="test"]').click();const m=exam.ids.length;for(let k=0;k<m;k++)go();
      return {n,ok,seen:seen.size,rec,wide,exam:document.getElementById('card').textContent.slice(0,40),m,turn:S.turn,foot:document.querySelector('.foot').textContent.includes('{')};
    });
    await p.reload();const t=await p.evaluate(()=>S.turn);
    const good=r.ok===r.n&&r.seen===r.n&&r.rec===r.n&&r.wide<=0&&t===r.turn&&r.exam.includes('100%')&&!r.foot&&!er.length;
    console.log(good?'OK':'NG',s,JSON.stringify(r),er.join(' '));if(!good)ng++;await c.close();
  }
  await b.close();process.exit(ng?1:0);
})();

/* ===== 問題リストの組み立て ===== */
var ALL=QR.map(function(r){return {id:r[0],t:r[1],s:r[1].charAt(0),kind:r[5]?"write":"choose",q:r[2],o:r[3],e:r[4]};});
var UNITS=[];ALL.forEach(function(x){if(UNITS.indexOf(x.t)<0)UNITS.push(x.t);});UNITS.sort(function(a,b){return a.charAt(0)<b.charAt(0)?-1:a.charAt(0)>b.charAt(0)?1:0;});
var BYID={};ALL.forEach(function(x){BYID[x.id]=x;});
/* 本番の分野。[番号, 名前, 模試の問題数, うち記述] */
var SEC=[["1","全般",25,0],["2","運航・構造",20,5],["3","船内サービス",20,5],["4","旅行業法・約款",15,0],["5","船会社",20,0]];


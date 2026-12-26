/* ===== 操作 ===== */
$("modes").addEventListener("click",function(e){var m=e.target.getAttribute("data-m");if(!m)return;S.mode=m;renderSwitch();save();nextQ();});
$("range").addEventListener("change",function(e){S.range=e.target.value;save();if(S.mode!=="test")nextQ();});
var quitArm=false;
$("card").addEventListener("click",function(e){
  var t=e.target,c=t.getAttribute("data-c"),a=t.getAttribute("data-a"),i=t.getAttribute("data-i");
  if(a==="full"||a==="mini"){startExam(a==="full");return;}
  if(a==="again"){S.exam=null;save();nextQ();return;}
  if(a==="quit"){if(!quitArm){quitArm=true;t.textContent="もう一度押すとやめます";setTimeout(function(){quitArm=false;if(t.isConnected)t.textContent="模試をやめる";},4000);return;}quitArm=false;S.exam=null;save();nextQ();return;}
  if(!cur)return;
  if(a==="skip"){sel=null;typed="";grade(1);return;}
  if(c){if(c==="1"){sel=null;typed="";}grade(parseInt(c,10));return;}
  if(i!==null){sel=parseInt(i,10);renderCard();}
});
$("card").addEventListener("input",function(e){if(e.target.id!=="wr")return;typed=e.target.value;var ok=ready();[].forEach.call($("card").querySelectorAll('[data-c="2"],[data-c="3"]'),function(b){b.disabled=!ok;});});
$("card").addEventListener("keydown",function(e){if(e.target.id==="wr"&&e.key==="Enter"&&!e.isComposing&&cur&&ready()){e.preventDefault();grade(2);}});

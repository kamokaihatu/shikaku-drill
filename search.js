// 一覧ページと参考資料ページの検索。全角と半角、大文字と小文字、ひらがなとカタカナ、漢数字と算用数字の違いを無視する
var SEARCH_ALIAS={'宅地建物取引士':'宅建 たっけん','電気主任技術者':'電験 でんけん','電気工事士':'電工','乙種第4類':'乙四 乙4','マンション管理士':'マン管','管理業務主任者':'管業','簿記':'ぼき','社会保険労務士':'社労士','建築物環境衛生管理技術者':'ビル管','玉掛け':'たまかけ','実用英語技能検定':'英検','日本漢字能力検定':'漢検','介護支援専門員':'ケアマネ','賃貸不動産経営管理士':'賃管','施工管理':'セコカン','フォークリフト':'リフト','世界遺産検定':'世界遺産 せかけん'};
function searchText(s,withAlias){
  if(withAlias)for(var k in SEARCH_ALIAS)if(s.indexOf(k)>=0)s+=' '+SEARCH_ALIAS[k];
  return s.normalize('NFKC').toLowerCase()
    .replace(/[\u3041-\u3096]/g,function(c){return String.fromCharCode(c.charCodeAt(0)+96)})
    .replace(/(iii|ii|i)(?=種)/g,function(c){return c.length})
    .replace(/[一二三四五六七八九](?=[種級類等次陸])/g,function(c){return '一二三四五六七八九'.indexOf(c)+1})
    .replace(/第[一二三四五六七八九]/g,function(c){return '第'+('一二三四五六七八九'.indexOf(c[1])+1)});
}

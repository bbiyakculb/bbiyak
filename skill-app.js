'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=v=>v.toLowerCase().replace(/\s/g,'');
const roster=['전체',...Object.keys(SKILLS)];
let active='루시안';
const picture=f=>'<img alt="" loading="lazy" src="images/'+esc(f)+'">';
$('chars').innerHTML=roster.map((c,i)=>'<button data-index="'+i+'">'+(i?picture(c+'.png'):'<span style="font-size:22px;color:#d9b5ff">▦</span>')+c+'</button>').join('');
function table(t){
 if(!t.length)return '';
 const compact=t.length===2&&t[0].length>=4;
 return '<div class="scroll"><table class="'+(compact?'stats':'')+'"><tbody>'+t.map((r,j)=>'<tr>'+r.map((v,i)=>j?'<td data-label="'+esc(t[0][i])+'" class="'+(t[0][i].includes('계수')?'gold':'')+'">'+esc(v)+'</td>':'<th scope="col">'+esc(v)+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function card(e,c){
 const parts=e.b.map(v=>{
 if(Array.isArray(v))return table(v);
 if(v.startsWith('변경 내역')){const [title,...lines]=v.split('\n');return '<details '+($('changed').checked?'open':'')+'><summary>'+esc(title)+'</summary><div>'+esc(lines.join('\n').trim())+'</div></details>'}
 return '<p>'+esc(v)+'</p>';
 });
 return '<article><h3>'+picture(e.img)+esc(e.n)+(active==='전체'?'<span class="tag">'+c+'</span>':'')+(e.d?'<span class="tag change">변경</span>':'')+'</h3>'+parts.join('')+'</article>';
}
function render(){
 const q=norm($('query').value),power=$('power').checked,changed=$('changed').checked;
 const lists=[],masters=[];let total=0;
 for(const c of active==='전체'?roster.slice(1):[active]){
  const groups={};
  for(const e of SKILLS[c]){
   if(q&&!norm(c+e.n+e.b.flat(2).join(' ')).includes(q))continue;
   if(e.m){(groups[e.m]??=[]).push(card(e,c));total++;continue}
   if((power&&!e.p)||(changed&&!e.d))continue;
   lists.push(card(e,c));
  }
  for(const [n,rows] of Object.entries(groups))masters.push('<div class="group">'+c+' · '+esc(n)+'번</div><div class="trio">'+rows.join('')+'</div>');
 }
 $('count').innerHTML=active+' <strong>'+lists.length+'개</strong>';
 $('cards').innerHTML=lists.join('')||'<p class="hint">조건에 맞는 스킬이 없습니다. 검색어 또는 필터를 확인해 주세요.</p>';
 $('jump').hidden=!total;
 $('master').innerHTML=total?'<div class="bar"><h2>마스터리 <strong>'+total+'개</strong></h2><small>같은 번호에서 하나만 선택할 수 있습니다.</small></div>'+masters.join(''):'';
 for(const b of $('chars').children)b.setAttribute('aria-pressed',String(roster[b.dataset.index]===active));
}
$('chars').onclick=e=>{const b=e.target.closest('button');if(b){active=roster[b.dataset.index];render()}};
$('query').oninput=$('power').onchange=$('changed').onchange=render;
$('clear').onclick=()=>{$('query').value='';$('power').checked=true;$('changed').checked=false;render()};
$('top').onclick=()=>window.scrollTo(0,0);
window.addEventListener('scroll',()=>{$('top').hidden=window.scrollY<450},{passive:true});
render();

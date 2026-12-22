'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slotNames=['전체','공통','무기','갑옷','손목','투구','머리','몸','손','다리'];
const grades=['전체 등급','ⓝ노말','ⓥ밸류어블','ⓡ레어','ⓢ스페셜'];
const gradeClasses={'ⓝ노말':'g0','ⓥ밸류어블':'g1','ⓡ레어':'g2','ⓢ스페셜':'g3'};
let slot='전체',page=0,found=[];
const pageSize=30;
function slotTabs(){$('slots').innerHTML=slotNames.map(name=>'<button class="'+(slot===name?'active':'')+'" data-slot="'+esc(name)+'">'+esc(name)+' <small>'+BONUS_OPTIONS.filter(x=>name==='전체'||x.slot===name).length+'</small></button>').join('')}
function filters(){$('grade').innerHTML=grades.map(x=>'<option>'+esc(x)+'</option>').join('');$('grade').value='전체 등급';$('kind').innerHTML='<option>전체 구분</option><option>일반</option><option>스크롤</option>';$('kind').value='전체 구분'}
function search(){let query=$('search').value.trim().toLowerCase(),grade=$('grade').value,kind=$('kind').value;found=BONUS_OPTIONS.filter(x=>(slot==='전체'||x.slot===slot)&&(grade==='전체 등급'||x.grade===grade)&&(kind==='전체 구분'||x.kind===kind)&&(!query||[x.slot,x.grade,x.effect,x.level,x.category,x.kind,x.scrollName].join(' ').toLowerCase().includes(query)));page=0;draw()}
function scrollExtra(x){return x.scrollName?'<small class="scroll-name">'+esc(x.scrollName)+' <em class="tag">스크롤</em></small>':''}
function adminActions(x){return x.custom?'<span class="admin-actions"><button type="button" data-edit="'+x.id+'">수정</button><button type="button" data-delete="'+x.id+'">삭제</button></span>':''}
function desktop(items){return '<div class="scroll desktop-table"><table><thead><tr><th>부위</th><th>등급</th><th>옵션</th><th>장비 레벨</th><th>카테고리</th></tr></thead><tbody>'+items.map(x=>'<tr><td class="slot '+(x.slot==='공통'?'common':'')+'">'+esc(x.slot)+'</td><td class="grade '+gradeClasses[x.grade]+'">'+esc(x.grade)+'</td><td class="effect">'+esc(x.effect)+scrollExtra(x)+adminActions(x)+'</td><td class="level">'+esc(x.level)+'</td><td class="category">'+esc(x.category)+'</td></tr>').join('')+'</tbody></table></div>'}
function mobile(items){return '<div class="mobile-list">'+items.map(x=>'<article class="mobile-card"><div class="mobile-top"><strong class="'+(x.slot==='공통'?'common':'')+'">'+esc(x.slot)+'</strong><span class="mobile-grade grade '+gradeClasses[x.grade]+'">'+esc(x.grade)+'</span></div><div class="mobile-effect">'+esc(x.effect)+'</div>'+(x.scrollName?'<small class="mobile-scroll">'+esc(x.scrollName)+'</small>':'')+'<div class="mobile-meta"><span class="mobile-chip">장비 레벨 '+esc(x.level)+'</span><span class="mobile-chip">카테고리 '+esc(x.category)+'</span><span class="mobile-chip">'+esc(x.kind)+'</span></div>'+adminActions(x)+'</article>').join('')+'</div>'}
function draw(){let pages=Math.max(1,Math.ceil(found.length/pageSize));page=Math.min(page,pages-1);let items=found.slice(page*pageSize,page*pageSize+pageSize);$('count').textContent=found.length+'개 / 전체 '+BONUS_OPTIONS.length+'개';$('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page>=pages-1;$('results').innerHTML=items.length?desktop(items)+mobile(items):'<p class="empty">검색 결과 없음</p>'}
$('slots').onclick=e=>{let button=e.target.closest('[data-slot]');if(!button)return;slot=button.dataset.slot;slotTabs();search()};
for(const id of ['grade','kind','search'])$(id).oninput=search;
$('prev').onclick=()=>{page--;draw();scrollTo({top:0,behavior:'smooth'})};
$('next').onclick=()=>{page++;draw();scrollTo({top:0,behavior:'smooth'})};
slotTabs();filters();search();

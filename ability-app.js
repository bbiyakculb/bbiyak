'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories=['전체','고대 정령','심연','상실','야성','최상급 룬석','불사','안식'];
let category='전체',page=0,found=[];
const pageSize=20;
function chips(values){return '<span class="chips">'+values.map(value=>'<b class="chip">'+esc(value)+'</b>').join('')+'</span>'}
function adminActions(x){return x.custom?'<span class="admin-actions"><button type="button" data-edit="'+x.id+'">수정</button><button type="button" data-delete="'+x.id+'">삭제</button></span>':''}
function tabs(){$('categories').innerHTML=categories.map(name=>'<button class="'+(name===category?'active':'')+'" data-category="'+esc(name)+'">'+esc(name)+' <small>'+ABILITIES.filter(x=>name==='전체'||x.category===name).length+'</small></button>').join('')}
function types(){$('types').innerHTML=categories.map(name=>'<option value="'+esc(name)+'">'+esc(name==='전체'?'전체 종류':name)+'</option>').join('');$('types').value=category}
function search(){let q=$('search').value.trim().toLowerCase();found=ABILITIES.filter(x=>(category==='전체'||x.category===category)&&(!q||[x.name,x.category,x.baseProbability,x.additionalProbability,...x.baseEffects,...x.additionalEffects].join(' ').toLowerCase().includes(q)));page=0;draw()}
function desktop(items){return '<div class="scroll desktop-table"><table><thead><tr><th>어빌리티</th><th>확률</th><th>효과</th></tr></thead><tbody>'+items.map(x=>'<tr class="ability-head"><td rowspan="2"><span class="ability-info"><img src="'+esc(x.image)+'" alt=""><span><strong>'+esc(x.name)+'</strong><small>'+esc(x.category)+'</small>'+adminActions(x)+'</span></span></td><td class="probability"><em class="kind">기본</em>'+esc(x.baseProbability)+'</td><td>'+chips(x.baseEffects)+'</td></tr><tr class="ability-sub"><td class="probability"><em class="kind">추가</em>'+esc(x.additionalProbability)+'</td><td>'+chips(x.additionalEffects)+'</td></tr>').join('')+'</tbody></table></div>'}
function mobile(items){return '<div class="mobile-list">'+items.map(x=>'<article class="mobile-card"><div class="mobile-head"><img src="'+esc(x.image)+'" alt=""><span><strong>'+esc(x.name)+'</strong><small>'+esc(x.category)+'</small>'+adminActions(x)+'</span></div><div class="mobile-section"><span class="mobile-label">기본<span>'+esc(x.baseProbability)+'</span></span>'+chips(x.baseEffects)+'</div><div class="mobile-section"><span class="mobile-label">추가<span>'+esc(x.additionalProbability)+'</span></span>'+chips(x.additionalEffects)+'</div></article>').join('')+'</div>'}
function draw(){let pages=Math.max(1,Math.ceil(found.length/pageSize));page=Math.min(page,pages-1);let items=found.slice(page*pageSize,page*pageSize+pageSize);$('count').textContent=found.length+'개 / 전체 '+ABILITIES.length+'개';$('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page>=pages-1;$('results').innerHTML=items.length?desktop(items)+mobile(items):'<p class="empty">검색 결과 없음</p>'}
$('categories').onclick=e=>{let button=e.target.closest('[data-category]');if(!button)return;category=button.dataset.category;tabs();types();search()};
$('types').onchange=()=>{category=$('types').value;tabs();search()};
$('search').oninput=search;
$('prev').onclick=()=>{page--;draw();scrollTo({top:0,behavior:'smooth'})};
$('next').onclick=()=>{page++;draw();scrollTo({top:0,behavior:'smooth'})};
tabs();types();search();

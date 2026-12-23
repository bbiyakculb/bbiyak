'use strict';
const $=id=>document.getElementById(id);
const groups=COMBAT.flat(),title=['공격 피해량 그룹','피격 피해량 그룹'];
const norm=s=>s.toLowerCase().replace(/\s/g,'');
const pct=n=>Number(n.toFixed(2))+'%';
function total(sum,cap){
 const delta=Math.round((cap-sum)*100)/100;
 return {used:Math.min(cap,sum),text:delta>0?'남은 한도 '+pct(delta):delta<0?'초과 '+pct(-delta):'한도 도달',over:delta<0};
}
function item({n,v,img,mark}){
 return img?'<button class="item" aria-pressed="false" data-value="'+v+'"><img alt="" src="images/'+img+'"><span>'+n+'</span><b>'+v+'%</b></button>':
 '<label class="item"><span class="mark">'+mark+'</span><span>'+n+'</span><input type="number" inputmode="decimal" min="0" max="999" step="0.01" placeholder="0" aria-label="'+n+' 퍼센트">%</label>';
}
function category(r){
 return '<article><div class="meta"><h4>'+r.name+'</h4><span>한도 <strong>'+r.cap+'%</strong></span></div><div class="items">'+r.items.map(item).join('')+'</div><div class="meter" hidden><div class="line" aria-live="polite"><span></span><b></b></div><progress aria-label="'+r.name+' 적용량" max="'+r.cap+'" value="0"></progress></div></article>';
}
function group(g){
 return '<section><div class="head"><h3>'+g.name+'</h3><span>그룹 한도 <strong>'+g.cap+'%</strong></span></div><div class="grid">'+g.rows.map(category).join('')+'</div></section>';
}
$('filters').innerHTML='<button aria-pressed="true">전체</button>'+groups.map(g=>'<button aria-pressed="false">'+g.name+'<strong>'+g.cap+'%</strong></button>').join('');
$('groups').innerHTML=COMBAT.map((list,i)=>'<div class="side"><h2>'+title[i]+'</h2>'+list.map(group).join('')+'</div>').join('');
let current=0;
function filter(){
 const q=norm($('q').value);
 [...$('filters').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===current));
 document.querySelectorAll('section').forEach((section,i)=>{
  const g=groups[i];let count=0;
  section.querySelectorAll('article').forEach((el,j)=>{
   const r=g.rows[j];
   el.hidden=!norm([g.name,r.name,...r.items.map(t=>t.n)].join(' ')).includes(q);
   if(!el.hidden)count++;
  });
  section.hidden=(current!==0&&current!==i+1)||!count;
 });
 document.querySelectorAll('.side').forEach(el=>el.hidden=!el.querySelector('section:not([hidden])'));
 $('empty').hidden=!!document.querySelector('section:not([hidden])');
}
function update(row){
 const box=row.querySelector('.meter'),bar=box.querySelector('progress');
 let sum=0;
 row.querySelectorAll('[aria-pressed=true]').forEach(b=>sum+=Number(b.dataset.value));
 row.querySelectorAll('input').forEach(i=>sum+=Math.min(999,Math.max(0,Number(i.value)||0)));
 const result=total(sum,bar.max);
 box.hidden=!sum;bar.value=result.used;
 box.querySelector('span').textContent='합계 '+pct(sum)+' · 적용 '+pct(result.used);
 const b=box.querySelector('b');b.textContent=result.text;b.className=result.over?'over':'';
}
$('groups').onclick=e=>{const b=e.target.closest('button');if(b){b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');update(b.closest('article'))}};
$('groups').oninput=e=>update(e.target.closest('article'));
$('groups').onchange=e=>{const i=e.target;if(i.value)i.value=Math.min(999,Math.max(0,Number(i.value))).toFixed(2)*1;update(i.closest('article'))};
$('filters').onclick=e=>{const b=e.target.closest('button');if(b){current=[...$('filters').children].indexOf(b);filter()}};
$('q').oninput=filter;
$('reset').onclick=()=>{current=0;$('q').value='';$('groups').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));$('groups').querySelectorAll('input').forEach(i=>i.value='');document.querySelectorAll('article').forEach(update);filter()};
$('top').onclick=()=>window.scrollTo(0,0);
window.addEventListener('scroll',()=>$('top').hidden=window.scrollY<500);

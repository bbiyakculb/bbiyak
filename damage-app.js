'use strict';
const $=id=>document.getElementById(id),fmt=x=>x.toLocaleString('ko-KR'),num=x=>Math.max(0,Number(x)||0);
const val=id=>Math.min(num($(id)?.value),Number($(id)?.max||99999));
const opt=(text,v)=>new Option(text,String(v));
const slots=['무기','갑옷','손목','투구','머리','몸','손','다리','효과','아티팩트','렐릭','칭호','아바타','코어','소울링크'];
const base=typeof EQUIPMENT==='undefined'?[]:EQUIPMENT;
const manifest=typeof IMAGE_MANIFEST==='undefined'?[]:IMAGE_MANIFEST;
const config={11:[34,34],16:[0,300],17:[0,400],18:[0,70],19:[0,70],20:[10,10],21:[7,7],23:[20,20],24:[20,20],25:[0,999],26:[0,999]};
const labels=['30%','30%','10%','+20','+20','10%','10%','+100','50%','명중 +10','명중 +20','','+30','+100','+200','+30','','','','','','','+20','','','','','10%'];
const excludes=[[0,1],[3,4],[5,6],[13,14,15]];
function calc(d,b){
 const fixed=(b[3]+b[4]+b[22])*20+(b[7]+b[13])*100+(b[12]+b[15])*30+b[14]*200+b[11]+b[18]+b[19]+b[21]+b[23];
 const raw=fixed+Math.floor(d*30/100)*(b[0]+b[1])+Math.floor(d/2)*b[8];
 const before=d+Math.floor(d/10)*b[2]+Math.round(raw*11/10);
 const start=before+Math.floor(before/10)*(b[5]+b[6]);
 const pct=[0,1,2,3,4,5,8,11,14,17,20][Math.floor(b[20])]||0;
 const dex=start+Math.floor(start*pct/100)+Math.floor(start/10)*b[27]+b[16]+b[17]+b[25]+b[26];
 return {start,dex,hit:10*b[9]+20*b[10]+b[24]};
}
const norm=s=>String(s).toLowerCase().replace(/\s/g,'');
function equipmentRow(e){
 if(!e||!Number.isSafeInteger(e.id)||typeof e.name!=='string'||typeof e.type!=='string'||!Array.isArray(e.stats))throw Error('장비 형식을 확인해 주세요.');
 const s=e.stats.find(a=>a?.[0]==='명중')||[];
 const slot=e.category==='장비 세트'?slots.indexOf(e.type==='발'?'다리':e.type):slots.indexOf(e.category);
 return {...e,slot,min:num(s[1]),max:num(s[2]),limit:num(s[3])};
}
let db=new Map();
function sync(extra=[]){
 const next=new Map();
 for(const e of [...base,...extra]){
  const row=equipmentRow(e);
  if(row.slot>=0&&row.slot<10)next.set(row.id,row);
 }
 db=next;$('db').textContent='장비 DB '+db.size+'개 연결';
}
function fits(e,c,t){
 if(e.slot===0){
 const names=HIT.weapons[c][HIT.chars[c].indexOf(t)]||[];
 return names.includes(e.name)||names.some(n=>e.name.endsWith(' '+n.split(' ').slice(1).join(' ')))||!!(e.custom&&(!e.characters||e.characters.includes(c)));
 }
 if(e.slot===1||e.slot===2)return !e.characters||e.characters.includes(c)||e.characters.includes('조건 없음');
 if(e.slot===8||e.slot===9)return [norm(t),t==='마법방어'?'마법방어(신성)':norm(t),'힘','능력'].includes(norm(e.type));
 return true;
}
function photo(i,path){
 const img=$('pic'+i);img.hidden=true;img.onerror=null;img.onload=null;img.removeAttribute('src');
 if(!path)return;
 const f=String(path).split('/').pop(),entry=manifest.find(m=>m.file===f||m.name===f);
 const pics=/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(path)?[path]:[...new Set([f,entry?.name,entry?.file,...(entry?.names||[])].filter(Boolean))].map(v=>'images/'+encodeURIComponent(v));
 img.onload=()=>img.hidden=false;img.onerror=()=>{if(pics.length)img.src=pics.shift();else img.hidden=true};img.src=pics.shift();
}
const weights={
'찌르기':[23.75,32.5,3.75,18.75,2.1,1.08,'찌르기','베기','STAB','HACK'],
'베기':[23.75,32.5,3.75,18.75,2.1,1.08,'베기','찌르기','HACK','STAB'],
'물리 복합':[14.5,28.75,14.5,28.75,1.8,1.8,'찌르기','베기','STAB','HACK'],
'마법베기':[14.5,28.75,14.5,28.75,1.8,1.8,'베기','마법공격','HACK','INT'],
'마법공격':[23.75,32.5,2.5,18.25,2.4,.6,'마법공격','마법방어','INT','MR'],
'마법방어':[20.5,32.5,2.5,16.75,2.55,.45,'마법방어','마법공격','MR','INT']};
const names8=['공격 피해량','계열 공격력','추가 피해량','시에나 공격력','치명타 배율','최종 대미지','적이 받는 피해 증가','적 능력치 감소'];
const drugs=['눈사람 특제 포션','일루미네이션 축제 음료','이자벨 대미지','특선 대미지','전투의 묘약','改-각성','클럽 Type-P','탐험 공격력','테일즈위버의 기운','괴력의 햄','이벤트'];
const levels=[0,5,10,15,20,25,28,31,34,37,40],range=n=>Array.from({length:n},(_,i)=>i);
const rows=range(15),cols=range(4),key=(i,j)=>'v'+i+'_'+j,sk=s=>D.skills[s.char][s.type];
const locked=new Set(['v10_1','v10_3','v11_1','v11_3','v13_0','v13_2','v14_1','v14_3']);
const skillKeys=['rate','crit','hits'];
// Keep the original preset order for v1 save files. Skip descriptions and patch history.
function lookupSkill(char,type,name){
 const dbSkills=typeof SKILLS==='undefined'?[]:SKILLS[char]||[];
 for(const entry of dbSkills){
  if(norm(entry.n)!==norm(name))continue;
  for(const table of entry.b){
   if(!Array.isArray(table)||table.length<2)continue;
   const headers=table[0].map(norm);
   const power=headers.findIndex(h=>h===norm(weights[type][8])+'위력(%)');
   const indexes=[power<0?headers.indexOf('위력(%)'):power,headers.indexOf('크리티컬배율(%)'),headers.indexOf('타격횟수')];
   if(indexes.includes(-1))continue;
   const values=indexes.map(i=>Number(String(table.at(-1)[i]).replace(/[,％%\s]/g,'')));
   if(values.every(v=>Number.isFinite(v)&&v>0))return values;
  }
 }
 return null;
}
for(const [c,types] of Object.entries(D.skills)){
 for(const [type,group] of Object.entries(types)){
  group.live=group.skills.map(([name])=>lookupSkill(c,type,name));
 }
}
function skillValues(p){return sk(p).live[p.skill]||sk(p).skills[p.skill].slice(1)}
function applySkill(p){skillKeys.forEach((k,i)=>{p[k]=skillValues(p)[i];p['manual'+i]=0})}
function refreshLoaded(p,old){
 const original=sk(p).skills[p.skill].slice(1),current=skillValues(p);
 skillKeys.forEach((k,i)=>{
  const manual=old['manual'+i]??(old[k]!=null&&old[k]!==original[i]);
  p['manual'+i]=+!!manual;
  p[k]=manual&&old[k]!=null?old[k]:current[i];
 });
 for(const k of locked)p[k]=0;
}

function fresh(char='나야트레이',type=Object.keys(D.skills[char])[0]){
 const s={char,type,skill:0,eta:1,attr:210,field:0,enemy:120,common:50,series:25};
 rows.forEach(i=>{s['use'+i]=1;cols.forEach(j=>s[key(i,j)]=0)});
 s.v10_0=s.v10_2=17;s.v12_0=s.v12_2=15;applySkill(s);return s
}
function example(){
 let s=fresh();Object.assign(s,{field:17,offset:-12,enemy:125,common:140,ability0:31,ability6:10,v10_0:100,v10_2:100,v11_0:80,v12_1:50,v13_1:120,v14_0:20});
 D.demo.forEach(([name,...a],i)=>{s['g'+i]=[...db.values()].find(e=>e.slot===i&&e.name===name&&fits(e,s.char,s.type))?.id||0;cols.forEach(j=>s[key(i,j)]=a[j])});
 if(!s.g9)s.m1=20;
 return s
}
function compute(s,field=s.field,ignore=0){
 const w=weights[s.type],f=D.fields[field],n=k=>+s[k]||0,fl=x=>Math.floor(x+1e-7),pct=(x,p)=>fl(x*(100+p)/100),reduce=(x,p)=>x-fl(x*Math.min(100,p)/100);
 const stats=['main','sub','dex'].map((k,j)=>{let b=HIT.buffs.map((_,i)=>i===12?n('fever'):n('b'+i)*(config[i]?n('bv'+i):1));return calc(n(k),b).dex+n('plus'+j)});
 let a=[n('common'),0,n('common'),0],m=names8.map((_,i)=>n('m'+i));
 const dose=drugs.map((_,i)=>n('drug'+i)*(i===0?20:i>=5&&i<=8?5:10)),sum=l=>l.reduce((a,b)=>a+b,0);
 const doping=Math.min(50,sum(dose.slice(0,5)))+Math.min(30,sum(dose.slice(5)));
 m[0]+=doping+10*n('fever')+3*n('rune');m[1]+=n('series');m[2]+=levels[n('sniper')];m[4]+=40*n('weak')+.75*n('justice')+1.5*n('linkCrit');m[5]+=5*n('club')+n('corridor')+4*n('linkEnd');
 sk(s).ch.forEach((name,i)=>{if(n('ch'+i))D.effects[name]?.forEach((v,j)=>m[j]+=v)});
 const parts=rows.map(i=>{
 if(!n('use'+i)||i===13&&f[2].includes('코어 제외'))return 0;
 let e=db.get(n('g'+i)),v=cols.map(j=>locked.has(key(i,j))?0:n(key(i,j)));if([0,6,10].includes(i))v[0]+=n('ability'+i);
 for(let j=0;j<2;j++)m[j]+=parseFloat(e?.extraStats?.[names8[j]])||0;
 m[3]+=n('si'+i);if(i===13)m[5]+=n('coreEnd');
 return sum(v.map((x,j)=>{a[j]+=x;return x*w[j]}))
 });
 const coef=sum(a.map((x,j)=>x*w[j]))+stats[0]*w[4]+stats[1]*w[5];
 const final=Math.max(0,fl(coef*1.2)+n('offset')),def=fl((reduce(f[3],m[7])+f[4])*(100-ignore)/100),pierce=final-def+1;
 const attr=n('attrManual')||Math.min(1.5,1+fl(Math.max(0,n('attr')-n('enemy'))*.625)/100);
 const critical=s.noCrit?100:pct(n('crit'),m[4]),[cap,boost]=D.eta[s.eta-1];
 let x=Math.max(0,pierce),steps=[['몬스터 방어',def],['관통 대미지',pierce],['치명타 배율',critical+'%']];
 function step(k,y){x=Math.max(0,y);steps.push([k,x])}
 step('스킬 · 치명타 · 콤보',fl(x*(n('rate')+n('helm'))*critical*(s.combo?115:100)/1e6));
 step('속성 × '+attr,fl(x*attr));step('시에나',pct(x,m[3]));step('최종 대미지',pct(x,m[5]));
 step('피감 2단계',reduce(x,f[6]));step('고정 피감',x-f[7]);step('계열 공격력',pct(x,m[1]));step('피감 1단계',reduce(x,f[5]));
 step('각성 · 에타',pct(x,boost));step('공격 피해량',pct(x,m[0]));step('추가 피감',reduce(x,f[8]));step('받는 피해 증가',pct(x,m[6]));
 const hit=Math.min(cap,x),total=pct(hit*n('hits')+n('extra'),m[2]),hp=parseFloat(f[2].split('HP ')[1].replaceAll(',',''))*(f[2].endsWith('억')?1e8:1);
 return {stats,a,m,parts,coef,final,def,pierce,steps,cap,hit,total,hp,doping}
}
let presets=[fresh(),fresh(),fresh()],index=0,s=presets[0];
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const fieldName=f=>[f[0],f[1]].filter(Boolean).join(' · ');
function inp(k,label,max=9999,min=0,step=1){
 if(locked.has(k))return '<label>'+label+'<input type="number" disabled data-k="'+k+'" value="0" title="적용되지 않는 항목"></label>';
 return '<label>'+label+'<input type="number" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(Number(s[k])||0)+'"></label>'
}
const check=(k,l)=>'<label><input type="checkbox" data-k="'+k+'" '+(s[k]?'checked':'')+'>'+l+'</label>';
function select(k,l,list){
 return '<label>'+l+'<select data-k="'+k+'">'+list.map((v,i)=>{let [a,b]=Array.isArray(v)?v:[i,v];return '<option value="'+esc(a)+'" '+(String(s[k]??0)===String(a)?'selected':'')+'>'+esc(b)+'</option>'}).join('')+'</select></label>'
}
const grid=(...l)=>'<div class="grid">'+l.join('')+'</div>',cards=l=>'<div class="cards">'+l.join('')+'</div>',fold=(title,body)=>{const hint=['능력치 버프','패시브 · 캐릭터 버프','도핑 및 시너지'].includes(title);return '<details data-fold="'+title+'"'+(title==='어빌리티 · 연마제 · 시에나'?' open':'')+'><summary>'+title+(hint?'<span class="fold-hint">선택하여 입력</span>':'')+'</summary>'+body+'</details>'},line=(k,v)=>'<div class="line"><span>'+k+'</span><strong>'+v+'</strong></div>';
function gear(i){
 const w=weights[s.type],items=[...db.values()].filter(e=>e.slot===i);
 const list=items.filter(e=>s.all||fits(e,s.char,s.type)||e.id===s['g'+i]);
 return '<div class="row"><div>'+check('use'+i,slots[i])+' <img hidden id="pic'+i+'" alt=""> <small id="part'+i+'"></small>'+(i<10?select('g'+i,'',[[0,'직접 입력'],...list.map(e=>[e.id,e.name+' · '+e.type])]):'')+'</div>'+cols.map(j=>inp(key(i,j),j%2?'인챈트':w[6+j/2])).join('')+'</div>'
}
function render(){
 const expanded=new Map(Array.from($('panel').querySelectorAll('details'),d=>[d.dataset.fold,d.open]));
 const w=weights[s.type],pairs=o=>Object.keys(o).map(k=>[k,k]),lv=(k,l,n)=>select(k,l,range(n+1).map(i=>'LV '+i));
 $('tabs').innerHTML=presets.map((_,i)=>'<button class="'+(i===index?'active':'')+'" data-tab="'+i+'">세팅 '+(i+1)+'</button>').join('')+'<button id="copy">다음 칸에 복사</button><button id="demo">아페 어려움 예시</button><button id="reset">초기화</button>';
 $('panel').innerHTML='<section class="target-panel"><h2>대상 선택</h2>'+select('field','',D.fields.map(fieldName))+'<p class="muted">'+D.fields[s.field][2]+'</p>'+
 fold('속성 및 최종 계수 보정',grid(inp('enemy','적 속성 추정값'),inp('attrManual','속성 배율 (0 자동)',10,0,.01),inp('offset','최종 계수 가감',1e6,-1e6))+'<small>최종 계수는 기본 계수의 약 1.2배로 계산합니다. 원본과 차이가 있으면 가감값으로 조정하세요.</small>')+'</section>'+
 '<section class="character-panel"><div class="line"><h2>캐릭터와 스킬</h2><img id="face" src="images/'+s.char+'.png" alt=""></div>'+
 grid(select('char','캐릭터',pairs(D.skills)),select('type','공격 타입',pairs(D.skills[s.char])),select('skill','스킬 프리셋',sk(s).skills.map(a=>a[0])),inp('rate','스킬 배율 (%)',100000,0,.01),inp('crit','크리 배율 (%)',9999,0,.01),inp('hits','타수',1000,1),inp('extra','무기 추가 대미지',1e10),inp('eta','에타 레벨',100,1),inp('attr','속성 값'))+
 '<div class="line"><span id="skillSource"></span><button type="button" id="skillReset">스킬 기본값 적용</button></div><div class="extras">'+check('combo','콤보')+check('noCrit','비치명타')+'</div></section>'+
 '<section class="stats-panel"><h2>능력치</h2>'+grid(inp('main',w[8]),inp('sub',w[9]),inp('dex','DEX'))+'<p id="stats"></p>'+
 fold('능력치 버프','<small>주·보조 스탯과 DEX에 공통 적용</small>'+cards(HIT.buffs.map(([l,p],i)=>[9,10,12,24,25,27].includes(i)?'':check('b'+i,'<img alt="" src="images/'+p+'">'+l.replace('DEX','스탯')+(config[i]?'':' '+labels[i])).replace('</label>',(config[i]?'<input type="number" data-k="bv'+i+'" min="0" max="'+config[i][1]+'" value="'+(s['bv'+i]??config[i][0])+'">':'')+'</label>')))+grid(...[w[8],w[9],'DEX'].map((l,i)=>inp('plus'+i,l+' 추가'))))+'</section>'+
 fold('패시브 · 캐릭터 버프',cards([check('weak','약점 간파'),check('fever','피버'),check('club','클럽 공격력 증가'),...sk(s).ch.map((v,i)=>check('ch'+i,v+(!D.effects[v]?.some(Boolean)?' · 수동 보정':'')))])+grid(lv('sniper','저격 연마',10),lv('rune','심화 룬',3),lv('justice','정의의 심판',40),lv('corridor','회랑 최종 대미지',5),lv('linkCrit','소울링크 치명타',20),lv('linkEnd','소울링크 최종',5)))+
 fold('도핑 및 시너지','<h3>이자벨 계열 · 최대 50%</h3>'+cards(drugs.slice(0,5).map((l,i)=>check('drug'+i,l+(i?' +10%':' +20%'))))+'<h3>일반 · 최대 30%</h3>'+cards(drugs.slice(5).map((l,i)=>check('drug'+(i+5),l+(i<4?' +5%':' +10%'))))+'<small>시너지 효과는 아래 배율 보정에 더하세요. 능력치 효과는 능력치 버프에서 선택합니다.</small>')+
 '<section><div class="line"><h2>장비</h2><small id="db">장비 DB '+db.size+'개 연결</small></div><div class="line">'+check('all','모든 장비 표시')+select('mode','',['기본 최대값','기본 최소값','한계치까지 인챈트'])+'</div><p class="muted">장비를 선택할 때 위 기준을 적용합니다. 체크를 해제하면 해당 부위를 제외합니다.</p>'+rows.map(gear).join('')+
 grid(inp('common','공통 장비 보정 (양쪽)'),inp('series','기본 계열 공격력 (%)'),inp('coreEnd','코어 최종 대미지 (%)',100,0,.1))+
 fold('어빌리티 · 연마제 · 시에나',grid(...[0,6,10].map(i=>inp('ability'+i,slots[i]+' 주 공격력 추가')),inp('helm','투구 스킬 배율 가산 (%)'),...[0,1,2,3,4,5,6,7].map(i=>inp('si'+i,slots[i]+' 시에나 (%)',100,0,.5))))+'</section>'+
 '<section><h2>배율 합계</h2><div id="muls"></div>'+fold('배율 보정 · 직접 입력 (%)',grid(...names8.map((l,i)=>inp('m'+i,l,9999,-100,.01))))+'</section>';
 $('panel').querySelectorAll('details').forEach(d=>{if(expanded.has(d.dataset.fold))d.open=expanded.get(d.dataset.fold)});
 for(let i=0;i<10;i++)photo(i,db.get(s['g'+i])?.image);
 update()
}
function update(){
 $('skillSource').textContent=(sk(s).live[s.skill]?'스킬 DB 연동':'스킬 DB 미연결 · 기존 프리셋 적용')+(skillKeys.some((k,i)=>s['manual'+i])?' · 직접 수정됨':'');
 let r=compute(s),w=weights[s.type],f=D.fields[s.field];
 $('stats').textContent=w[8]+' '+fmt(r.stats[0])+' / '+w[9]+' '+fmt(r.stats[1])+' / DEX '+fmt(r.stats[2]);
 rows.forEach(i=>$('part'+i).textContent=fmt(r.parts[i]));
 $('muls').innerHTML=names8.map((l,i)=>line(l,fmt(r.m[i])+'%')).join('');
 $('out').innerHTML='<small>'+s.char+' · '+s.type+' · '+sk(s).skills[s.skill][0]+'</small><div class="big">'+fmt(r.coef)+'</div>'+[0,2].map(j=>line(w[6+j/2]+' (인챈트)',fmt(r.a[j])+' (+'+fmt(r.a[j+1])+')')).join('')+line('예상 최종 계수',fmt(r.final))+(s.offset?'<small>계수 보정 '+fmt(s.offset)+' 적용 중 · 대상 선택에서 변경</small>':'')+'<hr><b>'+fieldName(f)+'</b>'+line('1타 상한',fmt(r.cap))+line('예상 1타',fmt(r.hit))+'<small>예상 총 대미지 · '+s.hits+'타</small><div class="big">'+fmt(r.total)+'</div>'+(r.pierce<=0?'<p>몬스터 방어를 관통하지 못합니다.</p>':r.total?line('처치 예상',fmt(Math.ceil(r.hp/r.total))+'회'):'')+
 line('방어 15% 무시 · 1타',fmt(compute(s,s.field,15).hit))+line('방어 50% 무시 · 1타',fmt(compute(s,s.field,50).hit))+'<hr><b>같은 대상 비교 · 총 대미지</b>'+presets.map((p,i)=>line('세팅 '+(i+1)+' · '+p.char,fmt(compute({...p,enemy:s.enemy},s.field).total))).join('');
 $('process').innerHTML=r.steps.map(([k,v])=>line(k,fmt(v))).join('')+line('무기 추가',fmt(s.extra||0))+line('추가 피해량',fmt(r.m[2])+'%')+'<small>장비 기본 / 인챈트 가중치<br>'+w[6]+' × '+w[0]+' / '+w[1]+'<br>'+w[7]+' × '+w[2]+' / '+w[3]+'<br>'+w[8]+' × '+w[4]+' + '+w[9]+' × '+w[5]+'</small>';
 $('bar').innerHTML='<span>계수 <strong>'+fmt(r.coef)+'</strong></span>'
}
function equip(p,i){
 const e=db.get(p['g'+i]),w=weights[p.type];
 for(let j of [0,2]){
 let t=e?.stats.find(a=>a[0]===w[6+j/2])||[];
 p[key(i,j)]=num(t[p.mode===1?1:2]);p[key(i,j+1)]=p.mode===2?Math.max(0,num(t[3])-num(t[2])):0
 }
}
function switchTo(i,p){if(p)presets[i]=p;s=presets[i];index=i;render()}
$('tabs').onclick=e=>{
 let t=e.target;
 if(t.dataset.tab!=null)switchTo(+t.dataset.tab);
 if(t.id==='copy'&&confirm('세팅 '+((index+1)%3+1)+'에 현재 값을 덮어쓸까요?'))switchTo((index+1)%3,{...s});
 if(t.id==='demo'&&confirm('현재 세팅을 나야트레이 예시로 바꿀까요?'))switchTo(index,example());
 if(t.id==='reset'&&confirm('현재 세팅을 초기화할까요?'))switchTo(index,fresh(s.char,s.type))
};
function number(el){let x=Math.max(+el.min,Math.min(+el.max,Number(el.value)||0));return el.step==='1'||!el.step?Math.floor(x):x}
$('panel').onclick=e=>{if(e.target.id==='skillReset'){applySkill(s);render()}};
function editNumber(t){
 const k=t.dataset.k;
 if(locked.has(k))return 0;
 s[k]=number(t);
 const i=skillKeys.indexOf(k);
 if(i>=0)s['manual'+i]=+(s[k]!==skillValues(s)[i]);
 return s[k]
}
$('panel').oninput=e=>{let t=e.target;if(t.type==='number'){editNumber(t);update()}};
$('panel').onchange=e=>{
 let t=e.target,k=t.dataset.k;if(!k)return;
 if(t.type==='number'){t.value=editNumber(t);update();return}
 if(k==='char'||k==='type'){
 let p={...s,char:k==='char'?t.value:s.char,type:k==='type'?t.value:Object.keys(D.skills[t.value])[0],skill:0};
 applySkill(p);for(let a of Object.keys(p))if(/^ch\d+$/.test(a))delete p[a];
 for(let i of rows){if(p['g'+i]){if(!db.has(p['g'+i])||(!p.all&&!fits(db.get(p['g'+i]),p.char,p.type)))p['g'+i]=0;equip(p,i)}}
 switchTo(index,p);return
 }
 s[k]=t.type==='checkbox'?+t.checked:+t.value;
 if(k==='skill')applySkill(s);
 if(k==='field')s.enemy=D.fields[s.field][9];
 if(/^g\d+$/.test(k))equip(s,+k.slice(1));
 if(/^b\d+$/.test(k)&&s[k]){
 let i=+k.slice(1);for(let j of excludes.find(g=>g.includes(i))||[])if(j!==i){s['b'+j]=0;document.querySelector('[data-k="b'+j+'"]').checked=false}
 if(config[i])s['bv'+i]??=config[i][0]
 }
 if((t.type==='checkbox'&&k!=='all')||['sniper','rune','justice','corridor','linkCrit','linkEnd','mode'].includes(k))update();else render()
};
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'bbiyak-damage-1',presets,index})],{type:'application/json'}));a.download='계수_'+s.char+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
};
$('load').onclick=()=>$('file').click();
function readSave(o){
 if(o.format!=='bbiyak-damage-1'||!Array.isArray(o.presets)||o.presets.length!==3||![0,1,2].includes(o.index))throw Error();
 return o.presets.map(p=>{
 if(typeof p.char!=='string'||typeof p.type!=='string'||!Object.hasOwn(D.skills,p.char)||!Object.hasOwn(D.skills[p.char],p.type)||!Number.isInteger(p.skill)||!sk(p).skills[p.skill]||!Number.isInteger(p.field)||!D.fields[p.field]||!Number.isInteger(p.eta)||p.eta<1||p.eta>100||!levels.hasOwnProperty(p.sniper??0))throw Error();
 for(const [k,v] of Object.entries(p))if(!['char','type'].includes(k)&&(!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(k)||!Number.isFinite(v)||Math.abs(v)>1e10))throw Error();
 let q={...fresh(p.char,p.type),...p};refreshLoaded(q,p);for(let i of rows)if(!db.has(q['g'+i]))q['g'+i]=0;return q
 })
}
$('file').onchange=async e=>{
 try{let file=e.target.files[0];if(!file)return;if(file.size>1e6)throw Error();let o=JSON.parse(await file.text()),next=readSave(o);presets=next;switchTo(o.index);$('msg').textContent='세팅 3개를 불러왔습니다.'}
 catch{$('msg').textContent='계수 계산기에서 저장한 JSON 파일을 확인하세요.'}finally{e.target.value=''}
};
$('panel').innerHTML='<span id="db"></span>';
try{sync(JSON.parse(localStorage.getItem('bbiyak-equipment-custom-v4'))?.records||[])}catch{sync()}
render();

'use strict';
const $=id=>document.getElementById(id),fmt=x=>x.toLocaleString('ko-KR'),num=x=>Math.max(0,Number(x)||0);
const val=id=>Math.min(num($(id)?.value),Number($(id)?.max||99999));
const opt=(text,v)=>new Option(text,String(v));
const slots=['무기','갑옷','손목','투구','머리','몸','손','다리','효과','아티팩트','렐릭','칭호','아바타','기타','커프'];
// Keep numeric IDs stable for old saved settings. Display cuff after artifact.
const slotOrder=[...slots.keys()].filter(i=>i!==14);slotOrder.splice(10,0,14);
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
 const names=HIT.weapons[c][HIT.chars[c].indexOf(t)];
 return names.includes(e.name)||names.some(n=>e.name.endsWith(' '+n.split(' ').slice(1).join(' ')))||!!(e.custom&&(!e.characters||e.characters.includes(c)));
 }
 if(e.slot===1||e.slot===2)return !e.characters||e.characters.includes(c)||e.characters.includes('조건 없음');
 if(e.slot===8||e.slot===9)return [norm(t),t==='마법방어'?'마법방어(신성)':norm(t),'힘','능력'].includes(norm(e.type));
 return true;
}
const input=(id,n=0,max=9999,name='명중')=>'<input type="number" inputmode="numeric" aria-label="'+name+'" min="0" max="'+max+'" id="'+id+'" value="'+n+'">';
function build(){
 $('char').replaceChildren(...Object.keys(HIT.chars).map(c=>opt(c,c)));
 $('buffs').innerHTML=HIT.buffs.map(([name,pic],i)=>'<div class="buff"><label style="display:flex;align-items:center;gap:5px;flex:1"><input type="checkbox" id="b'+i+'"><img alt="" src="images/'+pic+'"><span>'+name+'</span></label>'+(config[i]?input('v'+i,...config[i],name):'<b>'+labels[i]+'</b>')+'</div>').join('');
 $('slots').innerHTML=slotOrder.map(i=>{
 const s=slots[i];
 const gear=i<10||i===11?'<select id="g'+i+'" aria-label="'+s+' 선택"></select>':'<span style="flex:1">'+({10:'신조의 렐릭',12:'아바타',13:'직접 입력',14:'직접 입력'})[i]+'</span>';
 const ability=[0,6,10].includes(i)?'<select aria-label="'+s+' 어빌리티" id="a'+i+'"></select><label>어빌 '+input('av'+i,0,i===10?13:999,s+' 어빌리티 명중')+'</label>':'';
 const bonus=i===6?'<label>부가옵션 '+input('bonus',0,999,'손 부가옵션 명중')+'</label>':'';
 const siena=[1,3,4,5,6,7].includes(i)?'<label>시에나 '+input('si'+i,0,999,s+' 시에나 명중')+'</label>':'';
 return '<div id="part'+i+'"><div class="slot"><label><input type="checkbox" checked id="use'+i+'">'+s+'</label><img hidden alt="" id="pic'+i+'">'+gear+input('eq'+i,i===10?17:i===12?15:0,9999,s+' 명중')+'<strong id="sum'+i+'"></strong></div><div class="extras"><span id="range'+i+'"></span>'+ability+bonus+siena+'</div></div>';
 }).join('');
 $('g11').replaceChildren(...HIT.titles.map((n,i)=>opt(n,i)));
 for(const i of [0,6,10])$('a'+i).replaceChildren(...HIT.options[i][0].map((n,j)=>opt(i===10?'불사의 적중검 · '+n:n,j)));
 $('field').add(opt('사냥터 선택',''));
 let group;
 HIT.fields.forEach(([name,a,b,k],i)=>{
 if(group?.label!==k){group=document.createElement('optgroup');group.label=k;$('field').append(group)}
 group.append(opt(name+' ('+fmt(a)+(a===b?'':'~'+fmt(b))+')',i))
 });
}
function photo(i,path){
 const img=$('pic'+i);img.hidden=true;img.onerror=null;img.onload=null;img.removeAttribute('src');
 if(!path)return;
 const f=String(path).split('/').pop(),entry=manifest.find(m=>m.file===f||m.name===f);
 const pics=/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(path)?[path]:[...new Set([f,entry?.name,entry?.file,...(entry?.names||[])].filter(Boolean))].map(v=>'images/'+encodeURIComponent(v));
 img.onload=()=>img.hidden=false;img.onerror=()=>{if(pics.length)img.src=pics.shift();else img.hidden=true};img.src=pics.shift();
}
function gear(i,fill=true){
 let e=db.get(Number($('g'+i).value));
 if(fill)$('eq'+i).value=e?.max||0;
 photo(i,e?.image);$('range'+i).textContent=e?'기본 '+e.min+'~'+e.max+' · 한계 '+(e.limit||'–'):'';
}
function options(reset=false){
 const c=$('char').value,t=$('type').value,q=norm($('search').value);
 for(let i=0;i<10;i++){
 const select=$('g'+i),prev=db.get(+select.value);
 const items=[...db.values()].filter(e=>e.slot===i&&($('all').checked||fits(e,c,t))&&norm(e.name+e.type).includes(q));
 if(prev&&!items.includes(prev)&&!(reset&&!$('all').checked&&!fits(prev,c,t)))items.unshift(prev);
 select.replaceChildren(opt('장비 선택 ('+items.length+')',''),...items.map(e=>opt(e.name+' · '+e.max,e.id)));
 if(prev&&items.includes(prev))select.value=prev.id;else if(prev)gear(i);
 }
}
function character(t){
 const c=$('char').value;$('face').src='images/'+c+'.png';$('type').replaceChildren(...HIT.chars[c].map(s=>opt(s,s)));
 if(HIT.chars[c].includes(t))$('type').value=t;
}
function compare(score,id){
 if(id==='')return ['사냥터 비교 ↓','사냥터를 선택하면 필요한 명중과 비교합니다.'];
 const [name,a,b]=HIT.fields[+id],low=score<a,ok=score>=b;
 const status=low?'부족':ok?'충족':'요구 범위 내';
 const diff=low?fmt(a-score)+(a===b?'':'~'+fmt(b-score))+' 부족':ok?'상한 대비 +'+fmt(score-b):'상한까지 '+fmt(b-score)+' 필요';
 return [status,'<b>'+name+'</b><p>필요 명중 '+fmt(a)+(a===b?'':'~'+fmt(b))+'</p><progress max="'+b+'" value="'+Math.min(score,b)+'"></progress><p class="'+(ok?'ok':low?'bad':'')+'">'+status+' · '+diff+'</p>'];
}
function render(){
 for(const set of excludes)for(const i of set)$('b'+i).disabled=set.some(j=>j!==i&&$('b'+j).checked);
 const b=HIT.buffs.map((_,i)=>$('b'+i).checked?(config[i]?val('v'+i):1):0);
 const {start,dex,hit}=calc(val('dex'),b);let equipment=0;
 slots.forEach((s,i)=>{
 const use=$('use'+i).checked;
 const sum=use?val('eq'+i)+val('av'+i)+val('si'+i)+(i===6?val('bonus'):0):0;
 $('sum'+i).textContent=fmt(sum);$('part'+i).classList.toggle('dim',!use);equipment+=sum;
 });
 const score=dex+equipment+hit;
 $('final').textContent='DEX '+fmt(val('dex'))+' → '+fmt(dex);
 $('score').textContent=fmt(score);$('mobile').textContent='내 명중 '+fmt(score);
 $('work').innerHTML=[['버프 적용 DEX',start],['최종 DEX',dex],['장비 · 기타',equipment],['버프 명중 보정',hit],['명중 보정 합계',equipment+hit]].map(([n,v])=>'<p class="line"><span>'+n+'</span><strong>'+fmt(v)+'</strong></p>').join('')+'<small>최종 DEX + 명중 보정 합계</small>';
 const [short,html]=compare(score,$('field').value);$('compare').innerHTML=html;$('miniStatus').textContent=short+' ↓';
}
function restore(obj={}){
 $('char').value=Object.hasOwn(HIT.chars,obj.char)?obj.char:'나야트레이';character(obj.type);
 $('all').checked=!!obj.all;$('search').value='';
 for(let i=0;i<10;i++)$('g'+i).value='';
 options();
 for(const e of document.querySelectorAll('main input,main select')){
 if(['char','type','search','preset','all','calcFile'].includes(e.id))continue;
 const value=obj[e.id];
 if(e.type==='checkbox')e.checked=value??e.defaultChecked;
 else if(e.type==='number')e.value=value??e.defaultValue;
 else {e.value=value??e.options[0].value;if(e.selectedIndex<0)e.selectedIndex=0}
 }
 let lost=0;
 for(let i=0;i<10;i++){
 if(obj['g'+i]&&!$('g'+i).value)lost++;
 gear(i,false)
 }
 ['sinjo-pendant.png','칭호.png','파일럿_캡1.webp'].forEach((f,j)=>photo(j+10,f));
 $('msg').textContent=lost?'장비 '+lost+'개를 찾지 못해 저장된 명중만 적용했습니다.':'';
 render()
}
const key=()=>'bbiyak-hit-v1-'+$('preset').selectedIndex;
$('save').onclick=()=>{
 try{
 const obj=currentSettings();
 localStorage.setItem(key(),JSON.stringify(obj));$('msg').textContent='이 브라우저에 저장했습니다.'
 }catch{$('msg').textContent='브라우저 저장 권한을 확인해 주세요.'}
};
$('load').onclick=()=>{
 try{const obj=JSON.parse(localStorage.getItem(key()));if(!obj){$('msg').textContent='저장된 설정이 없습니다.';return}restore(obj);if(!$('msg').textContent)$('msg').textContent='불러왔습니다.'}
 catch{$('msg').textContent='설정을 읽지 못했습니다.'}
};
$('reset').onclick=()=>restore();
function controls(){
 return Array.from(document.querySelectorAll('main input,main select')).filter(e=>!['preset','calcFile','search'].includes(e.id));
}
function currentSettings(){
 return Object.fromEntries(controls().map(e=>[e.id,e.type==='checkbox'?e.checked:String(e.value)]));
}
function readPersonal(text){
 const data=JSON.parse(text.replace(/^\uFEFF/,''));
 if(data?.format!=='bbiyak-hit'||data.version!==1||!data.settings)throw Error();
 // Older v1 files did not have these cuff controls.
 const o={use14:true,eq14:'0',...data.settings};
 for(const e of controls()){
  const v=o[e.id];
  if(e.type==='checkbox'){if(typeof v!=='boolean')throw Error();continue}
  if(typeof v!=='string'||v.length>100)throw Error();
  if(e.type==='number'){
   if(v!==''&&(!Number.isInteger(Number(v))||Number(v)<0||Number(v)>Number(e.max)))throw Error();
  }else if(/^g[0-9]$/.test(e.id)){
   if(v!==''&&!/^\d+$/.test(v))throw Error();
  }else if(e.id==='type'){
   if(!Object.hasOwn(HIT.chars,o.char)||!HIT.chars[o.char].includes(v))throw Error();
  }else if(!Array.from(e.options).some(a=>a.value===v))throw Error();
 }
 if(excludes.some(set=>set.filter(i=>o['b'+i]).length>1))throw Error();
 return o;
}
$('download').onclick=()=>{
 const settings=currentSettings();
 const content=JSON.stringify({format:'bbiyak-hit',version:1,settings},null,2);
 const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));
 const link=document.createElement('a');
 link.href=url;
 link.download='삐약_명중_'+settings.char+'_'+settings.type+'_'+$('score').textContent.replaceAll(',','')+'_'+Date.now()+'.json';
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
 $('fileMsg').textContent='다운로드 요청 · '+link.download;
};
$('upload').onclick=()=>$('calcFile').click();
$('calcFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';
 try{
  if(file.size>1000000)throw Error();
  const o=readPersonal(await file.text());
  restore(o);
  $('fileMsg').textContent=file.name+' 불러오기 완료 · '+($('msg').textContent||'명중 '+$('score').textContent);
 }catch{$('fileMsg').textContent='파일을 읽을 수 없습니다. 이 계산기에서 저장한 JSON 파일을 선택해 주세요.'}
};
document.addEventListener('input',e=>{
 const id=e.target.id;
 if(id==='search')options();
 if(/^v\d+$/.test(id)){const c=$('b'+id.slice(1));if(!c.disabled)c.checked=true}
 if(e.target.type==='number'||e.target.type==='checkbox')render()
});
document.addEventListener('change',e=>{
 const id=e.target.id;
 if(e.target.type==='number')e.target.value=Math.floor(val(id));
 if(id==='char')character();
 if(['char','type','all'].includes(id)){$('search').value='';options(true)}
 if(/^g[0-9]$/.test(id))gear(+id.slice(1));
 if(id==='g11')$('eq11').value=[0,60,40,11][e.target.selectedIndex];
 if(/^a\d+$/.test(id)){
 const i=+id.slice(1),j=e.target.selectedIndex;
 $('av'+i).value=i===10?j:(i===0?[0,10,12,14,16]:[0,9,11,13,16])[j]
 }
 if(id==='preset')$('msg').textContent='';
 render()
});
build();
try{sync(JSON.parse(localStorage.getItem('bbiyak-equipment-custom-v4'))?.records||[])}catch{sync()}
if(!base.length)$('db').textContent='equipment-data.js를 같은 폴더에 넣어 주세요.';
restore();

const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('ko-KR');
const num=id=>Number($(id).value.replaceAll(',','').trim());
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e10;
let ground=0,mode=0,applied=0;
$('buffs').innerHTML=buffs.map(([label,values,def],i)=>'<label>'+label+'<select id="p'+i+'">'+values.map((v,j)=>'<option value="'+v+'" '+(v===def?'selected':'')+'>'+(i===4?'LV'+(j+5)+' · ':'')+v+'%</option>').join('')+'</select></label>').join('')+'<label>기타 (%)<input type="number" min="0" value="0" id="extra" inputmode="numeric"></label>';
function update(){
 const [name,hp]=grounds[ground],hits=num('hits'),weapon=num('weapon'),level=num('eta');
 const hit=mode?num('hit'):etaMax(level);
 const pct=buffs.reduce((v,_,i)=>v+num('p'+i),num('extra'));
 for(let i=0;i<2;i++){
  $('g'+i).setAttribute('aria-pressed',String(i===ground));
  $('m'+i).setAttribute('aria-pressed',String(i===mode));
 }
 $('eta').disabled=!!mode;$('hit').disabled=!mode;
 $('hit').placeholder=mode?'직접 입력':fmt(hit);
 $('hp').textContent='HP '+fmt(hp);$('area').textContent=name;
 $('sum').textContent='합 +'+fmt(pct)+'%';
 const msg=!mode&&!hit?'에타 레벨을 1~100 사이의 정수로 입력하세요.':!valid(hit)||!hit?'1타 대미지를 양의 정수로 입력하세요.':!valid(weapon)||!valid(num('extra'))||pct>100000?'무기 대미지와 추가 비율을 확인하세요.':'';
 $('warning').textContent=msg;$('answer').hidden=$('badge').hidden=!!msg;
 if(msg)return;
 const r=calculate(hp,hit,hits,weapon,pct);
 $('badge').textContent=r.kills>5?'5킬+':r.kills+'킬';
 $('badge').className=$('bar').className=r.delta>=0?'ok':'';
 $('total').textContent=fmt(r.total);$('bar').style.width=Math.min(r.ratio,100)+'%';
 $('difference').textContent='HP의 '+r.ratio.toFixed(1)+'% · '+(r.delta<0?fmt(-r.delta)+' 부족':'여유 '+fmt(r.delta));
 $('minimum').textContent=fmt(r.minimum);
 let lv=1;while(lv<=100&&etaMax(lv)<r.minimum)lv++;
 $('minEta').textContent=lv<=100?'Lv '+lv:'에타 100 초과';
 const rows=[[mode?'1타 대미지':'에타 '+level+' 최대',fmt(hit),hit],['스킬 타수','× '+hits+'타',r.skill],['무기 추가','+ '+fmt(weapon),r.subtotal],['추가 대미지','+ '+pct+'%',r.total]];
 $('process').innerHTML='<table><thead><tr><th>계산 과정</th><th>값</th><th>누계</th></tr></thead><tbody>'+rows.map(([n,v,s])=>'<tr><td>'+n+'</td><td>'+v+'</td><td>'+fmt(s)+'</td></tr>').join('')+'</tbody></table>';
}
for(let i=0;i<2;i++){
 $('g'+i).onclick=()=>{ground=i;update()};
 $('m'+i).onclick=()=>{mode=i;update()};
}
$('form').oninput=update;
function options(id,arr,def){
 for(const [value,label] of arr)$(id).add(new Option(label,value));
 $(id).value=def;
}
options('type',Object.values(TYPES).flatMap(t=>t.weapons.map(w=>[w,w])),'핸드벨');
options('level',Array.from({length:16},(_,i)=>[i,'+'+i]),12);
options('grade',RANGES[12].map(([n],i)=>[i,n]).reverse(),0);
options('sync',Array.from({length:21},(_,i)=>[i,i+'LV']),0);
function preview(){
 const type=$('type').value,level=num('level'),auto=$('auto').checked,stats=statsFor(type);
 $('n1').textContent=stats[0][0];$('n2').textContent=stats[1][0];
 $('grade').disabled=!auto||level<12;
 $('type').disabled=$('level').disabled=$('stats').hidden=!auto;
 $('manualLabel').hidden=auto;
 const base=auto?enhance(type,num('a'),num('b'),level,num('grade')):num('manual');
 applied=syncDamage(base,num('sync'));
 $('apply').disabled=!valid(applied)||(auto&&(!valid(num('a'))||!valid(num('b'))));
 $('base').textContent=$('apply').disabled?'입력값 확인':fmt(base);
 $('final').textContent=$('apply').disabled?'—':fmt(applied);
}
$('search').oninput=()=>{
 const q=$('search').value.trim().replaceAll(' ','');
 $('suggestions').replaceChildren();
 if(!q)return;
 const matches=weapons.filter(([n,t])=>(n+t).replaceAll(' ','').includes(q));
 if(!matches.length)$('suggestions').textContent='검색 결과가 없습니다.';
 for(const [name,type,a,b] of matches){
  const button=document.createElement('button');
  button.textContent=name+' · '+type+' ('+a+' / '+b+')';
  button.onclick=()=>{
   $('search').value=name;$('suggestions').replaceChildren();$('auto').checked=true;
   $('type').value=type;$('a').value=a;$('b').value=b;preview();
  };
  $('suggestions').append(button);
 }
};
$('type').oninput=()=>{$('search').value='';$('suggestions').replaceChildren();$('a').value=$('b').value=''};
$('modal').oninput=preview;
$('open').onclick=()=>{preview();$('modal').showModal()};
$('cancel').onclick=()=>$('modal').close();
$('apply').onclick=()=>{preview();if($('apply').disabled)return;$('weapon').value=fmt(applied);$('modal').close();update()};
update();

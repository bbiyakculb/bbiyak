const $=id=>document.getElementById(id),fmt=v=>v.toLocaleString('ko-KR',{maximumFractionDigits:2});
let area=-1;
$('areas').innerHTML=grounds.map(([name],i)=>'<button id="g'+i+'">'+name+'</button>').join('');
grounds.forEach((_,i)=>$('g'+i).onclick=()=>{area=i;update()});
function option(i){
 const [name,v,file]=buffs[i],custom=Array.isArray(v);
 const img=file?'<img src="images/Exp/'+file+'.png" alt="">':'';
 const effect=custom?'입력':i<3?'×'+v:'+'+v+'%';
 const field=custom?'<div class="field" id="f'+i+'" hidden><input type="number" inputmode="numeric" id="v'+i+'" min="'+v[0]+'" max="'+v[1]+'" placeholder="'+v.join('~')+'" aria-label="'+name+' 증가율"> %</div>':'';
 return '<div class="buff" id="box'+i+'"><label><input type="checkbox" id="b'+i+'">'+img+'<span>'+name+'</span><b>'+effect+'</b></label>'+field+'<small id="why'+i+'" hidden></small></div>';
}
$('list').innerHTML=[[0,3,'곱해지는 배율'],[3,9,'접속 종료 후에도 시간이 줄어드는 버프'],[9,32,'접속 종료 시 시간이 멈추는 버프']].map(([a,b,t])=>'<h3>'+t+'</h3><div class="group">'+buffs.slice(a,b).map((_,i)=>option(i+a)).join('')+'</div>').join('');
const row=(label,value)=>'<div class="row"><span>'+label+'</span><b>'+value+'</b></div>';
function label(i){return buffs[i][0]+([7,8].includes(i)?' '+buffs[i][1]+'%':'')}
function update(){
 const on=buffs.map((_,i)=>i).filter(i=>$('b'+i).checked),values={},issues=[];
 grounds.forEach((_,i)=>$('g'+i).setAttribute('aria-pressed',String(area===i)));
 $('custom').hidden=area!==3;
 let base=area===3?Number($('custom').value):grounds[area]?.[1]||0;
 if(!Number.isSafeInteger(base)||base<0||base>1e12){base=0;issues.push('기본 경험치를 0~1조 사이의 정수로 입력하세요.')}
 $('hint').textContent=area===1?'두 종류의 평균 · (853,452 + 722,152) ÷ 2 = 787,802':base?'기본 경험치 '+fmt(base):'사냥터를 고르거나 기타에서 경험치를 입력하세요.';
 buffs.forEach(([name,v],i)=>{
  const lock=blocked(i,on),checked=on.includes(i);
  $('b'+i).disabled=lock.length>0;
  $('box'+i).className='buff'+(checked?' active':lock.length?' locked':'');
  $('why'+i).hidden=!lock.length;
  $('why'+i).textContent=lock.map(label).join(', ')+' 선택 중';
  if(!Array.isArray(v))return;
  $('f'+i).hidden=!checked;
  if(!checked)return;
  const field=$('v'+i),n=Number(field.value);
  values[i]=n;
  if(!field.value||!Number.isInteger(n)||n<v[0]||n>v[1]){
   values[i]=0;
   issues.push(name+' '+v.join('~')+'% 입력 전까지 0% 적용');
  }
 });
 const {sum,mult,earned}=calculate(base,on,values);
 const total='×'+fmt(mult),out=base?fmt(earned):total;
 $('notice').textContent=issues.join(' · ');
 $('caption').textContent=base?'획득 경험치':'전체 배율';
 $('value').textContent=out;
 $('mini').textContent=base?out+' EXP':out;
 $('base').textContent=base?'기본 '+fmt(base)+' · 추가 +'+fmt(earned-base):'기본 경험치 미설정';
 $('summary').innerHTML=row('켠 버프',on.length+'개')+row('일반 경험치 배율','+'+fmt(sum)+'%')+row('전체 배율',total);
 $('steps').innerHTML=row('기본 경험치',base?fmt(base):'–')+on.filter(i=>i<3).map(i=>row(buffs[i][0],'×'+buffs[i][1])).join('')+row('일반 버프 합산','×'+(1+sum/100).toFixed(2))+row($('caption').textContent,out);
 $('selected').innerHTML=on.map(i=>'<button data-index="'+i+'" aria-label="'+label(i)+' 해제">'+label(i)+' ×</button>').join('');
}
$('selected').onclick=e=>{if(e.target.dataset.index!==undefined){$('b'+e.target.dataset.index).checked=false;update()}};
$('reset').onclick=()=>{
 buffs.forEach(([,v],i)=>{$('b'+i).checked=false;if(Array.isArray(v))$('v'+i).value=''});
 update();
};
$('list').oninput=$('custom').oninput=update;
update();

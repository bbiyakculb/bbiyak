const $=id=>document.getElementById(id),fmt=v=>v.toLocaleString('ko-KR',{maximumFractionDigits:2});
function option(i){
 const [name,v,file]=buffs[i],custom=Array.isArray(v);
 const img=file?'<img src="images/'+file+'.png" alt="">':'';
 const effect=custom?'입력':i<2?'×'+v:'+'+v+'%';
 const field=custom?'<div class="field" id="f'+i+'" hidden><input type="number" inputmode="numeric" id="v'+i+'" min="'+v[0]+'" max="'+v[1]+'" placeholder="'+v.join('~')+'" aria-label="'+name+' 증가율"> %</div>':'';
 return '<div class="buff" id="box'+i+'"><label><input type="checkbox" id="b'+i+'">'+img+'<span>'+name+'</span><b>'+effect+'</b></label>'+field+'<small id="why'+i+'" hidden></small></div>';
}
$('list').innerHTML=[[0,2,'곱해지는 배율'],[2,7,'접속 종료 후에도 시간이 줄어드는 버프'],[7,34,'접속 종료 시 시간이 멈추는 버프']].map(([a,b,t])=>'<h3>'+t+'</h3><div class="group">'+buffs.slice(a,b).map((_,i)=>option(i+a)).join('')+'</div>').join('');
const row=(label,value)=>'<div class="row"><span>'+label+'</span><b>'+value+'</b></div>';
function label(i){return buffs[i][0]+([5,6].includes(i)?' '+buffs[i][1]+'%':'')}
function update(){
 const on=buffs.map((_,i)=>i).filter(i=>$('b'+i).checked);
 buffs.forEach((_,i)=>{
  const lock=blocked(i,on);
  $('b'+i).disabled=lock.length>0;
  $('box'+i).className='buff'+(on.includes(i)?' active':lock.length?' locked':'');
  $('why'+i).hidden=!lock.length;
  $('why'+i).textContent=lock.map(label).join(', ')+' 선택 중';
 });
 const enabled=on.includes(33);
 $('f33').hidden=!enabled;
 const n=Number($('v33').value);
 const valid=Number.isInteger(n)&&n>=0&&n<=1000;
 $('notice').textContent=enabled&&!valid?'이벤트 버프는 0~1,000 사이의 정수로 입력하세요. 수정 전까지 0%로 계산합니다.':'';
 const {sum,mult,factor}=calculate(on,valid?n:0);
 const total='×'+fmt(mult);
 $('value').textContent=total+'배';
 $('summary').innerHTML=row('켠 버프',on.length+'개')+row('일반 레어 배율','+'+fmt(sum)+'%')+row('전체 배율',total);
 $('steps').innerHTML=row('기본 레어 획득 확률','×1')+(factor>1?row('해피아워','×'+factor):'')+row('일반 레어 버프 합산','×'+(1+sum/100).toFixed(2))+row('레어 획득 배율',total+'배');
 $('selected').innerHTML=on.map(i=>'<button data-index="'+i+'" aria-label="'+label(i)+' 해제">'+label(i)+' ×</button>').join('');
}
$('selected').onclick=e=>{if(e.target.dataset.index!==undefined){$('b'+e.target.dataset.index).checked=false;update()}};
$('reset').onclick=()=>{
 buffs.forEach(([,v],i)=>{$('b'+i).checked=false;if(Array.isArray(v))$('v'+i).value=''});
 update();
};
$('list').oninput=update;
update();

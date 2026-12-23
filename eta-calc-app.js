const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('ko-KR');
const colors=['','#c4a4ff','#77ddca','#f6d68b'];
const icon=k=>'<img alt="" src="images/'+materials[k].replaceAll(' ','_')+'.png">'+materials[k];
const quick=[21,41,61,81,91,100];
$('sources').innerHTML=sources.map(([name,,,,tp],i)=>'<label><div><input id="s'+i+'" type="checkbox" '+(i<2?'checked':'')+'>'+name+'</div>'+(tp?'<span>하루 1,000 TP</span>':'')+'</label>').join('');
$('daily').innerHTML='<table><thead><tr><th>획득처</th>'+[1,2,3].map(k=>'<th title="'+materials[k]+'">'+materials[k].replace(' ','<br>')+'</th>').join('')+'</tr></thead><tbody>'+sources.map(([name,a,b,c])=>'<tr><td>'+name+'</td><td>'+(a||'–')+'</td><td>'+b+'</td><td>'+c+'</td></tr>').join('')+'</tbody></table>';
function update(){
 const start=Number($('start').value),end=Number($('end').value);
 const selected=sources.map((_,i)=>i).filter(i=>$('s'+i).checked);
 for(const v of quick)$('q'+v).setAttribute('aria-pressed',String(end===v));
 const r=calculate(start,end,selected);
 $('result').hidden=!r;
 $('error').textContent=r?'':![start,end].every(n=>Number.isInteger(n)&&n>=1&&n<=100)?'1~100 사이의 정수로 입력하세요.':'목표 레벨을 현재 레벨보다 높게 설정하세요.';
 if(!r)return;
 const {days,total,missing,parts,tp,perDay}=r;
 $('range').textContent='에타 '+start+' → '+end;
 $('caption').textContent=(missing.length&&days?'수급 가능한 구간만 계산':'예상 소요')+' · 획득처 '+selected.length+'곳';
 $('days').textContent=end<=5?'부재료 없음':days?fmt(days)+'일':'—';
 $('notice').textContent=end<=5?'이 구간은 경험치, 시드, 경험의 정수만 필요합니다.':!selected.length?'획득처를 선택하면 소요 일수가 표시됩니다.':missing.length?'선택한 획득처에서 '+missing.join(', ')+' 재료를 얻을 수 없어 해당 구간을 제외했습니다.':'';
 $('tp').textContent=tp?'필요 TP '+fmt(tp)+' · 하루 '+fmt(perDay)+' TP × '+fmt(days)+'일':'';
 $('stack').hidden=!days;
 $('stack').innerHTML=parts.map(p=>'<div style="flex:'+p.days+';background:'+colors[p.k]+'" title="'+materials[p.k]+' '+p.days+'일"></div>').join('');
 $('parts').innerHTML=parts.map(p=>'<div class="part"><div><strong style="color:'+colors[p.k]+'">'+icon(p.k)+'</strong><small>Lv '+p.from+(p.from===p.to?'':'~'+p.to)+' · '+fmt(p.qty)+'개 ÷ 하루 '+p.rate+'개</small></div><b>'+fmt(p.days)+'일<small>'+Math.round(p.days/days*100)+'%</small></b></div>').join('');
 $('items').innerHTML=total.map((n,k)=>n?'<div class="line"><span>'+icon(k)+'</span><b>'+fmt(n)+'개</b></div>':'').join('');
}
$('settings').oninput=update;
for(const v of quick)$('q'+v).onclick=()=>{$('end').value=v;update()};
update();

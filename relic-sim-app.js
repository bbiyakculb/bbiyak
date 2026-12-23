function distribution(c,{place,mean,score,bins,selected,tied}){
 const peak=Math.max(...bins);
 const cost=v=>cash(v,c);
 const bars=bins.map((count,i)=>{
  const height=count?Math.max(3,100*count/peak):0;
  return '<i class="'+(i===selected?'mine':i<selected?'before':'after')+'" style="height:'+height+'%" title="'+fmt(count)+'명"></i>';
 }).join('');
 return '<div class="flex"><b>운 순위 · 10,000명 중 <strong>'+fmt(place)+'등</strong> '+(tied?'(모두 동점)':'(상위 '+(place/100).toFixed(2)+'%)')+'</b><small>진화 비용 포함 · '+(c.elso?'엘소 강화 비용':'총 시드 비용')+' 기준</small></div>'+
 '<div class="axis"><span>운 좋음</span><span>평균</span><span>운 나쁨</span></div>'+
 '<div class="bars" role="img" aria-label="비용 분포 41구간 중 내 위치 '+(selected+1)+'번째, 같은 구간 '+fmt(bins[selected])+'명">'+bars+'</div>'+
 '<div class="flex legend"><strong>◆ 내 비용 '+cost(score)+'</strong><span>┆ 평균 '+cost(mean)+'</span></div>'+
 '<small>막대가 높을수록 해당 비용 구간에 사람이 많습니다. 비용이 낮을수록 순위가 높고 동점은 같은 순위입니다.</small>';
}

const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:1});
function cash(v,c){
 const n=Math.round(v);
 if(c.elso)return fmt(n)+' 엘소';
 return (n>=10000?fmt(Math.floor(n/10000))+'억 ':'')+(n%10000||!n?fmt(n%10000)+'만 ':'')+'시드';
}
const materials={dust:'응축된_신조의_가루',essence:'신조의_정수',shard:'달의_파편',stone:'월광석'};
const img=name=>'<img class="material" src="images/'+name+'.png" alt="">';
const icon=k=>img(materials[k])+materials[k].replaceAll('_',' ');
$('controls').innerHTML=[['펜던트','브레이슬릿'],['시드 강화','엘소 강화']].map((a,i)=>'<div class="pair">'+a.map((name,j)=>'<label><input type="radio" name="set'+i+'" '+(j?'id="'+(i?'elso':'brace')+'"':'checked')+'><span>'+name+'</span></label>').join('')+'</div>').join('');
for(const [id,max] of [['start',19],['end',20],['rate',10],['bonus',5]]){
 for(let i=id==='end'?1:0;i<=max;i++)$(id).add(new Option(max>10?stage(i):i?'+'+i+'%':'없음',i));
}
$('end').value=20;
let c,list;
const nums=Array.from({length:20},(_,i)=>i+1);
const table=(heads,body)=>'<table><thead><tr>'+heads.map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+body.join('')+'</tbody></table>';
function setup(){
 const d=+$('difficulty').value,brace=$('brace').checked,start=+$('start').value;
 for(const opt of $('end').options)opt.disabled=+opt.value<=start;
 if(+$('end').value<=start)$('end').value=start+1;
 c={d,brace,start,end:+$('end').value,elso:$('elso').checked,rate:brace?0:+$('rate').value,bonus:+$('bonus').value};
 $('rateLabel').hidden=brace;
 $('output').hidden=$('detail').hidden=true;
 const invalid=!$('difficulty').validity.valid;
 $('sim').disabled=$('avg').disabled=invalid;
 $('error').textContent=invalid?'1~20 사이의 정수를 입력하세요.':'';
 $('reward').innerHTML=invalid?'':d+'단 보상 '+img(d<=10?'sinjo-dust':'lunaria-shard')+(d<=10?'응축된 신조의 가루 ':'달의 파편 ')+rewards[d]+'개';
 $('rateGrid').innerHTML=table(['단계',...nums.map(n=>n+'단')],nums.map(i=>'<tr><td>'+stage(i)+'</td>'+nums.map(n=>'<td class="'+(n===d?'focus':rate(i,n)?'':'zero')+'">'+(rate(i,n)||'–')+'</td>').join('')+'</tr>'));
 list=invalid?[]:steps(c);
}
function execute(sim){
 setup();if($('sim').disabled)return;
 const avg=run(list,false),r=sim?run(list,true):avg;
 const last=c.start+list.length;
 $('title').textContent=sim?'시뮬레이션 결과':'강화 기대값';
 $('desc').textContent=(c.brace?'브레이슬릿':'펜던트')+' · '+c.d+'단 · '+stage(c.start)+' → '+stage(c.end);
 $('notice').textContent=last<c.end?stage(last+1)+' 성공률이 0%여서 '+stage(last)+'에서 멈췄습니다.':'목표 달성 · '+stage(last)+' MAX';
 const keys=Object.keys(materials).filter(k=>r[k]);
 function row(k,label){
  const mat=!!materials[k],round=mat?Math.ceil:Math.round;
  const diff=round(r[k])-round(avg[k]);
  const show=x=>mat?fmt(round(x))+'개':cash(x,c);
  return '<div class="row"><span>'+label+'</span><b>'+show(r[k])+'</b>'+(sim&&diff?'<small class="'+(diff>0?'plus':'minus')+'">기대값 대비 '+(diff>0?'+':'−')+show(Math.abs(diff))+'</small>':'')+'</div>';
 }
 $('cards').innerHTML='<article><h3>필요 재료</h3>'+(keys.map(k=>row(k,icon(k))).join('')||'없음')+'</article><article><h3>비용</h3>'+row('fee','강화 비용')+row('evo','진화 비용')+row('total','총 비용')+'</article>';
 $('summary').textContent='총 시도 '+fmt(Math.ceil(r.count))+'회'+(last>10?' · 강화 확률 +'+c.rate+'%p · 추가 능력치 '+c.bonus+'% · 추가 +1 발동 '+fmt(r.bonus)+'회':'');
 $('luck').hidden=!sim||!list.length;
 if(!$('luck').hidden)$('luck').innerHTML=distribution(c,rank(list,r.total));
 $('note').textContent=sim?'각 단계에 사용한 재료와 비용입니다.':'시도와 재료는 올림, 비용은 반올림합니다. 합계는 표시 전 수치로 계산합니다.';
 $('rows').innerHTML=table(['도달 단계','성공률','시도',...keys.map(icon),'강화 비용','진화 비용','총 비용'],r.rows.map(s=>'<tr>'+[stage(s.i),s.p.toLocaleString('ko-KR',{style:'percent'}),fmt(Math.ceil(s.count)),...keys.map(k=>s[k]?fmt(Math.ceil(s[k])):'–'),cash(s.fee,c),s.evo?cash(s.evo,c):'–',cash(s.total,c)].map(v=>'<td>'+v+'</td>').join('')+'</tr>'));
 $('output').hidden=false;$('detail').hidden=!list.length;
}
const saved=[0,0];
let old=0;
$('config').oninput=()=>{
 const next=Number($('brace').checked);
 if(next!==old){saved[old]=$('bonus').value;$('bonus').value=saved[next];old=next}
 setup();
};
$('avg').onclick=()=>execute(false);
$('sim').onclick=()=>execute(true);
setup();

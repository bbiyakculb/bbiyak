const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:2});
const money=n=>n>=10000?(n/10000).toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2})+'억 시드':fmt(n)+'만 시드';
$('choices').innerHTML=[['머큐리얼/어비스','이클립스/루비코나'],['시드 강화','엘소 강화'],['주스탯','부스탯']].map((a,i)=>'<div class="pair">'+a.map((v,j)=>'<label><input type="radio" name="group'+i+'" '+(j?'id="'+['hard','elso','sub'][i]+'"':'checked')+'><span>'+v+'</span></label>').join('')+'</div>').join('');
for(let i=0;i<=24;i++)for(const id of ['start','end'])$(id).add(new Option(stage(i),i));
$('end').value=24;
let c,list,cores,expected,total,random;
function icon(label){
 const key=label.replace('코어 ','');
 return ['가루','결정'].includes(key)?'<img class="material" src="images/코어'+key+'.png" alt="">'+label:label;
}
function table(head,rows){
 head=head.map(icon);
 return '<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function setup(){
 c={start:+$('start').value,end:+$('end').value,price:$('held').checked?0:2+Number($('price').value)};
 for(const id of ['hard','sub','elso','sale'])c[id]=$(id).checked;
 $('priceLabel').hidden=$('held').checked;
 $('hint').textContent=(c.price?'가루 1개당 상자 1개와 분해비 2만 시드를 계산합니다.':'보유 가루를 사용해 상자와 분해 비용을 제외합니다.')+' 할인은 강화 비용에만 적용됩니다.';
 const msg=c.start>=c.end?'목표 단계를 시작 단계보다 높게 선택하세요.':!$('held').checked&&!$('price').validity.valid?'상자 가격을 0~100,000,000 사이의 숫자로 입력하세요.':'';
 $('error').textContent=msg;
 $('sim').disabled=$('avg').disabled=!!msg;
 $('output').hidden=$('detail').hidden=true;
 list=steps(c);
 $('rates').innerHTML=table(['도달 단계','성공률','가루','결정',c.elso?'엘소':'만 시드'],steps({...c,start:0,end:24}).map(s=>[stage(s.i),fmt(s.p*100)+'%',s.dust,s.gem,fmt(s.fee)]));
}
function card(name,r,n){
 const metrics=[['tries','시도 횟수','회'],['dust','코어 가루','개'],['gem','코어 결정','개'],['fee','강화 비용',c.elso?' 엘소':'만 시드']];
 if(c.price)metrics.push(['box','상자 및 분해','만 시드']);
 if(!c.elso&&c.price)metrics.push(['seed','총 비용','만 시드']);
 return '<article><h3>'+name+'</h3>'+metrics.map(([k,label,u])=>{
 const diff=+(r[k]-expected[k]*n).toFixed(2);
 const val=u==='만 시드'?money(r[k]):fmt(r[k])+u;
 return '<div class="row"><span>'+icon(label)+'</span><b>'+val+'</b>'+(random?'<small class="'+(diff>0?'plus':'minus')+'">평균 대비 '+(diff>0?'+':'')+fmt(diff)+u+'</small>':'')+'</div>';
 }).join('')+'</article>';
}
function render(){
 const i=+$('pick').value,r=cores[i];
 $('cards').innerHTML=card(random?'코어 '+(i+1)+'번':'코어 1개',r,1)+card('코어 6개 전체',total,6);
 $('rows').innerHTML=table(['도달 단계','확률','시도','가루','결정',c.elso?'강화 (엘소)':'강화 (만 시드)',...(c.price?['상자·분해 (만 시드)']:[]),...(!c.elso&&c.price?['합계 (만 시드)']:[])],r.rows.map(s=>[stage(s.i),fmt(s.p*100)+'%',fmt(s.tries),fmt(s.dust),fmt(s.gem),fmt(s.fee),...(c.price?[fmt(s.box)]:[]),...(!c.elso&&c.price?[fmt(s.seed)]:[])]));
}
function distribution({place,mean,score,bins,selected,tied}){
 const peak=Math.max(...bins);
 const cost=v=>c.elso?fmt(v)+' 엘소':money(v);
 const bars=bins.map((count,i)=>{
  const height=count?Math.max(3,100*count/peak):0;
  return '<i class="'+(i===selected?'mine':i<selected?'before':'after')+'" style="height:'+height+'%" title="'+fmt(count)+'명"></i>';
 }).join('');
 return '<div class="flex"><b>운 순위 · 10,000명 중 <strong>'+fmt(place)+'등</strong> '+(tied?'(모두 동점)':'(상위 '+(place/100).toFixed(2)+'%)')+'</b><small>코어 6개 합산 · '+(c.elso?'엘소 강화 비용':'총 시드 비용')+' 기준</small></div>'+
 '<div class="axis"><span>운 좋음</span><span>평균</span><span>운 나쁨</span></div>'+
 '<div class="bars" role="img" aria-label="비용 분포 41구간 중 내 위치 '+(selected+1)+'번째, 같은 구간 '+fmt(bins[selected])+'명">'+bars+'</div>'+
 '<div class="flex legend"><strong>◆ 내 비용 '+cost(score)+'</strong><span>┆ 평균 '+cost(mean)+'</span></div>'+
 '<small>막대가 높을수록 해당 비용 구간에 사람이 많습니다. 비용이 낮을수록 순위가 높고 동점은 같은 순위입니다.</small>';
}
function execute(sim){
 setup();if($('sim').disabled)return;
 random=sim;
 expected=run(list,c,false);
 cores=Array.from({length:6},()=>sim?run(list,c,true):expected);
 total=sum(cores);
 $('pick').innerHTML=cores.map((_,i)=>'<option value="'+i+'">코어 '+(i+1)+'번</option>').join('');
 $('pick').hidden=!sim;
 $('title').textContent=sim?'시뮬레이션 결과':'강화 기댓값';
 $('desc').textContent=stage(c.start)+' → '+stage(c.end)+(sim?' · 코어 6개를 각각 강화한 결과입니다.':' · 재료와 강화 비용은 단계별로 반올림합니다.');
 $('luck').hidden=!sim;
 if(sim){
 const r=rank(list,c,total);
 $('luck').innerHTML=distribution(r);
 }
 render();$('output').hidden=$('detail').hidden=false;
}
$('sim').onclick=()=>execute(true);
$('avg').onclick=()=>execute(false);
$('pick').onchange=render;
document.querySelectorAll('main section:first-child input, main section:first-child select').forEach(e=>e.oninput=setup);
setup();

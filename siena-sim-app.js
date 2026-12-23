function distribution({place,mean,score,bins,selected,tied}){
 const peak=Math.max(...bins);
 const cost=v=>money(v);
 const bars=bins.map((count,i)=>{
  const height=count?Math.max(3,100*count/peak):0;
  return '<i class="'+(i===selected?'mine':i<selected?'before':'after')+'" style="height:'+height+'%" title="'+fmt(count)+'명"></i>';
 }).join('');
 return '<div class="flex"><b>운 순위 · 10,000명 중 <strong>'+fmt(place)+'등</strong> '+(tied?'(모두 동점)':'(상위 '+(place/100).toFixed(2)+'%)')+'</b><small>'+(c.elso?'엘소 강화 비용':'총 시드 비용')+' 기준</small></div>'+
 '<div class="axis"><span>운 좋음</span><span>평균</span><span>운 나쁨</span></div>'+
 '<div class="bars" role="img" aria-label="비용 분포 41구간 중 내 위치 '+(selected+1)+'번째, 같은 구간 '+fmt(bins[selected])+'명">'+bars+'</div>'+
 '<div class="flex legend"><strong>◆ 내 비용 '+cost(score)+'</strong><span>┆ 평균 '+cost(mean)+'</span></div>'+
 '<small>평균을 기준으로 양쪽을 각각 20구간으로 나눴습니다. 막대 높이는 인원수입니다. 비용이 낮을수록 순위가 높고 동점은 같은 순위입니다.</small>';
}

const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:3});
const dust='<img class="material" src="images/힌덴의_가루.png" alt="">힌덴의 가루';
const soul='<img class="material" src="images/장인의_혼.png" alt="">장인의 혼';
let c,list;
function money(v){
 const n=Math.round(v);
 if(c.elso)return fmt(n)+' 엘소';
 return (n>=10000?fmt(Math.floor(n/10000))+'억 ':'')+(n%10000||!n?fmt(n%10000)+'만 ':'')+'시드';
}
function table(headers,rows){
 return '<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([i,...cells])=>'<tr class="'+(i>=c.start&&i<c.end?'active':'')+'"><td>'+i+' → '+(i+1)+'</td>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
for(let i=1;i<=9;i++){
 $('start').add(new Option(i+'단계',i));
 $('end').add(new Option((i+1)+'단계',i+1));
}
$('start').value=1;$('end').value=10;
function setup(){
 const start=+$('start').value;
 for(const opt of $('end').options)opt.disabled=+opt.value<=start;
 if(+$('end').value<=start)$('end').value=start+1;
 c={start,end:+$('end').value,elso:$('elso').checked};
 list=rates.slice(c.start-1,c.end-1);
 $('output').hidden=$('detail').hidden=true;
 $('hint').innerHTML='첫 단계 성공률 <b>'+list[0].p+'%</b> · 실패하면 같은 단계에서 다시 시도합니다.';
 $('rates').innerHTML=table(['단계','성공 확률',dust,soul,'시드','엘소'],rates.map(s=>[s.i,s.p+'%',s.dust,s.soul||'–',fmt(s.seed)+'만',fmt(s.elso)]));
}
function execute(sim){
 setup();
 const currency=c.elso?'elso':'seed',avg=run(list,currency,false),r=sim?run(list,currency,true):avg;
 $('title').textContent=sim?'시뮬레이션 결과':'증폭 기대값';
 $('desc').textContent=c.start+'단계 → '+c.end+'단계 · '+(c.elso?'엘소':'시드')+' 강화';
 $('stats').innerHTML=[['tries',sim?'시도':'기대 시도'],['dust',dust],['soul',soul],['cost','강화 비용']].map(([k,name])=>{
  const show=n=>k==='cost'?money(n):fmt(Math.round(n))+(k==='tries'?'회':'개');
  const diff=Math.round(r[k])-Math.round(avg[k]);
  return '<article><span>'+name+'</span><b>'+show(r[k])+'</b>'+(sim?'<small class="'+(diff>0?'plus':'minus')+'">'+(diff?'기대값 대비 '+(diff>0?'+':'−')+show(Math.abs(diff)):'기대값과 동일')+'</small>':'')+'</article>';
 }).join('');
 $('luck').hidden=!sim;
 if(sim)$('luck').innerHTML=distribution(rank(list,currency,r.cost));
 $('note').textContent=sim?'시도 횟수에는 성공한 시도도 포함됩니다.':'각 단계의 기대 시도는 성공 확률의 역수입니다. 합계는 반올림 전 값으로 계산합니다.';
 const num=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:2});
 $('rows').innerHTML=table(['단계','성공 확률',sim?'시도':'기대 시도','누적 시도',dust,soul,'강화 비용'],r.rows.map(s=>[s.i,s.p+'%',num(s.tries)+'회',num(s.cumulative)+'회',num(s.dust)+'개',s.soul?num(s.soul)+'개':'–',money(s.cost)])).replaceAll('class="active"','');
 $('output').hidden=$('detail').hidden=false;
}
$('config').oninput=setup;
$('sim').onclick=()=>execute(true);
$('avg').onclick=()=>execute(false);
setup();

'use strict';
const $=id=>document.getElementById(id);
const num=s=>s==='-'?0:Number(s.replaceAll(',',''));
function estimate(rows,start,end){
 const part=rows.slice(start,end);
 return [5,6].map(i=>Math.round(part.reduce((sum,r)=>sum+num(r[i])*100/parseFloat(r[1]),0)).toLocaleString('ko-KR'));
}
function section(d,i){
 const {name,head,rows,total,info}=d;
 const opts=rows.map(r=>'<option value="'+r[0]+'">'+r[0]+'등급</option>');
 const tr=rows.map(r=>'<tr><th scope="row">'+r[0]+'등급</th>'+r.slice(1).map((v,j)=>'<td data-label="'+head[j+1]+'">'+v+'</td>').join('')+'</tr>').join('');
 return '<section id="soul-'+i+'"><div class="bar"><h2><span>'+String(i+1).padStart(2,'0')+'</span>'+name+'</h2><button>초기화</button></div><p>'+info+'</p>'+
 '<div class="choices"><label>현재 등급<select>'+opts.slice(0,-1).join('')+'</select></label><label>목표 등급<select>'+opts.slice(1).join('')+'</select></label></div>'+
 '<div class="result" aria-live="polite"></div><table aria-label="'+name+' 등급별 정보"><thead><tr>'+head.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+tr+'</tbody><tfoot><tr><th colspan="5">1 → '+rows.length+'등급 · '+total[0]+'</th><td data-label="'+head[5]+'">'+total[1]+'</td><td data-label="'+head[6]+'">'+total[2]+'</td></tr></tfoot></table></section>';
}
$('tabs').innerHTML=SOUL.map((d,i)=>'<a href="#soul-'+i+'">'+d.tab+'</a>').join('');
$('list').innerHTML=SOUL.map(section).join('');
SOUL.forEach(({head,rows},i)=>{
 const box=$('soul-'+i),[from,to]=box.querySelectorAll('select'),result=box.querySelector('.result');
 function update(){
  const a=+from.value,b=+to.value,cost=estimate(rows,a,b);
  const avg=rows.slice(a,b).some(r=>parseFloat(r[1])<100);
  result.innerHTML='<div><small>'+a+' → '+b+'등급 효과</small><strong>'+rows[a-1][4]+' → '+rows[b-1][4]+'</strong></div>'+cost.map((v,j)=>'<div><small>'+(avg?'평균 ':'필요 ')+head[j+5]+'</small><strong>'+v+'</strong></div>').join('');
  box.querySelectorAll('tbody tr').forEach((tr,k)=>tr.className=k+1===b?'goal':k<a||k>=b?'off':'');
 }
 from.onchange=()=>{if(+from.value>=+to.value)to.value=+from.value+1;update()};
 to.onchange=()=>{if(+to.value<=+from.value)from.value=+to.value-1;update()};
 function reset(){from.value=1;to.value=rows.length;update()}
 box.querySelector('button').onclick=reset;reset();
});
$('top').onclick=()=>window.scrollTo(0,0);
window.addEventListener('scroll',()=>$('top').hidden=window.scrollY<500);

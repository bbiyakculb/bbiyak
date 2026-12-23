'use strict';
const {materials,ranges,levels}=ETA_INFO;
const $=id=>document.getElementById(id);
const icon=n=>'<img alt="" src="images/'+n.replaceAll(' ','_')+'.png">';
const overview=['레벨','필요 경험치','필요 SEED',...materials,'누적 정수'];
const detail=['레벨','경험치','SEED','부재료','경험의 정수','대미지','HP','방어력','스탯','각성'];
const pretty=s=>s.replace(/^([0-9]+)(억|개)$/,(_,n,u)=>Number(n).toLocaleString('ko-KR')+u);
function table(headers,body){
 return '<table><thead><tr>'+headers.map(h=>'<th scope="col">'+(materials.includes(h)?icon(h):'')+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function rangeRow(row,i){
 return '<tr><th scope="row"><button class="level" data-i="'+i+'">'+row[0]+'</button></th>'+row.slice(1).map((v,j)=>{
 const n=j+1;
 if(n===10)v=v.replace(/^- */,'');
 if(n>=3&&n<10&&/^\d+$/.test(v))v+='개';
 return '<td class="'+(v==='-'?'absent':n===10||n===3?'gold':'')+'" data-label="'+overview[n]+'">'+pretty(v)+'</td>';
 }).join('')+'</tr>';
}
function levelRow(row,i){
 return '<tr id="row'+i+'"><th class="level" scope="row">'+row[0]+'</th>'+row.slice(1).map((v,j)=>{
 let value=pretty(v)||'–';
 if(j===2&&v)value=v.split(' + ').map(item=>'<span class="mat">'+icon(item.replace(/ [0-9]+개$/,''))+item+'</span>').join('');
 return '<td data-label="'+detail[j+1]+'">'+value+'</td>';
 }).join('')+'</tr>';
}
function draw(index){
 const [a,b]=index<0?[1,101]:ranges[index][0].split('→').map(Number);
 $('heading').textContent=index<0?'전체 레벨':'Lv. '+a+' → '+b;
 $('steps').innerHTML=table(detail,levels.slice(a-1,b-1).map((r,k)=>levelRow(r,a+k)).join(''));
}
function show(index){
 const active=index!==null;
 $('levels').hidden=!active;$('overview').hidden=active;
 $('summary').setAttribute('aria-pressed',!active);$('detail').setAttribute('aria-pressed',active);
 $('lv').value='';
 if(active){$('interval').value=index;draw(index)}
 window.scrollTo(0,0);
}
$('ranges').innerHTML=table(overview,ranges.map(rangeRow).join(''));
$('interval').innerHTML='<option value="-1">전체 레벨</option>'+ranges.map((r,i)=>'<option value="'+i+'">'+r[0]+'</option>').join('');
$('interval').onchange=e=>{draw(Number(e.target.value));$('lv').value=''};
$('ranges').onclick=e=>{const b=e.target.closest('button');if(b)show(+b.dataset.i)};
$('summary').onclick=()=>show(null);
$('detail').onclick=()=>show(-1);
$('find').onsubmit=e=>{
 e.preventDefault();const n=Number($('lv').value);if(!Number.isInteger(n)||n<1||n>100)return;
 $('interval').value=-1;draw(-1);const row=$('row'+n);row.classList.add('focus');row.scrollIntoView({block:'center'});
};
$('top').onclick=()=>window.scrollTo(0,0);
window.addEventListener('scroll',()=>$('top').hidden=window.scrollY>450);

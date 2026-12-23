'use strict';
const names=['STAB','HACK','INT','DEF','MR','DEX','AGI'],res=['HP','MP','SP'];
const gain=[[7,1,8],[15,2,4],[1,20,2],[135,0,3],[2,20,6],[5,3,30],[8,2,10]];
const skills=Object.fromEntries(Object.keys(G).map(x=>[x,x.match(/[A-Z]+/g).slice(-2).map(k=>names.indexOf(k))]));
const income=l=>l<7?2:l<23?3:l<49?4:l<81?5:l<130?6:l<176?7:l<236?8:l<266?9:l<291?12:15;
function init(c,t,x){
 const a=DB[c].t[t];
 return {c,t,x,l:1,p:0,b:0,f:0,v:a.slice(3).map(q=>q[0]),cost:a.slice(3).map(q=>q[1]),r:a.slice(0,3).flatMap(q=>[q[0],q[0]]),paid:Array(7).fill(0)};
}
const tier=(s,i)=>Math.floor((s.v[i]+Math.floor(s.l/5))/25);
const need=(s,i)=>s.cost[i]+tier(s,i);
const next=(s,i)=>(tier(s,i)+1)*25-Math.floor(s.l/5);
function buy(s,i){
 const n=need(s,i);
 if(s.p<n||s.v[i]>=310)return false;
 s.p-=n;s.v[i]++;s.paid[i]++;
 for(let j=0;j<6;j++)s.r[j]+=gain[i][j>>1];
 return true;
}
function level(s,rate,random,roll=Math.random()){
 if(s.l>=310)return;
 s.p+=income(++s.l);s.paid=Array(7).fill(0);
 const [m,a]=skills[s.x];
 s.v[m]=Math.min(310,s.v[m]+1);
 let bonus=random?roll*100<rate:(s.f+=rate)>=100;
 if(bonus){if(!random)s.f-=100;s.b++;s.v[a]=Math.min(310,s.v[a]+1)}
 for(let j=0;j<6;j++)s.r[j]+=G[s.x][j];
}
const snap=s=>({...s,v:s.v.slice(),r:s.r.slice(),paid:s.paid.slice()});
function optimize(c,target,priority,rate,random){
 const xs=DB[c].x;let best=null;
 // Compare paths with the same bonus rolls, including both orders of each pair.
 const rolls=Array.from({length:309},()=>Math.random());
 const pairs=xs.map(x=>[x,x,309]);
 for(let x of xs)for(let y of xs)if(x!==y){
  const cuts=new Set([20,50,80,110,140,155,170,200,230,260,290]);
  for(let i of skills[x])for(let d of [1,100/rate])cuts.add(Math.round((target[i]-2)*d));
  for(let i of skills[y])cuts.add(311-target[i]);
  for(let cut of cuts)if(cut>0&&cut<309)pairs.push([x,y,cut]);
 }
 function run(t,x,y,cut,strategy,record){
  let s=init(c,t,x),path=[],left=target.map((n,i)=>n-s.v[i]);
  for(let j=0;j<309;j++){
   let [m,a]=skills[j<cut?x:y];left[m]--;
   if(random?rolls[j]*100<rate:((j*rate)%100+rate>=100))left[a]--;
  }
  for(let j=0;j<309;j++){
   s.x=j<cut?x:y;
   if(record)path.push(snap(s));
   level(s,rate,random,rolls[j]);
   while(s.p){
    let pick=-1,max=-Infinity;
    for(let i=0;i<7;i++)if(left[i]>0&&s.v[i]<310){
     let imminent=skills[s.x].includes(i);
     let rank=strategy===0?(imminent?500:0)+left[i]-need(s,i)*12:strategy===1?left[i]-need(s,i)*24:-need(s,i)*1000+left[i];
     if(rank>max){max=rank;pick=i}
    }
    if(pick<0||!buy(s,pick))break;
    left[pick]--;
   }
   if(left.every(n=>n<=0)){
    if(priority<0){
     while(s.p){
      let k=-1,ratio=0;
      for(let i=0;i<7;i++)if(s.v[i]<310&&gain[i][-priority-1]/need(s,i)>ratio){ratio=gain[i][-priority-1]/need(s,i);k=i}
      if(k<0||!buy(s,k))break;
     }
    }else while(buy(s,priority)){}
    if(priority>=0&&s.v[priority]>=310)while(buy(s,3)){}
   }
  }
  if(left.every(n=>n<=0))while(buy(s,3)){}
  if(record)return [...path,s];
  let miss=target.reduce((a,n,i)=>a+Math.max(0,n-s.v[i]),0);
  let score=-miss*1e9+(priority<0?s.r[-2*priority-2]+s.r[-2*priority-1]:s.v[priority]*1000)+s.v[3]*.01+s.p*.0001;
  if(!best||score>best.score)best={score,args:[t,x,y,cut,strategy]};
 }
 for(let t of Object.keys(DB[c].t))for(let [x,y,n] of pairs)for(let strategy=0;strategy<3;strategy++)run(t,x,y,n,strategy,false);
 let [t,x,y,n]=best.args;
 if(x!==y)for(let k=Math.max(1,n-14);k<=Math.min(308,n+14);k++)for(let st=0;st<3;st++)run(t,x,y,k,st,false);
 return run(...best.args,true);
}
const $=id=>document.getElementById(id);
const options=(id,list)=>$(id).replaceChildren(...list.map(v=>new Option(v,v)));
options('char',Object.keys(DB));options('priority',[...res,...names]);
$('targets').innerHTML=names.map((n,i)=>'<label>'+n+'<input type="number" min="0" max="310" inputmode="numeric" id="goal'+i+'" value="'+(i>=5?310:0)+'"><span id="actual'+i+'"></span></label>').join('');
const goals=()=>names.map((n,i)=>Math.min(310,Math.max(0,Math.floor(+$('goal'+i).value||0))));
let path=[],undo=[],s;
function restore(p){path=p;s=path.at(-1);render()}
function save(){undo.push([...path.slice(0,-1),snap(s)]);if(undo.length>100)undo.shift();$('message').textContent=''}
function reset(change){
 if(s)save();
 const c=$('char').value,d=DB[c];
 if(change){options('type',Object.keys(d.t));options('skill',d.x)}
 restore([init(c,$('type').value,$('skill').value)]);
}
const short=x=>x.split(/\s{2,}/)[0];
function render(){
 if($('char').value!==s.c){$('char').value=s.c;options('type',Object.keys(DB[s.c].t));options('skill',DB[s.c].x)}
 $('type').value=s.t;$('skill').value=s.x;
 $('face').src='images/'+s.c+'.png';$('typePic').src='images/'+IC[s.c][0][$('type').selectedIndex];$('skillPic').src='images/'+IC[s.c][1][$('skill').selectedIndex];
 $('level').textContent='Lv.'+s.l+'  '+s.c+' · '+s.t;
 $('points').textContent='남은 포인트 '+s.p;
 $('metrics').innerHTML=res.map((n,i)=>'<div><b class="gold">'+n+'</b>'+s.r.slice(i*2,i*2+2).map(v=>v.toLocaleString('ko-KR')).join(' ~ ')+'</div>').join('');
 $('bonus').textContent='보정 '+s.b+' / '+(s.l-1)+'회 · 실제 '+Math.round(s.b*100/Math.max(1,s.l-1))+'%';
 const [m,a]=skills[s.x];
 $('stats').innerHTML='<div class="row muted"><span>스탯</span><span>현재</span><span>필요 P</span><span>임계점</span><span></span><span></span></div>'+names.map((n,i)=>'<div class="row"><b>'+n+(m===i?'<i class="gold">메인</i>':a===i?'<i class="good">보조</i>':'')+'</b><strong>'+s.v[i]+'</strong><span>'+need(s,i)+'</span><span class="muted">'+next(s,i)+'</span><button aria-label="'+n+' 추가" data-buy="'+i+'" '+(s.p<need(s,i)||s.v[i]>=310?'disabled':'')+'>+1</button><button aria-label="'+n+' 자동" data-auto="'+i+'" '+(s.v[i]>=310||(s.l===310&&s.p<need(s,i))?'disabled':'')+'>자동</button></div>').join('');
 for(let id of ['up','fast','end'])$(id).disabled=s.l===310;
 $('down').disabled=s.l===1;$('undo').disabled=!undo.length;
 compare();
 let lines=[s.c+' · '+s.t],prev='';
 for(let u of path){
  let buys=u.paid.map((v,i)=>v?names[i]+' +'+v+' → '+u.v[i]:'').filter(Boolean);
  if(buys.length)lines.push('[ Lv.'+u.l+' ] '+buys.join(', ')+'  (잔여 '+u.p+'P)');
  if(prev!==u.x){lines.push('[ Lv.'+u.l+' ] '+short(u.x)+' 선택');prev=u.x}
 }
 lines.push('Lv.'+s.l+' · 보정 '+s.b+'회 · 잔여 '+s.p+'P',names.map((n,i)=>n+' '+s.v[i]).join(' / '));
 $('log').textContent=lines.join('\n');$('log').scrollTop=$('log').scrollHeight;
}
function compare(){goals().forEach((n,i)=>{let e=$('actual'+i);e.className=!n?'muted':n>s.v[i]?'bad':'good';e.textContent=s.v[i]+(n>s.v[i]?' (-'+(n-s.v[i])+')':'')})}
function advance(){
 s=snap(s);level(s,+$('rate').value,$('mode').selectedIndex);path.push(s);
}
$('char').onchange=()=>reset(true);$('type').onchange=$('reset').onclick=()=>reset(false);
$('skill').onchange=()=>{save();s.x=$('skill').value;render()};
$('targets').oninput=()=>{compare();$('message').textContent=''};
$('targets').onchange=()=>goals().forEach((n,i)=>$('goal'+i).value=n);
$('undo').onclick=()=>{if(undo.length){$('message').textContent='';restore(undo.pop())}};
$('down').onclick=()=>{save();restore(path.slice(0,-1))};
for(let [id,n] of Object.entries({up:1,fast:10,end:310}))$(id).onclick=()=>{save();for(let j=0;j<n&&s.l<310;j++)advance();render()};
$('stats').onclick=e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 save();
 if(b.dataset.buy!=null)buy(s,+b.dataset.buy);
 else{
  const i=+b.dataset.auto;
  while(s.v[i]<310){
   let price=need(s,i);
   if(buy(s,i)){if(need(s,i)>price)break}
   else if(s.l<310)advance();else break;
  }
 }
 render()
};
$('start').onclick=()=>{
 const target=goals(),p=$('priority').selectedIndex;
 $('message').textContent='타입과 계열 조합을 비교하고 있어요…';$('start').disabled=true;
 setTimeout(()=>{
 try{
 const result=optimize(s.c,target,p<3?-1-p:p-3,+$('rate').value,$('mode').selectedIndex);
 save();restore(result);
 $('message').textContent=(target.every((n,i)=>s.v[i]>=n)?'목표 달성':'목표 일부 미달')+' · '+s.t+' · '+[...new Set(path.map(u=>short(u.x)))].join(' → ');
 }catch(err){$('message').textContent='계산에 실패했습니다. 입력값을 확인해 주세요.';console.error(err)}
 finally{$('start').disabled=false}
 },30)
};
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('log').textContent);$('copy').textContent='복사 완료'}
 catch{let range=document.createRange();range.selectNodeContents($('log'));let sel=getSelection();sel.removeAllRanges();sel.addRange(range);$('copy').textContent=document.execCommand('copy')?'복사 완료':'선택한 글 복사'}
 setTimeout(()=>$('copy').textContent='로그 복사',1800)
};
reset(true);

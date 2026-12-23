const stage=i=>Math.floor(i/5)+'진 '+i%5+'강';
function steps({start,end,hard,sub,elso,sale}){
 const rates=hard?[100,70,50,20,10,7,5,2,1]:[100,80,60,35,25,20,15,8,5];
 const list=[];
 for(let i=start+1;i<=end;i++){
  const tier=i<=5?i-1:i<10?5:i<15?6:i<20?7:8;
  const p=rates[tier]/100;
  const dust=(i<15?i:i+5)*(sub?5:10);
  const gem=i<15?0:sub?2:5;
  const fee=((i<15?360:600)+40*i)*(elso?1.5:1)*(sub?.5:1)*(sale?.8:1);
  list.push({i,p,dust,gem,fee,log:Math.log1p(-p)});
 }
 return list;
}
function draw(s){return s.p===1?1:1+Math.floor(Math.log1p(-Math.random())/s.log)}
function sum(rows){
 const total={};
 for(const k of ['tries','dust','gem','fee','box','seed'])total[k]=rows.reduce((a,r)=>a+r[k],0);
 return total;
}
function run(list,c,random){
 const rows=list.map(s=>{
  const tries=random?draw(s):1/s.p;
  const dust=Math.round(s.dust*tries),gem=Math.round(s.gem*tries),fee=Math.round(s.fee*tries);
  const box=dust*c.price;
  return {...s,tries,dust,gem,fee,box,seed:box+(c.elso?0:fee)};
 });
 return {...sum(rows),rows};
}
function rank(list,c,actual){
 let less=0;
 const costs=list.map(s=>s.fee+(c.elso?0:s.dust*c.price));
 const score=c.elso?actual.fee:actual.seed;
 const values=[score];
 for(let n=0;n<9999;n++){
  let cost=0;
  for(let j=0;j<6;j++)for(let i=0;i<list.length;i++)cost+=draw(list[i])*costs[i];
  values.push(cost);
  if(cost<score-Math.max(1e-6,score*1e-13))less++;
 }
 const mean=values.reduce((a,b)=>a+b,0)/values.length;
 const radius=Math.max(mean-Math.min(...values),Math.max(...values)-mean);
 const bins=Array(41).fill(0);
 const index=v=>radius<1e-6?20:Math.max(0,Math.min(40,Math.round(20+20*(v-mean)/radius)));
 for(const v of values)bins[index(v)]++;
 return {place:less+1,mean,score,bins,selected:index(score),tied:radius<1e-6};
}

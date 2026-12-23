const rewards=[0,2,4,6,8,10,15,22,26,34,46,5,8,18,36,50,59,71,86,103,123];
const stage=i=>i<=10?'신조 '+i+'단계':'루나 '+(i-10)+'단계';
function rate(i,d){
 if(d<i)return d===i-1||i===3?10:0;
 return 20+2*Math.max(0,d-i-2);
}
function steps(c){
 const rows=[];
 for(let i=c.start+1;i<=c.end;i++){
  const base=rate(i,c.d);
  if(!base)break;
  const luna=i>10, j=luna?i-10:i;
  const p=(base+(luna?c.rate:0))/100,q=luna?c.bonus/100:0;
  const need=(c.brace?[110,80,20,30,20,20,20,20,40,40]:[140,100,25,35,25,25,25,25,50,50])[i-1]??(c.brace?40:50);
  const unit=[5,5,7,10,12,14,16,17,18,19,9,11,12,14,15,18,21,24,27,30][i-1];
  const fee=[800,900,1500,1500,1600,1650,1700,1750,1800,1850,2000,2200,2200,2200,2200,2250,2300,2350,2400,2450][i-1]*(c.elso?1.5:1);
  const evo=(i<3?0:i<=11?8+2*i:6+2*j)*(c.elso?1500:1000);
  const essence=i===11?54:i<=10&&i>=3?i*(i-1)/2:0;
  const stone=luna?j*(j-1)/2:0;
  let prev=0,avg=1;
  for(let k=2;k<=need;k++)[prev,avg]=[avg,1+(1-q)*avg+q*prev];
  rows.push({i,p,q,need,avg,fee,evo,essence,stone,unit,log:Math.log1p(-p)});
 }
 return rows;
}
function attempts(s,sim){
 if(!sim)return [s.avg/s.p,s.need-s.avg];
 let count=0,bonus=0;
 for(let left=s.need;left>0;){
  count+=1+Math.floor(Math.log1p(-Math.random())/s.log);
  left--;
  if(left&&s.q&&Math.random()<s.q){left--;bonus++}
 }
 return [count,bonus];
}
function run(list,sim){
 const t={count:0,bonus:0,dust:0,essence:0,shard:0,stone:0,fee:0,evo:0,total:0};
 const rows=list.map(s=>{
  const [count,bonus]=attempts(s,sim);
  const fee=count*s.fee,qty=count*s.unit;
  const row={i:s.i,p:s.p,count,bonus,dust:s.i<=10?qty:0,essence:s.essence,shard:s.i>10?qty:0,stone:s.stone,fee,evo:s.evo,total:fee+s.evo};
  for(const k in t)t[k]+=row[k];
  return row;
 });
 return {...t,rows};
}
function rank(list,score){
 const values=[score];
 let less=0;
 for(let n=1;n<10000;n++){
  let cost=0;
  for(const s of list)cost+=attempts(s,true)[0]*s.fee+s.evo;
  values.push(cost);
  if(cost<score)less++;
 }
 const mean=values.reduce((a,b)=>a+b,0)/values.length;
 const radius=Math.max(mean-Math.min(...values),Math.max(...values)-mean);
 const bins=Array(41).fill(0);
 const index=v=>radius?Math.round(20+(v-mean)/radius*20):20;
 for(const value of values)bins[index(value)]++;
 return {place:less+1,mean,score,bins,selected:index(score),tied:!radius};
}

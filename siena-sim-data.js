// 시작 단계, 성공률(%), 힌덴의 가루, 장인의 혼, 시드(만), 엘소
const rates=[
 [1,80,12,0,11000,16500],
 [2,60,14,0,12100,18150],
 [3,40,16,0,13310,19965],
 [4,20,19,0,14641,21961],
 [5,10,26,0,17569.2,26353],
 [6,3,36,0,21083.04,31623],
 [7,2,50,1,25299.648,37950],
 [8,1,70,2,30359.578,45518],
 [9,0.5,119,3,45539.366,68306]
].map(([i,p,dust,soul,seed,elso])=>({i,p,dust,soul,seed,elso,log:Math.log1p(-p/100)}));
function draw(s){
 return 1+Math.floor(Math.log1p(-Math.random())/s.log);
}
function run(list,currency,sim){
 const t={tries:0,dust:0,soul:0,cost:0};
 const rows=list.map(s=>{
  const tries=sim?draw(s):100/s.p;
  const row={tries,dust:tries*s.dust,soul:tries*s.soul,cost:tries*s[currency]};
  for(const k in t)t[k]+=row[k];
  return {...row,i:s.i,p:s.p,cumulative:t.tries};
 });
 return {...t,rows};
}
function rank(list,currency,score){
 const values=[score];
 let less=0;
 for(let n=1;n<10000;n++){
  let v=0;
  for(const s of list)v+=draw(s)*s[currency];
  if(v<score-1e-7)less++;
  values.push(v);
 }
 const mean=values.reduce((a,b)=>a+b,0)/values.length;
 const bins=Array(41).fill(0);
 const low=Math.min(...values),high=Math.max(...values);
 const index=v=>v===mean?20:Math.max(0,Math.min(40,Math.round(20+20*(v-mean)/(v<mean?mean-low:high-mean))));
 for(const v of values)bins[index(v)]++;
 return {place:less+1,mean,score,bins,selected:index(score),tied:low===high};
}

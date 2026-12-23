const materials=['경험의 정수','루이나 라피스','루이나 젬마','제네로 젬마','에오니스 라피스','레이티아의 시든 꽃','설계자의 반지'];
// 획득처, 루이나 라피스, 루이나 젬마, 제네로 젬마, 하루 TP
const sources=[
 ['에타의 의지',10,2,2,0],
 ['에타의 의지 레벨업 상자',10,2,2,0],
 ['골고다의 협곡',0,2,2,0],
 ['의뢰서',10,2,2,1000],
 ['의뢰서 TP 교환',10,2,2,1000]
];
function requirements(level){
 const essence=level<=20?100:level<=40?125:level<=60?175:level<=70?250:level<=80?300:500;
 return [essence,level>=5&&level<=20?60:0,level>=21&&level<=40?25:0,
 level<41?0:level<=80?30:40,({20:1,40:3,60:3,80:3,90:5})[level]||0,
 level>=81?40:0,level===90?1:0];
}
function calculate(start,end,selected){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end>100||start>=end)return null;
 const total=materials.map(()=>0),daily=[0,0,0,0,0],parts=[],missing=[];
 for(let i=start;i<end;i++)requirements(i).forEach((n,k)=>total[k]+=n);
 for(const s of selected)for(let k=1;k<=4;k++)daily[k]+=sources[s][k];
 let days=0;
 for(let k=1;k<=3;k++){
  if(!total[k])continue;
  if(!daily[k]){missing.push(materials[k]);continue}
  const d=Math.ceil(total[k]/daily[k]);
  days+=d;
  parts.push({k,from:Math.max(start,[0,5,21,41][k]),to:Math.min(end-1,[0,20,40,99][k]),qty:total[k],rate:daily[k],days:d});
 }
 return {total,parts,missing,days,tp:daily[4]*days,perDay:daily[4]};
}

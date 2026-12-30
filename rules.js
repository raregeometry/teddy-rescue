'use strict';
// Each pattern gives seconds from the start of a group, time left and sew time.
// The timing tightens across the three waves. The last group ends on a triple.
const patterns=[
 [[0,6.7,.88],[3.85,6,.83],[6.25,5.4,.75],[9.7,5.6,.88],[13,5.9,.9],[14.55,4.6,.74]],
 [[0,5.6,.94],[.4,3.9,.75],[3.4,5,.91],[5.25,4.8,.88],[7.62,5.65,.86],[8.52,3.95,.72]],
 [[0,5.35,.89],[.31,3.8,.72],[3.1,4.55,.86],[4.4,4.18,.79],[6.74,5.97,.87],[7.02,3.65,.66],[7.62,4.85,.8]]
];
// An easy first rescue, then longer groups leading up to the full round.
const lengths=[[2,2,4],[3,5,7],[6,6,14],[6,12,21],[12,18,28],[12,24,35]];
function waveLengths(level){return lengths[Math.min(level,lengths.length-1)]}
function seededPlan(seed,level=0){
 let state=seed>>>0;
 const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const counts=waveLengths(level);
 const training=level===0,slack=[2,1.45,1,.65,.3][level]||0;
 const plan=[[[0,0,level?6.4:Infinity,training?.63:.84,0]]];
 // Later patients arrive faster, with shorter deadlines. The asymptote
 // keeps the final bursts playable even on long streaks.
 const late=Math.max(0,level-5);
 const speed=.915+.085*Math.exp(-late*.36),deadline=.69+.31*Math.exp(-late*.26);
 for(let w=0;w<3;w++){
  const rows=[],last=Array(7).fill(-10);
  for(let k=0;rows.length<counts[w];k++){
   const start=k*[18.35,11.86,11.7][w],pool=[0,1,2,3,4,5,6];
   const linked=w===1||w===2&&k%2===1;
   // Each live pair has its own identity. A later opening cannot inherit it.
   const pairs=[[4,5],[3,6],[1,6],[2,5],[1,4],[2,3]].filter(([a,b])=>maxLast(a,b)+.15<start*speed);
   function maxLast(a,b){return Math.max(last[a],last[b])}
   const link=linked?(pairs[Math.floor(rng()*pairs.length)]||[]):[];
   if(!seed&&w===1&&k===0)link.splice(0,2,4,5);
   for(let j=0;j<patterns[w].length&&rows.length<counts[w];j++){
    const [offset,limit,cost]=patterns[w][j];
    const at=(start+offset+(j>1&&seed?rng()*.105:0))*speed;
    const valid=pool.filter(id=>last[id]+.15<at);
    let id=link[j]??valid[Math.floor(rng()*valid.length)];
    if(!seed&&!k&&!w)id=[3,2,6,1,5,4][j];
    const span=limit*deadline+slack;
    last[id]=at+span;pool.splice(pool.indexOf(id),1);
    rows.push([at,id,span,cost*(training?.73:level===1?.88:1),link[j]!==undefined?k+1:0])
   }
  }
  plan.push(rows)
 }
 return plan
}
const waves=seededPlan(0);
class Sewing {
 constructor(emit=()=>{},seed=0,level=0){
  this.seed=seed;this.level=level;this.plan=seededPlan(seed,level);this.total=this.plan.flat().length;
  this.emit=emit;this.wave=0;this.clock=0;this.elapsed=0;this.spawned=0;this.hp=3;this.tension=0;this.locked=false;
  this.active=[];this.sealed=new Set();this.damaged=new Set();this.repairs=0;this.pending=0;this.result='';this.flow=false;this.locks=0;
  this.spawn();
 }
 spawn(){
  const plan=this.plan[this.wave];
  while(this.spawned<plan.length&&plan[this.spawned][0]<=this.clock){
   let [,id,time,cost,link]=plan[this.spawned++];
   this.sealed.delete(id);this.damaged.delete(id);
   this.active.push({link,id,time,left:time,cost,fill:0,age:0});
   this.emit('pop',id)
  }
 }
 pair(){
  const a=this.active.find(c=>c.link);
  const b=a&&this.active.find(c=>c!==a&&c.link===a.link);
  return b?[a,b]:null
 }
 step(dt,held,id){
  if(this.result)return;
  this.elapsed+=dt;this.clock+=dt;
  this.flow=false;
  if(this.pending){
   this.tension=Math.max(0,this.tension-dt*54);
   this.pending=Math.max(0,this.pending-dt);
   if(!this.pending){this.wave++;this.clock=this.spawned=0;this.locked=false;this.tension=0;this.emit('wave');this.spawn()}
   return;
  }
  this.spawn();
  let aimed=this.active.find(c=>c.id===id);
  // Close the stitch when the seam closes, even with the button still down.
  // Continue accepting pointer motion so a drag can start the next stitch.
  this.flow=held&&!this.locked&&!!aimed;
  if(this.flow){
   this.tension=Math.min(100,this.tension+dt*43);
   aimed.fill+=dt/aimed.cost;
   if(this.tension>=100){this.locked=true;this.locks++;this.emit('lock')}
  }else{
   this.tension=Math.max(0,this.tension-dt*(this.locked?37:58));
   if(!this.tension)this.locked=false;
  }
  for(let c of [...this.active]){
   c.age+=dt;c.left-=dt;
   if(c.fill>=.99999){
    this.repairs++;this.sealed.add(c.id);this.emit('seal',c.id);
    let other=this.pair()?.find(p=>p!==c);
    if(other&&other.left>0&&other.fill<.90&&c.link===other.link){
     other.fill=Math.min(.90,other.fill+.45);
     this.emit('share',other.id)
    }
   }else if(c.left<=0){
    this.hp--;this.damaged.add(c.id);this.emit('miss',c.id);
   }else continue;
   if(c===aimed)this.flow=false;
   this.active.splice(this.active.indexOf(c),1);
   if(!this.hp){this.result='loss';this.emit('loss');return}
  }
  if(!this.active.length&&this.spawned===this.plan[this.wave].length){
   if(this.wave===waves.length-1){this.result='win';this.emit('win')}
   else{this.pending=this.level===0?1.05:this.wave===0?2.25:1.8;this.emit('clear')}
  }
 }
}
if(typeof module!=='undefined')module.exports={Sewing,waves,seededPlan,lengths};
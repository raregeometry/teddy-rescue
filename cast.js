'use strict';
// Costume numbers pick a character and a fabric set, independently of difficulty.
const cast=[
 // fur, bow, contrasting panels, accent
 [0xd07b27,0xff2620,0xa54421,0xffca38],
 [0xfff2dd,0x08c8bc,0x343043,0xffb21e],
 [0xff81a6,0xce174e,0xb62b4d,0xffba12],
 [0x5dabe5,0xff4434,0x23457f,0xffb829],
 [0x85d85a,0xffbd16,0x218e59,0xff8557],
 [0xb29aee,0x65329f,0x533298,0xffc534]
];
const danceNames=['Happy kicks','Disco paws','Sugar spin','Sailor shuffle','Froggy hops','Sleepy robot'];
// Shuffle each set once, including the next bear when it walks on early.
// A separate stream keeps the seam schedule independent of the cast.
function bearOrder(seed,lastStarter=-1){
 const rng=randomStream(seed^0x6a09e667),order=[];
 return level=>{
  while(order.length<=level){
   const base=order.length,group=cast.map((_,id)=>base+id);
   for(let i=group.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [group[i],group[j]]=[group[j],group[i]]
   }
   const previous=base?costume(order[base-1]):null;
   const allowed=n=>previous
    ? costume(n).id!==previous.id&&costume(n).dance!==previous.dance
    : n!==lastStarter;
   if(!allowed(group[0])){
    const options=group.filter(allowed);
    const j=group.indexOf(options[Math.floor(rng()*options.length)]);
    [group[0],group[j]]=[group[j],group[0]]
   }
   order.push(...group)
  }
  return order[level]
 }
}
function costume(number){
 const id=number%cast.length,lap=Math.floor(number/cast.length);
 let [fur,bow,trim,accent]=cast[id];
 if(lap){
  const next=cast[(id+1+(lap-1)%5)%cast.length];
  fur=next[0];bow=cast[(id+lap+2)%cast.length][1];
  if(id!==1)trim=next[2];
  accent=cast[(id+lap)%cast.length][3];
  // Keep finding new fabrics on long streaks, even when hats come back.
  if(lap>1){
   const hue=number*.61803398875%1;
   function dye(h,low,high){
    return [0,4,2].map(k=>low+(high-low)*clamp01(abs((6*h+k)%6-3)-1))
   }
   fur=dye(hue,.38,.97);bow=dye(hue+.43,.08,.94);
   if(id!==1)trim=dye(hue+.055,.12,.58)
  }
 }
 return {id,fur,bow,trim,accent,dance:(id+lap*2)%danceNames.length}
}

// Build small pieces of felt on the head joint. The last three vertex
// channels specify an RGB swatch in place of a mesh UV and part index.
function headwear({id,trim,bow,accent}){
 const out=[],cream=0xfff3d5,ink=0x241932;
 function surface(origin,angle,rows,col,segments=24){
  const [r,g,b]=rgb(col),ring=[];
  function vertex(i,j){
   const [y,rx,rz,dx=0]=rows[i],a=TAU*j/segments;
   const prev=rows[max(0,i-1)],next=rows[min(rows.length-1,i+1)];
   const dy=next[0]-prev[0],dr=next[1]-prev[1];
   const p=rotate([dx+rx*cos(a),y,rz*sin(a)],0,0,angle);
   const n=rotate(unit([dy*cos(a),-dr,dy*rx/rz*sin(a)]),0,0,angle);
   return [...add(origin,p),...n,r,g,8+b]
  }
  for(let i=0;i<rows.length;i++){
   const row=[];
   for(let j=0;j<=segments;j++){
    row.push(vertex(i,j));
    if(i&&j)out.push(...ring[j-1],...row[j-1],...row[j],...row[j],...ring[j],...ring[j-1])
   }
   ring.splice(0,ring.length,...row)
  }
 }
 function ball(x,y,z,w,h,d,col,a=0){
  const rows=[];
  for(let i=0;i<=10;i++){
   const u=PI*(i/10-.5);
   rows.push([h*sin(u),w*cos(u),d*cos(u)])
  }
  surface([x,y,z],a,rows,col,18)
 }
 function band(o,a,lo,hi,w,d,col,flare=0){
  surface(o,a,[[lo,.001,.001],[lo,w*.97,d*.97],[lo+.004,w,d],
   [hi-.004,w+flare,d+flare],[hi,w*.97+flare,d*.97+flare],[hi,.001,.001]],col)
 }
 if(id===1){
  const o=[-.014,.453,-.035],a=.18;
  ball(...o,.143,.023,.129,ink,a);
  band(o,a,0,.105,.089,.085,trim,.011);
  band(o,a,.011,.044,.096,.091,bow,.003);
  ball(-.054,.476,.055,.022,.021,.01,accent);
  ball(-.06,.482,.064,.006,.006,.004,cream)
 }
 if(id===2){
  // Daisies have separate padded petals and a raised gold center.
  function flower(x,y,z,r){
   for(let i=0;i<7;i++){
    const a=i*TAU/7;
    ball(x+r*.60*sin(a),y+r*.60*cos(a),z,r*.31,r*.51,r*.22,cream,-a)
   }
   ball(x,y,z+r*.16,r*.44,r*.44,r*.31,accent)
  }
  ball(-.029,.472,.015,.054,.019,.016,0x4eae58,-.6);
  ball(.072,.458,.009,.049,.022,.013,0x247f51,.74);
  flower(.013,.462,.042,.055);
  flower(.078,.45,.037,.032)
 }
 if(id===3){
  const o=[0,.427,-.019],a=-.085;
  ball(.006,.487,-.02,.132,.059,.132,cream,a);
  band(o,a,0,.072,.114,.12,cream,.023);
  band(o,a,.008,.043,.121,.126,trim,.011);
  // Gold anchor sewn into the hatband.
  ball(.002,.473,.114,.014,.014,.007,accent);
  ball(.002,.473,.12,.006,.006,.004,trim);
  ball(.002,.45,.117,.005,.019,.006,accent);
  for(let s of [-1,1])ball(.002+s*.012,.439,.117,.017,.005,.007,accent,.55*s)
 }
 if(id===4){
  ball(0,.442,-.035,.166,.067,.14,trim);
  ball(0,.418,.038,.169,.019,.103,0x94e244);
  for(let s of [-1,1]){
   const x=.076*s;
   ball(x,.5,.017,.064,.066,.052,trim);
   ball(x,.505,.053,.048,.049,.026,cream);
   ball(x-.008*s,.503,.073,.027,.032,.012,ink);
   ball(x-.009*s-.008,.514,.085,.009,.01,.004,cream);
   ball(s*.033,.455,.101,.007,.009,.006,ink)
  }
 }
 if(id===5){
  surface([0,.423,-.04],-.035,[[0,.15,.141],[.03,.148,.14],[.07,.116,.109,.013],
   [.101,.08,.079,.044],[.121,.048,.043,.095],[.118,.024,.023,.135],[.091,.003,.003,.173]],trim);
  ball(0,.43,-.03,.17,.035,.156,cream,-.03);
  ball(.179,.505,-.037,.05,.052,.049,cream);
  for(let [x,y,z,r] of [[-.048,.483,.06,.011],[.05,.502,.06,.009],[.1,.526,.011,.007],[.008,.47,.083,.007]])
   ball(x,y,z,r,r,.006,accent)
 }
 return new Float32Array(out)
}
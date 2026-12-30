'use strict';
// FBX groups: trunk, head, left and right sleeves, feet, bow.
// The felt is z = -0.32 in bench space. Look along it from the foot of the table.
const floorZ=-.32, tilt=.38, focal=4.1;
function cameraPoint(p){
 const k=focal/(focal-p[2]);
 return [p[0]*k,p[1]*k,p[2]]
}
function benchPoint(x,y,z){return cameraPoint(rotate([x,y,z],-tilt))}
// All the routines share the sit-up, take-off, last bow and walk.
// One beat per toy drum hit. Angles are offsets from the standing pose.
function choreography(index,b,d){
 const wave=sin(b),side=sin(b*.5),bounce=wave**2,rock=d*wave;
 const move={
  rock,hop:rock**2,yaw:.26*rock,roll:.116*rock,pitch:0,nod:0,
  head:-.31*rock,squish:0,slide:0,
  lift:s=>.63*d+.88*s*rock,swing:()=>-.26*d,
  kick:s=>max(0,rock*s),spread:0
 };
 if(!d||!index)return move;
 if(index===1){
  // Two big disco points to either side, with a double hip bump.
  const point=d*Math.tanh(3*side),pump=.5-.5*cos(2*b);
  move.rock=-.77*point;move.yaw=.3*point;move.roll=-.21*point;
  move.hop=.23*d*bounce;move.head=.30*point;move.nod=.15*d*cos(2*b);
  move.lift=s=>.05*d+(d+s*point)*(.69+.215*pump);
  move.swing=s=>-.67*(d-s*point)*.5;
  move.kick=s=>.47*bounce*max(0,-s*point);
 }else if(index===2){
  // Two complete pirouettes in opposite directions, then a dizzy wobble.
  const spin=ease((b/PI-.2)/3.45)-ease((b/PI-4.1)/3.5);
  const wobble=ease((b/PI-7.4)/.8)*sin(2*b)*d;
  move.rock=.45*side*d;move.yaw=TAU*spin+.24*wobble;
  move.hop=.48*d*bounce;move.head=-.23*side*d+.32*wobble;
  move.roll=.08*d*side-.21*wobble;
  move.lift=s=>d*(.84+.33*side*s+.17*cos(b));
  move.swing=()=>-.08*d;
  move.kick=s=>max(0,s*side)*.87*d;
 }else if(index===3){
  // A four-step sideways shuffle. Stiff little flippers paddle in reverse.
  const shuffle=sin(b*.5)*d;
  move.slide=.16*shuffle;move.rock=.52*rock;move.yaw=-.48*shuffle;
  move.roll=-.24*rock;move.pitch=.19*d;move.head=.32*rock;
  move.hop=.46*bounce*d;move.nod=.2*d*cos(2*b);
  move.lift=s=>.39*d+.18*rock*s;
  move.swing=s=>1.03*s*rock-.16*d;
  move.kick=s=>max(0,-s*rock)*1.12;
 }else if(index===4){
  // Crouch into a broad spring, with both knees turned out on landing.
  const air=max(0,side)**.75*d,land=max(0,-side)*d;
  move.rock=.43*rock;move.hop=1.72*air*(1-.43*ease((b/PI-8.5)/.85));
  move.squish=.21*land+.06*air;move.spread=.46*land+.19*air;
  move.pitch=.19*land;move.nod=-.32*air+.17*land;move.yaw=.26*d*sin(b*.25);
  move.head=.19*rock;move.roll=-.1*rock;
  move.lift=()=>.28*d+1.06*air;
  move.swing=()=>-.76*land;
  move.kick=()=>.62*air;
 }else if(index===5){
  // Clockwork stops, delayed head ticks and a pair of popping shoulders.
  const tick=q=>Math.tanh(5*sin(q))*d,click=tick(b*.5),pop=tick(b-.55);
  move.rock=.64*click;move.yaw=-.43*click;move.roll=.16*pop;
  move.head=-.42*tick(b-.99);move.nod=.18*click;move.hop=.08*d*bounce;
  move.lift=s=>.73*d+.66*s*pop;
  move.swing=s=>-.49*d+.48*s*click;
  move.kick=s=>.52*max(0,-s*pop);
 }
 return move
}
function motion(result,t,reduced,edge=1.9,routine=0){
 const win=result==='win',loss=result==='loss';
 if(reduced&&result)t=win?5.7:4;
 const incoming=win&&t>=8.36;
 const exit=win?ease((t-6.37)/.34):0;
 const walk=incoming?1-ease((t-9.51)/.34):exit;
 const stride=(t-6.4)*PI/.237,pace=sin(stride)*walk;
 const offset=win?edge*(incoming?-1+ease((t-8.36)/1.45):ease((t-6.44)/1.77)):0;
 const sitDown=incoming?ease((t-9.86)/.44):0;
 const tumble=incoming?ease((t-10.18)/.61):0;
 const step=(start,len)=>ease((t-start)/len);
 const flop=loss?step(.17,2.88):0;
 const sit=win?step(.2,.96)*(1-tumble):0,rise=win?step(1.51,.56)*(1-sitDown):0;
 const pulse=(at,d)=>sin(PI*clamp01((t-at)/d))**2;
 const splat=incoming?pulse(10.57,.39):0;
 const spring=incoming?pulse(10.86,.43):0;
 const wind=incoming?pulse(9.72,.48):0;
 const dance=win&&!reduced?step(2.12,.3)*(1-step(5.38,.53)):0;
 const moves=choreography(routine,(t-2.28)*PI/.33,dance);
 const {rock,hop}=moves;
 const jump=win?pulse(1.67,.57)+.86*pulse(5.22,.63):0;
 const windup=win?.09*pulse(.01,.41)+.064*pulse(1.41,.38)+.1*pulse(5,.33):0;
 const height=1-.055*splat+.05*spring-windup-.043*sit+.043*rise+.09*jump-.05*dance+.055*hop-moves.squish;
 const sway=.092*rock+offset+moves.slide, size=1-.105*sit-.055*rise-.065*dance-.1*flop;
 // Pitch relative to the orbiting camera. Feet swing forward while the hips roll up.
 const pitch=-(1-sit)*tilt+.26*wind-.4*(incoming?pulse(10.1,.65):0)+.09*spring+.55*(stepIfWin(.2,.64)-stepIfWin(.58,.53))+.43*flop;
 function stepIfWin(x,d){return win?step(x,d):0}
 const lying=(1-sit)*(1-flop);
 const lastPuff=loss&&!reduced?pulse(2.63,.49):0;
 const twitch=loss&&!reduced?pulse(3.17,.45):0;
 const wave=win&&!reduced&&!incoming?step(5.48,.49)*(1-exit):0;
 const sag=flop*(.41+.023*sin(t*16)*(1-flop))-.095*lastPuff;
 const root=compose(transform([sway,.084-.118*sit+.106*rise+.119*jump+.064*hop-.4*windup-.076*flop+.061*lying+.04*spring-.018*splat,-.053*lying],
 [pitch+moves.pitch,moves.yaw+.71*walk,0]),transform([0,0,0],[0,0,-.114*(1-sit)+moves.roll-.115*flop+.024*twitch+.062*pace+.12*wind]),size3(size*(1+.09*flop+windup),size*(height-sag),size*(1-.82*flop)));
 const arm=s=>{
  const angle=.43-.27*sit+.02*rise+.97*jump+moves.lift(s)+.32*flop;
  const salute=s>0?wave*(1.14+.39*sin((t-5.76)*16)*(1-step(6.4,.55))):0;
  return transform([0,-sag*.26,.05-.111*lying],[.43*lying+.14*sit-.15*rise+moves.swing(s)+.67*s*pace,0,s*(angle+salute+.35*wind+.61*splat+(s<0?.48*twitch:0))],[s*.213,-.031,-.08])
 };
 const leg=s=>{
  const kick=moves.kick(s);
  return transform([0,.085*kick+.065*max(0,s*pace),-.154*lying],[.68*(1-sit)+.28*lying +1.41*rise-1.08*kick-.27*jump-.53*s*pace-.34*splat,0,s*(.135-.31*rise+.45*kick+.19*jump+moves.spread)],[s*.20,-.31,-.045])
 };
 const head=transform([0,-.091*flop-.045*windup,-.02*lying],[.14*lying+.06*flop-.23*jump+.116*hop+moves.nod,-.14*rock,.09+.15*sit+moves.head+.26*flop-.16*twitch-.24*wave-.22*wind+.103*pace-.18*spring],[0,.06,-.08]);
 const bow=transform([0,-.065*flop,.125*flop],[0,0,.22*rock+.34*flop-.19*lastPuff]);
 const bones=[identity,head,arm(-1),arm(1),leg(-1),leg(1),bow].map(m=>product(root,m));
 return {bones,sit,flop,jump,hop:hop+.25*pace*pace,rise,rock,offset:offset+moves.slide,incoming};
}
function layout(w,h){
 let small=h<530,top=small?57:w<720?161:107,bottom=small?60:w<720?138:115;
 return {x:w/2,y:(top+h-bottom)/2,scale:min((h-top-bottom)/1.21,w/1.33)}
}
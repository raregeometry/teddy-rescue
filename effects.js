'use strict';
function needlework(g,c,r,t,selected,urgent,done=false,sewing=false,reduced=false){
 const s=slots[c.id],f=c.fill,a=c.time===Infinity?.32:clamp01(1-c.left/c.time),gap=(.14+.37*a)*(1-f*.65);
 g.save();g.translate(...s.pos);g.scale(r,r);
 g.lineCap='round';g.lineJoin='round';
 const line=(col,width)=>{g.lineWidth=width;g.strokeStyle=col;g.stroke()};
 function arc(radius,length,color,width){
  g.beginPath();g.arc(0,0,radius,-PI/2,-PI/2+length*TAU);line(color,width)
 }
 if(!done){
  if(!reduced){
   let pulse=.5+.5*sin(t*5);
   arc(1.055+pulse*.096,1,urgent?'#ff6c6099':'#fff2a157',.09*(1-pulse)+.02)
  }
  arc(1,1,'#4e2722bf',.164);
  arc(1,1-a*(c.time===Infinity?0:1),urgent?'#ff6550':'#fff3bc',.097);
  if(f)arc(.86,f,'#68ffc7',.096);
  if(selected){g.setLineDash([.14,.16]);arc(1.18,1,'white',.06);g.setLineDash([])}
 }
 g.rotate(s.angle+(c.roll||0));let head=-.76+1.52*f;
 if(!done){
  g.beginPath();g.moveTo(head,0);g.bezierCurveTo(head+.21,-gap*1.27,.48,-gap*1.3,.76,0);
  g.bezierCurveTo(.48,gap*1.3,head+.21,gap*1.27,head,0);g.fillStyle='#512c22';g.fill();line('#ffb36b',.058);
  for(let i of [-1,1]){
   g.beginPath();g.moveTo(head,i*.066);g.quadraticCurveTo((head+.76)/2,i*(gap*2+.1),.75,i*.08);
   g.setLineDash([.065,.105]);line('#ffe7a9',.037);g.setLineDash([])
  }
 }
 if(f>0){
  g.beginPath();g.moveTo(-.76,0);g.lineTo(head,0);line('#763c23',.052);
  for(let x=-.68;x<head;x+=.25){
   g.beginPath();g.moveTo(x-.06,-.15);g.lineTo(x+.06,.15);line('#78402c',.109);line('#fff0bd',.066)
  }
 }
 if(!done){
  const p=sewing&&!reduced?.14*sin(t*44):0;
  g.translate(sewing?head:.48,sewing?p:.07);
  if(c.id===1||c.id===2)g.scale(.82,-.82);
  g.rotate(-.35);
  g.beginPath();g.moveTo(0,0);g.lineTo(1.04,-.52);g.quadraticCurveTo(1.19,-.54,1.08,-.42);g.closePath();
  g.fillStyle='#fff';g.fill();line('#552a1e',.047);line('#f4ffff',.018);
  g.beginPath();g.moveTo(1.01,-.45);g.bezierCurveTo(1.54,-.77,1.58,.42,2.12,.05);
  line('#722524',.072);line('#ff7661',.044);
 }
 g.restore()
}

// Screen-space details follow the head joint, including the squashed losing pose.
function decorations(g,l,bones,win,age,loss,reduced){
 const m=bones[1],at=place(bones,l),depth=focal/(focal-point(m,[0,.189,.196])[2]);
 if(m[10]<.12)return;
 g.save();g.globalAlpha=ease((m[10]-.12)/.3);g.translate(...at(1,[0,.189,.196]));
 g.scale(depth,depth);g.transform(l.scale*m[0],-l.scale*m[1],-l.scale*m[4],l.scale*m[5],0,0);
 g.strokeStyle='#492519';g.lineWidth=.0065;g.lineCap='round';g.beginPath();
 if(loss&&age>.36&&age<3.28&&!reduced){
  g.beginPath();g.ellipse(0,.039,.019+.004*sin(age*13),.024,0,0,TAU);g.fillStyle='#512518';g.fill()
 }else{
 g.moveTo(0,-.002);g.lineTo(0,.022);
 for(let s of [-1,1]){
  g.moveTo(0,.022);g.quadraticCurveTo(s*.029,.054,s*.056,.019)
 }
 g.stroke();
 }
 if(win&&(age>.9||reduced)){
  g.fillStyle='#532618';g.beginPath();g.ellipse(0,.043,.027,.02,0,0,TAU);g.fill();
  g.fillStyle='#ff8e84';g.beginPath();g.ellipse(.003,.053,.019,.008,0,0,TAU);g.fill()
 }
 g.fillStyle='#fff6d8c9';g.beginPath();g.ellipse(-.024,-.027,.013,.005,-.26,0,TAU);g.fill();
 if(win&&age>1.8){
  for(let s of [-1,1]){
   const blush=g.createRadialGradient(.117*s,.002,0,.117*s,.002,.044);
   blush.addColorStop(0,'#ff665dca');blush.addColorStop(1,'#f2484d00');
   g.fillStyle=blush;g.fillRect(s*.117-.044,-.042,.088,.088)
  }
 }
 g.restore()
}
// Bake a few variations of loose batting once. Fine filaments extend beyond the
// cream body, with a warm underside and a translucent, lit upper fringe.
function makeFluff(index){
 const c=document.createElement('canvas'),g=c.getContext('2d'),rand=randomStream(97413+index*522);
 c.width=c.height=160;g.translate(80,80);
 const dots=[];
 for(let i=0;i<14;i++){
  const a=TAU*rand(),d=rand()**.6;
  dots.push([d*40*cos(a),d*27*sin(a),18+14*rand()])
 }
 dots.push([0,0,35]);dots.sort((a,b)=>b[1]-a[1]);
 for(let [x,y,r] of dots){
  const fill=g.createRadialGradient(x-r*.2,y-r*.3,0,x,y,r*1.25);
  fill.addColorStop(0,'#fffef5');fill.addColorStop(.4,'#fdf8ecdd');
  fill.addColorStop(.76,'#e5d6c5ae');fill.addColorStop(1,'#c9b9a300');
  g.fillStyle=fill;g.fillRect(x-r*1.25,y-r*1.25,r*2.5,r*2.5);
 }
 for(let i=0;i<820;i++){
  let [x,y,r]=dots[Math.floor(rand()*dots.length)];
  const a=rand()*TAU,d=rand()*r*1.12,u=x+cos(a)*d,v=y+sin(a)*d;
  g.strokeStyle=rand()<.8?'#fffefb78':'#cbbda551';g.lineWidth=.4+rand();
  g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+18*rand()-9,v+17*rand()-8,u+rand()*22-11,v+rand()*24-12);g.stroke()
 }
 return c
}
const fluff=Array.from({length:9},(_,i)=>makeFluff(i));
function tuft(g,x,y,r,alpha,seed,rotation=0,squash=1){
 g.save();g.translate(x,y);g.rotate(rotation);g.scale(1/squash,squash);g.globalAlpha=alpha;
 g.drawImage(fluff[seed%fluff.length],-r*1.48,-r*1.48,r*2.96,r*2.96);g.restore()
}
function opening(c){
 return (c.time===Infinity?.39:clamp01(1-c.left/c.time))*(1-c.fill)
}
// Positions stay in table coordinates through resizing. Each puff has a fixed
// launch, a ballistic flight, two damped rebounds and a permanent resting place.
class Stuffing{
 constructor(seed){
  this.pieces=[];this.rng=randomStream(seed+41791);this.streams=new WeakMap();
  this.finale=0;this.serial=0
 }
 emit(id,bones,t,width,burst=false,loss=false){
  const rand=this.rng,j=this.serial++,slot=slots[id],root=point(bones[slot.bone],slot.p);
  let [x,y,z]=rotate(root,tilt);
  const radius=(.016+width*.033)*(.76+rand()*.55)*(burst?1.13:1);
  const sign=id?(id%2?-1:1):(j%2===0?-1:1);
  const foot=id>=5,ear=id===1||id===2,arm=id===3||id===4;
  let X,Y;
  if(ear){
   X=sign*(.37+rand()*.225);Y=.235+rand()*.265;
  }else if(arm){
   X=sign*(.56+rand()*.145);Y=-.145-rand()*.204;
  }else if(foot){
   X=sign*((sign<0?.555:.443)+rand()*.13);Y=-.404-rand()*.182;
  }else if(!loss&&j%3===0){
   X=-.079+rand()*.115;Y=-.433-rand()*.135
  }else{
   X=sign*(loss?.35+rand()*.298:.545+rand()*.095);Y=-.201-rand()*(loss?.34:.26)
  }
  // Exit from just above the fabric. Extra loft clears the legs on a belly spill.
  z+=.024;
  let duration=.65+rand()*.22+(!id?.22:0),loft=.10+rand()*.12+(!id?.116:0);
  this.pieces.push({x,y,z,X,Y,radius,start:t,duration,loft,spin:rand()*5-2.5,j,phase:rand()*TAU});
 }
 update(f,bones,t,age,events){
  for(let b of events)if(!b.spilled&&b.kind==='miss'){
   b.spilled=true;
   for(let i=0;i<6;i++)this.emit(b.id,bones,t+i*.034,.65+this.rng()*.3,true)
  }
  if(!f.result)for(const c of f.active){
   let e=this.streams.get(c);
   if(!e){e={next:.09,n:0};this.streams.set(c,e)}
   const practice=!isFinite(c.time);
   if(c.age<e.next||c.fill>.87||practice&&e.n>=7)continue;
   const width=opening(c);
   this.emit(c.id,bones,t,width);
   e.n++;e.next=c.age+(practice?(e.n<4?.45:1.05):(1.02-.835*width))*(.88+this.rng()*.25)
  }
  if(f.result==='loss'){
   while(this.finale<24&&age>=min(2.76,this.finale*.175)){
    this.emit(0,bones,t,.65+this.rng()*.34,true,true);this.finale++
   }
  }
 }
 draw(bed,air,l,t,reduced){
  // Painting only the newly settled tufts keeps even a long round inexpensive.
  if(this.layout!==l){
   this.layout=l;
   this.pile=document.createElement('canvas');
   this.pile.width=bed.canvas.width;this.pile.height=bed.canvas.height;
   this.landed=this.pile.getContext('2d');this.landed.setTransform(bed.getTransform());
   this.pieces.forEach(p=>p.settled=false)
  }
  const base=bed;
  base.clearRect(0,0,innerWidth,innerHeight);
  base.drawImage(this.pile,0,0,innerWidth,innerHeight);
  let front=[];
  const halfWidth=(innerWidth*.5-4)/l.scale;
  const pos=(x,y,z)=>{
   const p=benchPoint(x,y,z);
   return [l.x+l.scale*p[0],l.y-l.scale*p[1]]
  };
  for(const p of this.pieces){
   if(t<p.start||p.settled)continue;
   let u=reduced?2:(t-p.start)/p.duration,s=clamp01(u);
   p.settled=u>=1.41;
   bed=p.settled?this.landed:base;
   const reach=min(abs(p.X),halfWidth-p.radius*1.4)*Math.sign(p.X);
   let drag=s*(1.27-.27*s),wave=sin(PI*s);
   let x=p.x+(reach-p.x)*drag+.027*sin(p.phase+8*s)*wave;
   let y=p.y+(p.Y-p.y)*drag+.023*cos(p.phase+6*s)*wave;
   const low=floorZ+p.radius*.48;
   let z=p.z+(low-p.z)*s+4*p.loft*s*(1-s),squish=1;
   if(u>1){
    let b=u-1;
    z+=b<.25?.044*sin(PI*b/.25):b<.399?.011*sin(PI*(b-.25)/.149):0;
    x+=Math.sign(x)*.021*ease(b/.4);
    y-=.022*ease(b/.4);
    squish=1-.23*max(0,1-b*14)-.11*max(0,1-abs(b-.25)*18)
   }
   const h=max(0,z-low),a=clamp01(h/.36),r=p.radius*l.scale*(1+h*.32);
   const [sx,sy]=pos(x+.26*h,y-.335*h,floorZ);
   bed.save();bed.translate(sx+r*.23,sy+r*.28);bed.scale(r*(1.7+a),r*(1.14+a));
   let shade=bed.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,'#1b0e08bd');shade.addColorStop(.52,'#26160d69');shade.addColorStop(1,'#20130900');
   bed.globalAlpha=1-.89*a;bed.fillStyle=shade;bed.fillRect(-1,-1,2,2);bed.restore();
   let [px,py]=pos(x,y,z);
   const spin=p.spin*(s+.14*ease((u-1)/.38));
   let args=[px,py,r,1,p.j,spin,squish];
   if(u<.87)front.push(args);
   else tuft(bed,...args);
   if(p.settled)tuft(base,...args)
  }
  for(const args of front)tuft(air,...args)
 }
}
function particles(g,l,bones,f,t,age,events,reduced){
 const r=max(21,l.scale*.084);
 if(!f.result)for(let c of f.active){
  const [x,y]=slots[c.id].pos;
  const width=(.17*(1-c.fill)+.60*opening(c)),n=Math.ceil(1+width*6);
  for(let j=0;j<n;j++){
   const p=(j/n-.5)*1.07*(1-c.fill)+c.fill*.68,ang=slots[c.id].angle;
   tuft(g,x+r*p*cos(ang),y+r*(p*sin(ang)+.04*cos(j*5)),r*width*(.53+.12*sin(j*4+(reduced?0:t*5))),1,j+14)
  }
 }
 if(reduced)return;
 for(let b of events){
  const elapsed=t-b.at;if(elapsed>1.2)continue;
  const [x,y]=slots[b.id].pos;
  if(b.kind==='seal'||b.kind==='share'){
   g.save();g.translate(x,y);
   const u=clamp01(elapsed/.68);
   for(let i=0;i<9;i++){
    const a=i*TAU/9+.1,d=r*(.52+u*(1+i%3*.32));
    star(g,d*cos(a),d*sin(a),r*(1-u)*(.1+.13*(i%2)),i%2?'#ffffed':'#ffc849')
   }
   g.restore()
  }
 }
 if(f.result==='win'){
  if(age>5.4){
   for(let i=0;i<5;i++){
    let u=clamp01((age-5.4-i*.18)/1.22);
    if(u===0||u===1)continue;
    g.save();g.translate(l.x+(.28+.17*u+.05*sin(i*17))*l.scale,l.y-(.19+u*.41)*l.scale);
    let k=r*(i%2?.48:.29)*sin(PI*u)**.55;
    g.scale(k,k);g.rotate(.25*sin(7*u+i));
    g.fillStyle=i%2?'#ff6059':'#ffd67c';g.strokeStyle='#ffebb0';g.lineWidth=.085;
    g.beginPath();g.moveTo(0,.93);g.bezierCurveTo(-2,-.39,-.55,-1.34,0,-.57);g.bezierCurveTo(.55,-1.34,2,-.39,0,.93);g.fill();g.stroke();g.restore()
   }
  }
  const rng=randomStream(31337);
  for(let i=0;i<108;i++){
   const x=l.x+(rng()-.5)*l.scale*1.87,u=(age-1.7-rng()*2.12)/2.55;
   if(u<0||u>1)continue;
   const y=l.y+l.scale*(1.38*u-.71);
   if(abs(x-l.x)<l.scale*.32&&u>.2&&u<.65)continue;
   g.save();g.translate(x+r*.61*sin(u*8+i),y);g.rotate(u*9+i);
   if(i%4===1)star(g,0,0,r*.23,'#fff4b6');
   else{g.fillStyle=['#ff6356','#fee278','#65d8cd','#ffbcb6','#ffe577'][i%5];g.fillRect(0,0,r*.16*cos(u*12),r*.27)}
   g.restore()
  }
 }
}
function star(g,x,y,r,color){
 g.beginPath();for(let j=0;j<8;j++){let a=PI*j/4,d=j%2?.31*r:r;g.lineTo(x+d*sin(a),y+d*cos(a))}
 g.closePath();g.fillStyle=color;g.fill()
}
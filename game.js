'use strict';
const $=s=>document.querySelector(s),sky=$('#sky'),scene=$('#scene'),air=$('#air'),fx=air.getContext('2d',{willReadFrequently:true});
function fail(message){
 $('#game').hidden=true;$('#failure').hidden=false;
 if(message)$('#reason').textContent=message;
}
scene.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('The graphics context was lost. Reload to restart the game.')});
async function start(){
 await workshop.decode();
 const engine=await renderer(scene),shade=$('#shade'),shadow=shade.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const prompt=$('#prompt'),guide=$('#guide'),game=$('#game'),meter=$('#meter');
 let w,h,scale,dpr,forge,paused=false,pointer=null,held=false,keyboard=false,focus=-1,aim=-1,cursor=[-100,-100];
 let time=0,end=0,last=0,dirty=true,sound=true,ctx,bursts=[],flash=0,previousHUD='',bonusUntil=0;
 const cotton=$('#cotton'),bed=cotton.getContext('2d');
 let l,bones,stuff,phase='title',intro=0,spots;
 const startButton=$('#start');
 const requestedSeed=new URLSearchParams(location.search).get('seed');
 const fixedSeed=requestedSeed!==null&&/^\d{1,10}$/.test(requestedSeed)?Number(requestedSeed)>>>0:null;
 const recordKey='teddyRescue.bestStreak',starterKey='teddyRescue.lastStarter';
 let lineup,lastStarter=-1;
 try{lastStarter=parseInt(localStorage.getItem(starterKey),10)}catch{}
 let seed=0,streak=0,best=0,newBest=false,nextStep=0,flopped=false,arriving=false;
 try{best=Math.max(0,parseInt(localStorage.getItem(recordKey),10)||0)}catch{}
 function score(){
  $('#menuBest').textContent=best;
  $('#score').textContent=streak;$('#best').textContent=best
 }
 function resize(){
  w=innerWidth;h=innerHeight;dpr=min(2,devicePixelRatio,sqrt(2400000/(w*h)));
  for(let c of [sky,shade,cotton,air,scene]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
  fx.setTransform(dpr,0,0,dpr,0,0);
  bed.setTransform(dpr,0,0,dpr,0,0);
  shadow.setTransform(dpr,0,0,dpr,0,0);
  l=layout(w,h);scale=l.scale;paintSky(sky,w,h,l);dirty=true;
  render()
 }
 function audio(kind){ctx?.cue(kind)}
 function updateSound(){
  $('#sound').setAttribute('aria-pressed',sound);$('#sound').title='Sound '+(sound?'on':'off')+' (M)';
  $('#sound use').setAttribute('href',sound?'#loud':'#mute');
 }
 function emit(kind,id){
  audio(kind);
  if(kind==='pop'){
   spots(id);
   if(bones)slots[id].pos=place(bones,l)(slots[id].bone,slots[id].p)
  }
  if(id!==undefined){
   bursts.push({id,kind,at:time});
   if(kind==='share')bonusUntil=time+1.2;
   if(kind==='miss')flash=1;
  }
  if(kind==='win'||kind==='loss'){
   end=time;release();dirty=true;$('#play').hidden=true;
   if(kind==='win'){
    streak++;nextStep=6.64;flopped=false;
    if(streak>best){
     newBest=true;best=streak;
     try{localStorage.setItem(recordKey,String(best))}catch{}
    }
    score()
   }else $('#help').hidden=true;
  }
  if(kind==='clear')release();
 }
 function showEnd(){
  $('#summary').textContent=streak+' saved  •  Best '+best+(newBest?'  •  New record!':'');
  $('#result').textContent=streak?'Streak over!':'A little flat…';
  $('#replay').textContent='Try again';
  $('#win').hidden=false
 }
 function release(){pointer=null;held=false}
 function menu(){
  if(guide.open)resume();
  release();ctx?.pause();paused=false;forge=null;streak=0;score();
  $('#celebrate').hidden=$('#win').hidden=true;
  phase='title';document.body.className='title';
  sky.style.filter=sky.style.transform='';cotton.style.opacity='0';
  time=0;dirty=true;render()
 }
 function enter(){
  if(phase!=='title')return;
  unlock();ctx?.resume();startButton.blur();audio('enable');
  newRun(true)
 }
 function newRun(withEntrance=false){
  streak=0;newBest=false;
  seed=fixedSeed??(1+Math.floor(Math.random()*99999999));
  lineup=bearOrder(seed,fixedSeed===null?lastStarter:-1);
  if(fixedSeed===null){
   lastStarter=lineup(0);
   try{localStorage.setItem(starterKey,String(lastStarter))}catch{}
  }
  if(!withEntrance||reduced){startBear();return}
  phase='entering';document.body.className=phase;
  intro=0;nextStep=.18;flopped=false;last=performance.now();render()
 }
 startButton.onclick=enter;$('#home').onclick=menu;
 function startBear(){
  phase='play';
  score();arriving=false;$('#celebrate').hidden=true;cotton.style.opacity='1';
  release();bursts=[];time=end=bonusUntil=0;flash=0;dirty=true;previousHUD='';focus=aim=-1;
  paused=false;if(guide.open)resume();document.activeElement.blur();

  $('#seed').textContent='Run seed '+seed;
  const levelSeed=(seed+Math.imul(streak,2654435761))>>>0;
  spots=seamPicker(levelSeed);stuff=new Stuffing(levelSeed);ctx?.reset();forge=new Sewing(emit,levelSeed,streak);
  document.body.className='';
  $('#play').hidden=$('#help').hidden=false;$('#win').hidden=true;
  last=performance.now();render();
 }
 function pause(){
  if(phase!=='play'||paused||forge.result==='loss')return;
  paused=true;release();ctx?.pause();guide.showModal()
 }
 function resume(){paused=false;ctx?.resume();last=performance.now();guide.close();document.activeElement.blur()}
 $('#help').onclick=pause;
 $('#close').onclick=resume;
 guide.oncancel=e=>{e.preventDefault();resume()};
 function unlock(){
  if(!sound||ctx)return;
  try{
   ctx=sewingSound();ctx.setMusic($('#music').checked);
   if(paused)ctx.pause();
  }catch{sound=false;updateSound()}
 }
 $('#sound').onclick=()=>{
  sound=!sound;
  if(!sound){ctx?.close();ctx=null}
  else if(phase!=='title'){unlock();if(!paused)audio('enable')}
  updateSound();$('#sound').blur()
 };
 $('#music').onchange=()=>{ctx?.setMusic($('#music').checked)};
 $('#restart').onclick=$('#reset').onclick=()=>newRun();
 $('#replay').onclick=()=>newRun();
 function move(e){cursor=[e.clientX,e.clientY];keyboard=false}
 game.onpointerdown=e=>{
  if(phase!=='play'||e.target.closest('button')||pointer!==null||e.button||forge.result||paused)return;
  e.preventDefault();unlock();move(e);pointer=e.pointerId;game.setPointerCapture(pointer);held=true;
 };
 game.onpointermove=e=>{if(e.pointerId===pointer||pointer===null&&!held)move(e)};
 game.onpointerup=game.onpointercancel=game.onlostpointercapture=e=>{if(e.pointerId===pointer)release()};
 window.addEventListener('blur',()=>{ctx?.pause();pause()});
 window.addEventListener('focus',()=>{if(!paused&&phase!=='title')ctx?.resume()});
 window.addEventListener('pagehide',()=>ctx?.pause());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 function pick(){
  let active=forge.active;
  if(keyboard){
   if(!active.some(c=>c.id===focus))focus=held?-1:(active[0]?.id??-1);
   return focus;
  }
  let best=max(scale*.106,32),id=-1;
  for(let c of active){
   let p=slots[c.id].pos,d=Math.hypot(p[0]-cursor[0],p[1]-cursor[1]);
   if(d<best){best=d;id=c.id}
  }
  return id;
 }
 window.addEventListener('keydown',e=>{
  if((e.key===' '||e.key==='Enter')&&e.target.matches('button:focus-visible,input:focus-visible'))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toLowerCase();
  if(e.repeat){if(k===' ')e.preventDefault();return}
  if(phase!=='play'){
   if(k==='m')$('#sound').click();
   else if(k==='n')$('#music').click();
   else if(k===' '||k==='enter'){e.preventDefault();enter()}
   return
  }
  if(k==='r'){if(paused)resume();newRun()}
  else if(k==='m')$('#sound').click();
  else if(k==='n')$('#music').click();
  else if(paused)return;
  else if(k==='escape'||k==='p'||k==='h')pause();
  else if(forge.result){if((k==='enter'||k===' ')&&!$('#win').hidden)$('#replay').click();else return}
  else if(k.startsWith('arrow')){
   unlock();let a=forge.active.map(c=>c.id).sort((i,j)=>slots[i].pos[0]-slots[j].pos[0]);
   let j=keyboard?a.indexOf(focus):-1,step=k==='arrowleft'||k==='arrowup'?-1:1;
   keyboard=true;focus=a[j<0?(step<0?a.length-1:0):(j+step+a.length)%a.length]??-1;
  }else if(k===' '){
   unlock();keyboard=true;pick();held=true;pointer=null;
  }else return;
  e.preventDefault()
 });
 window.addEventListener('keyup',e=>{if(e.key===' '&&keyboard)release()});
 function hud(){
  let {hp,tension,locked,wave,pending,active,result,repairs}=forge;
  let value=Math.round(tension);
  const message=pending?(wave===0?'Nice stitch!':wave===1?'Linked seams':'Final wave!'):
   locked?'Tangle! Let the thread unwind':tension>69?'Release to ease the tension':
   !wave?(forge.flow?'Keep holding…':streak?'Bear '+(streak+1)+' • Stitch!':'Hold to stitch'):
   flash>0?'A seam burst! One heart lost':
   active.some(c=>c.left<1.55)?'Quick! Stitch the red ring':
   forge.pair()?'Linked seams share stitches':
   bonusUntil>time?'Finish the linked seam':
   wave===3?'Final wave!':'Beat the timer';
  if(result==='win'){
   let t=time-end;
   const label=$('#celebrate');
   label.hidden=t<.48||t>10.65;
   const copy=t>=8.36?'Bear '+(streak+1)+' • A little faster!':
    t>=2.04&&t<5.6?danceNames[costume(lineup(forge.level)).dance]+'!':
    (repairs===forge.total?'Perfect rescue!':'Teddy saved!')+'  •  '+streak+' saved';
   if(label.textContent!==copy)label.textContent=copy;
  }
  let next=[value,message,hp,wave,repairs,locked,arriving].join();
  if(next===previousHUD)return;previousHUD=next;
  prompt.textContent=message;
  if(arriving){wave=0;hp=3;repairs=0}
  $('#life').innerHTML=[0,1,2].map(i=>`<svg class="${hp<=i?'empty':'full'}" viewBox="0 0 28 26"><path d="M14 24C10 21 1 15 1 8A7 7 0 0 1 14 5A7 7 0 0 1 27 8Q27 15 14 24Z"/><path d="M5 8Q6 5 9 5" stroke="#ffcfb5" fill="none"/></svg>`).join('');
  $('#life').setAttribute('aria-label',hp+' hearts');
  $('#wave').textContent=wave?'Wave '+wave+' / 3':streak?'Bear '+(streak+1):'Bear 1';
  const total=arriving?waveLengths(streak).reduce((sum,n)=>sum+n,1):forge.total;
  $('#count b').textContent=repairs+' / '+total;
  $('#bar').setAttribute('aria-valuenow',value);
  $('#bar i').style.width=value+'%';meter.classList.toggle('hot',tension>=68||locked);
  $('#label').textContent=locked?'Tangled!':'Thread tension'
 }
 function render(){
  if(phase==='title'){
   if(!dirty)return;
   dirty=false;
   const u=min(w*1.06,h),portrait={x:w*.5,y:h*.5+.04*u,scale:u*.91};
   const pose=motion('win',6.17,false);
   pose.number=0;pose.sit=0;
   engine(pose.bones,portrait.scale,portrait.x,portrait.y,shadow,0,dpr,pose);
   fx.clearRect(0,0,w,h);decorations(fx,portrait,pose.bones,true,6,false,reduced);
   return
  }
  const entering=phase==='entering';
  let win=entering||forge.result==='win',age=entering?8.36+intro:forge.result?time-end:0;
  if(entering||dirty||(forge.result&&!reduced&&age<(win?11.42:3.85))){
   let m=motion(entering?'win':forge.result,age,reduced,w/(2*scale)+.84,entering?0:costume(lineup(forge.level)).dance);bones=m.bones;
   arriving=m.incoming;
   m.number=lineup(entering?0:forge.level+(arriving?1:0));
   if(win)cotton.style.opacity=1-ease((age-7.1)/1.15);
   cotton.style.transform=sky.style.transform=m.sit?'scale('+(1+.29*m.sit)+')':'';
   sky.style.filter=m.sit?'blur('+m.sit*2.8+'px) brightness('+(1-.17*m.sit)+')':'';
   shadow.clearRect(0,0,w,h);
   engine(bones,scale,l.x,l.y,shadow,(1-m.sit)*(1-m.flop),dpr,m);
   const project=place(bones,l);for(let s of slots)s.pos=project(s.bone,s.p);
   shadow.save();
   if(m.sit>.01){
    for(const foot of m.feet){
     const strength=m.sit*max(0,1-foot.above*6);
     if(strength<.01)continue;
     shadow.save();shadow.translate(l.x+scale*foot.x,l.y+scale*(foot.above-foot.y-.012));
     shadow.scale(.189*scale,.049*scale);
     const soft=shadow.createRadialGradient(0,0,.14,0,0,1);
     soft.addColorStop(0,'#130d08fb');soft.addColorStop(.63,'#180e0a81');soft.addColorStop(1,'#170f0800');
     shadow.globalAlpha=strength;shadow.fillStyle=soft;shadow.fillRect(-1,-1,2,2);shadow.restore()
    }
    let r=scale*(.51-.12*m.jump-.08*m.hop);
    shadow.translate(l.x+(m.offset+.07*m.rock)*scale,l.y+(.47+.068*m.rise)*scale);shadow.scale(1,.19);
    let g=shadow.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,'#291408ad');g.addColorStop(1,'#29140800');
    shadow.fillStyle=g;shadow.globalAlpha=m.sit;shadow.fillRect(-r,-r,2*r,2*r);shadow.restore();shadow.save()
   }
   if(m.flop>0){
    shadow.filter='brightness(0) blur('+scale*dpr*.012+'px)';shadow.globalAlpha=.75*m.flop;
    shadow.drawImage(scene,.01*scale,.013*scale,w,h)
   }
   shadow.restore();dirty=false
  }
  fx.clearRect(0,0,w,h);
  const radius=max(21,scale*.084);
  decorations(fx,l,bones,win&&!arriving,age,!entering&&forge.result==='loss',reduced);
  if(entering)return;
  if(!arriving&&(!win||bones[0][10]>.55))for(let id of forge.sealed){
   if(win&&id>=5&&(reduced||age>1.48))continue;
   let part=bones[slots[id].bone],roll=Math.atan2(part[1],part[0]);
   needlework(fx,{id,fill:1,roll},radius*.79,time,false,false,true)
  }
  if(!forge.result){
   let pair=forge.pair();
   if(pair){
    let [a,b]=pair.map(c=>slots[c.id].pos);
    fx.beginPath();fx.moveTo(...a);fx.quadraticCurveTo(l.x,l.y+scale*.47,...b);
    fx.strokeStyle='#234648bd';fx.lineWidth=5;fx.stroke();
    fx.setLineDash([7,6]);fx.lineDashOffset=reduced?0:-time*26;fx.strokeStyle='#96fff2';fx.lineWidth=3;fx.stroke();fx.setLineDash([])
   }
   for(let c of forge.active)needlework(fx,c,radius,time,aim===c.id,c.left<1.55,false,forge.flow&&aim===c.id,reduced);
  }else if(!win&&age>(reduced?.4:4.03)&&$('#win').hidden)showEnd();
  stuff.update(forge,bones,time,age,bursts);
  stuff.draw(bed,fx,l,time,reduced);
  particles(fx,l,bones,forge,time,age,bursts,reduced);
  hud()
 }
 function frame(now){
  const dt=max(0,min(.08,(now-last)/1000));last=now;
  if(phase==='entering'&&!document.hidden){
   intro+=dt;
   if(intro>=nextStep&&intro<1.36){audio('step');nextStep+=.237}
   if(!flopped&&intro>=2.35){flopped=true;audio('flop')}
   if(intro>=3.03)startBear();else render()
  }else if(phase==='play'&&!paused){
   if(forge.result==='loss'&&time-end>5.1){requestAnimationFrame(frame);return}
   if(forge.result==='win'){
    const t=time-end;
    if(t>(reduced?1.65:11.38)){startBear();requestAnimationFrame(frame);return}
    if(t>=nextStep&&t<9.67){
     if(t<8.1||t>8.52)audio('step');nextStep+=.237
    }
    if(!flopped&&t>10.71){audio('flop');flopped=true}
   }
   time+=dt;flash=max(0,flash-dt);aim=pick();
   forge.step(dt,held,aim);ctx?.frame(forge);render()
  }
  requestAnimationFrame(frame)
 }
 window.addEventListener('resize',resize);resize();score();startButton.disabled=false;requestAnimationFrame(frame)
}
start().catch(e=>fail(e.message));
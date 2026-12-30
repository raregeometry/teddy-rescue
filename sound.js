'use strict';
// A local instrumental loop and synthetic effects share the same limiter.
let decodedSong;
function workshopLoop(ctx){
 if(!decodedSong){
  const bytes=Uint8Array.from(atob(workshopMusic),c=>c.charCodeAt(0));
  decodedSong=ctx.decodeAudioData(bytes.buffer).then(track=>{
   // Ease the waveform across the wrap without changing the musical beat.
   const n=Math.floor(.17*track.sampleRate);
   for(let ch=0;ch<track.numberOfChannels;ch++){
    let a=track.getChannelData(ch);
    for(let j=0;j<n;j++){a[j]*=Math.min(1,20*j/n);a[a.length-1-j]*=j/n}
   }
   return track
  })
 }
 return decodedSong
}
function sewingSound(ctx=new AudioContext(),now=()=>ctx.currentTime,offset=0){
 const sum=ctx.createGain(),limit=ctx.createDynamicsCompressor();
 sum.gain.value=.47;limit.threshold.value=-15;limit.ratio.value=6;
 limit.attack.value=.004;limit.release.value=.2;
 sum.connect(limit).connect(ctx.destination);
 const music=ctx.createGain(),player=ctx.createBufferSource();
 music.gain.value=0;player.loop=true;player.connect(music).connect(sum);
 let enabled=true,finished=false;
 function setMusic(on){
  enabled=on;
  music.gain.setTargetAtTime(on?(finished?.27:.48):0,now(),.065)
 }
 const ready=workshopLoop(ctx).then(buffer=>{
  if(ctx.state==='closed')return;
  player.buffer=buffer;player.start(0,offset%buffer.duration);
  return true
 }).catch(()=>false);
 const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
 let data=noise.getChannelData(0),rand=randomStream(8127);
 for(let i=0;i<data.length;i++)data[i]=2*rand()-1;
 let loops=[],bus,flow,strain,filter,active=false,nextDrop=0,nextDanger=0;
 function source(f,q,output){
  const n=ctx.createBufferSource(),eq=ctx.createBiquadFilter();
  n.buffer=noise;n.loop=true;eq.type='bandpass';eq.frequency.value=f;eq.Q.value=q;
  n.connect(eq).connect(output);return [n,eq]
 }
 function bed(f,q,level,speed,depth){
  const g=ctx.createGain();g.gain.value=level;g.connect(bus);
  const [n,eq]=source(f,q,g);n.start(now(),rand()*3);loops.push(n);
  if(speed){
   const mod=ctx.createOscillator(),amount=ctx.createGain();mod.frequency.value=speed;amount.gain.value=depth;
   mod.connect(amount).connect(eq.frequency);mod.start();loops.push(mod)
  }
  return [g,eq]
 }
 function reset(){
  finished=false;setMusic(enabled);
  for(const node of loops)node.stop();loops=[];if(bus)bus.disconnect();
  bus=ctx.createGain();bus.connect(sum);
  [flow,filter]=bed(1850,.74,0,0);
  [strain]=bed(680,1,0,0);
  active=false;nextDrop=nextDanger=0
 }
 // Finite transient envelope, with a fresh slice of noise per impact.
 function hit(freq,to,dur,gain,delay=0,q=0,attack=.005){
  let t=now()+delay,g=ctx.createGain(),src,control;
  if(q){let eq;[src,eq]=source(freq,q,g);control=eq.frequency}
  else{src=ctx.createOscillator();src.connect(g);control=src.frequency}
  control.setValueAtTime(freq,t);control.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(gain,t+attack);
  g.gain.exponentialRampToValueAtTime(.00001,t+dur);
  g.connect(bus);if(q)src.start(t,rand()*3);else src.start(t);
  src.stop(t+dur+.01)
 }
 // Short cottony pops, needle clicks, and toy squeaks.
 function squeak(f,d,v,delay=0){
  hit(f,f*1.86,d*.61,v,delay);
  hit(f*1.69,f*.86,d*.76,v*.62,delay+d*.25,0,.012);
  hit(f*2,f*3,d,v*.65,delay,1)
 }
 function puff(delay=0,level=.65){
  hit(1200,245,.46,level,delay,.77,.043);hit(385,96,.22,.21,delay)
 }
 function cue(kind){
  if(kind==='next'){finished=false;setMusic(enabled)}
  if(kind==='loss'||kind==='win'){finished=true;setMusic(enabled)}
  if(kind==='pop'){
   hit(352,982,.116,.16);hit(2700,780,.105,.29,0,1)
  }else if(kind==='seal'){
   hit(590,1624,.18,.18);hit(1140,1130,.54,.102,.06);hit(2610,2580,.34,.049,.07)
  }else if(kind==='share'||kind==='enable')squeak(712,.23,.115);
  else if(kind==='step'){hit(211,73,.155,.21);hit(780,186,.22,.26,0,.8)}
  else if(kind==='flop'){hit(140,49,.41,.28);hit(570,170,.55,.65,0,.66);squeak(353,.27,.132,.18)}
  else if(kind==='wave')squeak(476,.29,.15);
  else if(kind==='lock'){
   for(let i=0;i<6;i++)hit(510-i*55,112,.16,.14,i*.054);
  }else if(kind==='miss')puff();
  else if(kind==='loss'){
   hit(988,93,3.48,.68,.09,.9,.22);
   for(let i=0;i<21;i++)hit(330-i*10,183-i*6,.19,.079,i*.12+.24);
   puff(2.73,.84);hit(474,85,.38,.18,3.09);squeak(279,.18,.13,3.36)
  }else if(kind==='win'){
   squeak(334,.56,.18,.35);squeak(560,.35,.16,1.77);
   for(let j=0;j<10;j++){
    const t=2.28+j*.33;
    hit(155,66,.186,.28,t);hit(1712,287,.18,.35,t,.82);
    if(j%2)squeak(540+rand()*170,.15,.073,t+.09)
   }
   squeak(787,.37,.14,5.49);squeak(644,.22,.087,6.04)
  }
 }
 function frame(game){
  let on=game.flow&&!game.locked&&!game.result,t=now();
  if(active!==on){
   active=on;flow.gain.setTargetAtTime(on?.083:0,t,.02);
   strain.gain.setTargetAtTime(on?.105:0,t,.035)
  }
  if(on&&t>=nextDrop){
   filter.frequency.setTargetAtTime(1100+game.tension*18,t,.05);
   hit(3460,694,.075,.49,0,1.1);hit(760,296,.056,.093);
   hit(2600,850,.069,.39,.053,1.25);nextDrop=t+.14
  }
  if(!game.result&&game.active.some(c=>c.left<1.55)&&t>=nextDanger){
   hit(466,358,.165,.12);hit(581,462,.16,.076,.115);nextDanger=t+.62
  }
 }
 reset();if(!ctx.startRendering)ctx.resume();
 return {ctx,cue,frame,reset,setMusic,ready,pause(){ctx.suspend()},resume(){ctx.resume()},close(){bus.disconnect();ctx.close()}}
}









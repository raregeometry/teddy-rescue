'use strict';
// Teddy coordinates, Y up, +Z toward camera.
const PI=Math.PI, TAU=PI*2, {sin,cos,pow,abs,sqrt,max,min}=Math;
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k),
cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
unit=a=>mul(a,1/(Math.hypot(...a)||1)), mix=(a,b,k)=>add(mul(a,1-k),mul(b,k)),
rgb=c=>typeof c==='number'?[(c>>16)/255,(c>>8&255)/255,(c&255)/255]:c;
function randomStream(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const random=randomStream(374),range=(a,b)=>a+random()*(b-a);
function rotate(p,x=0,y=0,z=0){
 let [a,b,c]=p;
 [b,c]=[b*cos(x)-c*sin(x),b*sin(x)+c*cos(x)];
 [a,c]=[a*cos(y)+c*sin(y),c*cos(y)-a*sin(y)];
 return [a*cos(z)-b*sin(z),b*cos(z)+a*sin(z),c];
}
function transform(offset=[0,0,0],angles=[],pivot=[0,0,0]){
 const rot=p=>rotate(p,...angles);
 return [...rot([1,0,0]),0,...rot([0,1,0]),0,...rot([0,0,1]),0,...add(offset,sub(pivot,rot(pivot))),1];
}
const identity=transform();
const product=(a,b)=>b.map((_,i)=>a[i%4]*b[i&~3]+a[i%4+4]*b[(i&~3)+1]+a[i%4+8]*b[(i&~3)+2]+a[i%4+12]*b[(i&~3)+3]);
const compose=(...m)=>m.reduce(product), size3=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
function point(m,[x,y,z]){return [0,1,2].map(i=>m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i])}
const clamp01=t=>min(max(0,t),1),ease=t=>clamp01(t)**2*(3-2*clamp01(t));
const vs=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in float part;
uniform mat4 bones[7];
uniform vec4 view;
uniform vec2 floorLight;
uniform vec3 plane;
uniform float focal;
uniform float resting;
out vec3 N,P,local;
flat out vec3 felt;
out vec2 st;
flat out int bone;
void main(){
 bone=part>=8.?1:int(part);
 felt=vec3(uv,part-8.);
 mat4 m=bones[bone];
 P=(m*vec4(pos,1.)).xyz; N=mat3(m)*normal;
 // Compress the underside at the common contact plane.
 P+=plane*max(0.,-.32-dot(plane,P))*resting;
 st=uv;local=pos;
 vec3 q=P;
 if(floorLight.x>=0.){
  float h=max(0.,dot(P,plane.xyz)+.32);
  vec3 along=vec3(0.,plane.z,-plane.y);
  q+=h*(vec3(floorLight.x,0.,0.)-floorLight.y*along-plane);
 }
 float w=1.-q.z/focal;
 gl_Position=vec4(q.xy*view.xy+view.zw*w,-q.z*.58,w);
}`;
const fs=`#version 300 es
precision highp float;
uniform sampler2D fabric,grain;
uniform vec3 tint,ribbon,trim;
uniform int style;
flat in vec3 felt;
uniform vec2 floorLight;
uniform vec3 plane;
uniform float resting;
uniform vec3 centers[7];
in vec3 N,P,local;
in vec2 st;
flat in int bone;
out vec4 result;
void main(){
 if(floorLight.x>=0.){result=vec4(.045,.025,.016,1.);return;}
 vec3 n=normalize(N), key=normalize(vec3(-.65,.84,.82));
 vec3 c=texture(fabric,st).rgb;
 // Restore the circular cream bib where the original atlas crosses its UV seams.
 if(bone==0&&local.z>.032){
  float hem=length((local.xy+vec2(0.,.216))/vec2(.168,.162));
  c=mix(vec3(.965,.796,.59),vec3(.814,.482,.154),smoothstep(.987,1.014,hem));
 }
 if(felt.b>=0.)c=felt;
 else if(bone==6){
  float v=dot(c,vec3(.92,.22,.12));
  c=ribbon;
  vec2 motif=local.xy+local.z*vec2(.43,.3);
  if(style==1||style==5){
   float dots=length(fract(motif*23.)-.5);
   c=mix(c,vec3(1.,.98,.84),.87*(1.-smoothstep(.13,.18,dots)));
  }else if(style==3||style==4){
   vec2 check=step(vec2(.61),fract(motif*26.));
   c=mix(c,vec3(1.,.96,.79),.31*(check.x+check.y));
  }
  c*=v;
 }else if(style>=0){
  // Keep the original dark embroidered details and cream insert fabric.
  bool plush=c.r>.56&&c.g<.71;
  if(plush){
   vec3 dye=tint;
   vec2 p=vec2(abs(local.x),local.y);
   bool ears=bone==1&&p.x>.132&&p.y>.323&&local.z<-.055&&local.z>-.14;
   float sock=bone<4?-local.y:local.z;
   if(style==1){
    vec2 eye=(p-vec2(.112,.302))/vec2(.091,.09);
    eye.y+=eye.x*.44;
    if(bone>1||ears||(bone==1&&length(eye)<1.&&local.z>-.02))dye=trim;
   }else if(style==2){
    if(ears||bone>=2&&sock>.19)dye=mix(tint,trim,.53);
    if(bone==1&&local.z>0.&&distance(p,vec2(.163,.213))<.032)dye=trim;
   }else if(style==3){
    if(ears||bone>1&&sock>.166)dye=trim;
    if(bone>1&&abs(sock-.19)<.012)dye=vec3(1.,.95,.84);
   }else if(style==4){
    if(ears||bone>1&&sock>.18)dye=trim;
    if(bone==1&&local.z>0.&&distance(p,vec2(.154,.21))<.031)dye=vec3(1.,.44,.35);
   }else if(style==5){
    if(ears||bone>1&&sock>.17)dye=mix(tint,trim,.56);
    if(bone>1&&length(fract(local.xy*17.+local.z*8.)-.5)<.16)dye=vec3(1.,.89,.62);
   }
   c=dye*clamp(c.r/.814,.73,1.16);
  }
 }
 float ao=1.;
 for(int j=0;j<7;j++){
  if(j==bone)continue;
  vec3 dif=centers[j]-P;
  float rad=j==0?.24:j==1?.242:j==6?.104:j>=4?.143:.115;
  float d=length(dif);
  float facing=clamp(dot(n,normalize(dif))+.42,0.,1.);
  ao*=1.-.48*facing*(1.-smoothstep(rad*.64,rad*1.65,d));
 }
 vec2 f=local.xy+local.z*vec2(.44,.82);
 vec3 grain3=texture(grain,f*2.45).rgb-.5;
 float tufts=texture(grain,f*.64).r-.5;
 n=normalize(n+grain3*.21+tufts*.058);
 float lambert=dot(key,n);
 vec3 light=mix(vec3(.54,.375,.32),vec3(1.31,1.24,1.13),smoothstep(-.78,1.,lambert));
 float rim=pow(1.-clamp(n.z,0.,1.),2.);
 vec3 color=c*(light+vec3(.23,.16,.105)*rim)*(1.+grain3.x*.26+tufts*.11);
 color+=vec3(.96,.68,.36)*rim*(.14+.32*max(0.,lambert));
 color+=vec3(.95,.79,.6)*pow(max(0.,dot(n,normalize(key+vec3(0,0,1)))),14.)*(c.r<.46?.165:.058);
 color*=vec3(ao,ao*ao,ao*ao)*.85+.15;
 float ground=smoothstep(.005,.235,dot(P,plane)+.32);
 color*=1.-resting*(1.-ground)*vec3(.38,.46,.49);
 color=min(color,.87)+.13*(1.-exp(-max(color-.87,0.)*7.69));
 result=vec4(color,1);
}`;
// Subdivide big plush panels along their vertex tangents. Weld the tangent
// field across UV splits, while preserving each face's original texture.
function soften(raw){
 const data=new Float32Array(raw.buffer),out=new Float32Array(data.length*4);
 let next=0;
 function mid(a,b){
  const v=a.map((x,i)=>(x+b[i])/2);
  let u=0,w=0;
  for(let i=0;i<3;i++){u+=(b[i]-a[i])*a[i+3];w+=(a[i]-b[i])*b[i+3]}
  for(let i=0;i<3;i++)v[i]-=(u*a[i+3]+w*b[i+3])*.108;
  return v
 }
 for(let i=0;i<data.length;i+=27){
  const a=data.subarray(i,i+9),b=data.subarray(i+9,i+18),c=data.subarray(i+18,i+27);
  const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
  for(let v of [a,ab,ca,ab,b,bc,bc,c,ca,ca,ab,bc]){out.set(v,next);next+=9}
 }
 return out
}
async function renderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL 2 unavailable');
 const prog=gl.createProgram();
 for(let [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  let sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(prog,sh);
 }
 gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
 const loc=k=>gl.getUniformLocation(prog,k),buf=Uint8Array.from(atob(meshData),c=>c.charCodeAt(0));
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 const mesh=soften(buf);
 let lastOutfit=-1,count=0;
 // Each toe and pad stays part of its own sole. Find the lowest contact
 // for each changing pose, even when one leg kicks up and the other lands.
 const soles=[[],[]];
 for(let i=0;i<mesh.length;i+=9){
  const bone=mesh[i+8];
  if(bone===4||bone===5)soles[bone-4].push(mesh[i],mesh[i+1],mesh[i+2])
 }
 function support(pose){
  return soles.map((data,k)=>{
   const b=pose.bones[k+4];
   let low=1,at=0;
   for(let j=0;j<data.length;j+=3){
    const y=b[1]*data[j]+b[5]*data[j+1]+b[9]*data[j+2]+b[13];
    if(y<low){low=y;at=j}
   }
   const pad=point(b,data.slice(at,at+3));
   const center=point(b,[(k?.286:-.286),-.36,.184]);
   return {pad,center}
  })
 }
 function stand(pose){
  const {rise,sit,hop,jump}=pose;
  let feet=support(pose),level=-.467-.061*rise;
  const dy=(level+.128*jump+.072*hop-min(...feet.map(p=>p.pad[1])))*ease(sit);
  for(const b of pose.bones)b[13]+=dy;
  return feet.map(({pad,center})=>{
   pad[1]+=dy;
   const [x,y]=cameraPoint(pad);
   return {x:.55*x+.45*cameraPoint(center)[0],y,above:max(0,pad[1]-level)}
  })
 }
 for(const [i,k] of [3,3,2,1].entries()){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,gl.FLOAT,false,36,[0,12,24,32][i]);
 }
 const img=new Image();img.src=fabricURL;await img.decode();
 for(let i=0;i<2;i++){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.uniform1i(loc(i?'grain':'fabric'),i);
  if(i)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,256,256,0,gl.RGB,gl.UNSIGNED_BYTE,Uint8Array.from({length:256*256*3},()=>random()*256));
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.generateMipmap(gl.TEXTURE_2D);
 }
 const centers=[[0,-.23,-.08],[0,.22,-.08],[-.32,-.143,-.09],[.32,-.143,-.09],[-.25,-.35,.105],[.25,-.35,.105],[0,0,.096]];
 gl.uniform3f(loc('plane'),0,sin(tilt),cos(tilt));
 gl.uniform1f(loc('focal'),focal);
 return (bones,scale,x,y,shadow,lying,dpr,pose)=>{
  if(pose.sit>0)pose.feet=stand(pose);
  const look=costume(pose.number);
  gl.uniform1i(loc('style'),pose.number?look.id:-1);
  gl.uniform3fv(loc('tint'),rgb(look.fur));gl.uniform3fv(loc('ribbon'),rgb(look.bow));
  gl.uniform3fv(loc('trim'),rgb(look.trim));
  if(lastOutfit!==pose.number){
   const hat=headwear(look);
   gl.bufferData(gl.ARRAY_BUFFER,mesh.byteLength+hat.byteLength,gl.STATIC_DRAW);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh);
   if(hat.length)gl.bufferSubData(gl.ARRAY_BUFFER,mesh.byteLength,hat);
   count=(mesh.length+hat.length)/9;lastOutfit=pose.number
  }
  gl.uniform1f(loc('resting'),lying);
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.uniform4f(loc('view'),2*scale/innerWidth,2*scale/innerHeight,2*x/innerWidth-1,1-2*y/innerHeight);
  gl.uniformMatrix4fv(loc('bones[0]'),false,bones.flat());
  gl.uniform3fv(loc('centers[0]'),centers.flatMap((p,i)=>point(bones[i],p)));
  function draw(dx,dy){
   gl.uniform2f(loc('floorLight'),dx,dy);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.drawArrays(gl.TRIANGLES,0,count)
  }
  // Project the mesh onto the felt twice for the lamp's soft penumbra and contact.
  if(lying>0){
   shadow.save();
   for(const [dx,dy,blur,opacity] of [[.265,.335,.038,.54],[.026,.028,.012,.71]]){
    draw(dx,dy);
    shadow.filter='blur('+max(1,blur*scale*dpr)+'px)';
    shadow.globalAlpha=opacity*lying;
    shadow.drawImage(canvas,0,0,innerWidth,innerHeight);
   }
   shadow.restore()
  }
  draw(-1,0);
 };
}
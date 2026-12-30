'use strict';
const workshop=new Image();workshop.src='assets/workbench.png';
// The table fills the camera frustum. Sample the workbench texture in horizontal
// strips using the same perspective as the model, its shadow and the loose cotton.
function paintSky(c,w,h,l){
 const g=c.getContext('2d'),portrait=w<h*.86,rotated=document.createElement('canvas');
 let art=workshop;
 if(portrait){
  rotated.width=workshop.height;rotated.height=workshop.width;
  let b=rotated.getContext('2d');b.translate(rotated.width,0);b.rotate(PI/2);b.drawImage(art,0,0);art=rotated
 }
 const size=l.scale,lip=portrait?0:min(h*.053,46),rows=Math.ceil(c.height*(h-lip)/h);
 function depth(y){
  const q=(l.y-y)/size;
  // Solve projected y = (Y cos + Z sin) / (1 - depth/focal).
  const Y=(q*(1-floorZ*cos(tilt)/focal)-floorZ*sin(tilt))/(cos(tilt)-q*sin(tilt)/focal);
  return [Y,focal/(focal+Y*sin(tilt)-floorZ*cos(tilt))]
 }
 const [top,k]=depth(0),[bottom]=depth(h-lip);
 const W=max(w/k,(portrait?h*.52:h*1.23));
 g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;
 for(let y=0;y<rows;y++){
  const [Y,z]=depth(y*h/c.height),[next]=depth((y+1)*h/c.height);
  const span=W*z*c.width/w;
  g.drawImage(art,0,art.height*(top-Y)/(top-bottom),art.width,art.height*(Y-next)/(top-bottom),
    (c.width-span)/2,y,span,1)
 }
 g.setTransform(c.width/w,0,0,c.height/h,0,0);
 if(lip){
  const edge=g.createLinearGradient(0,h-lip,0,h);
  for(let [p,col] of [[0,'#ffce83'],[.045,'#aa6032'],[.12,'#5b2e1d'],[.16,'#391911'],[.23,'#8e4625'],[.84,'#4a2518'],[1,'#2b130f']])edge.addColorStop(p,col);
  g.fillStyle=edge;g.fillRect(0,h-lip,w,lip);
  g.globalAlpha=.24;
  g.drawImage(workshop,0,workshop.height-16,workshop.width,14,0,h-lip*.78,w,lip*.78);
  g.globalAlpha=1
 }
 const shade=g.createRadialGradient(w*.44,h*.45,min(w,h)*.25,w*.5,h*.46,max(w,h)*.63);
 shade.addColorStop(0,'#210f0800');shade.addColorStop(.73,'#200b091f');shade.addColorStop(1,'#13060388');
 g.fillStyle=shade;g.fillRect(0,0,w,h)
}
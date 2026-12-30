'use strict';
// Point on each moving part in model space, with a screen-space stitch angle.
const slots=[
 [0,0,-.259,.18,-.36],
 [1,-.18,.404,-.065,.68],[1,.18,.404,-.065,-.63],
 [2,-.356,-.202,.001,-.7],[3,.356,-.202,.001,.73],
 [4,-.29,-.37,.31,.44],[5,.29,-.37,.31,-.49]
].map(([bone,x,y,z,angle])=>({bone,p:[x,y,z],angle}));
function place(bones,layout){
 return (bone,p)=>{
  let [x,y]=cameraPoint(point(bones[bone],p));
  return [layout.x+x*layout.scale,layout.y-y*layout.scale]
 }
}


// Sample an anatomical region anew when it opens. Keep the first tummy
// stitch centered, and freeze each new anchor until that region opens again.
function seamPicker(seed){
 const rng=randomStream((seed^0x4acc392)>>>0);
 let first=true;
 return id=>{
  const s=slots[id],side=id%2?-1:1;
  let u=rng(),v=rng()-.5;
  if(first){s.p=[0,-.259,.18];s.angle=-.36;first=false;return}
  if(id===0){
   const x=.195*v,y=-.20-.15*u;
   s.p=[x,y,.18-.89*x*x-.8*(y+.22)**2]
  }else if(id<=2){
   // Outer ear or upper forehead, clear of the button eye.
   s.p=u<.55?[side*(.206+.034*v),.417+u*.043,-.079]:
     [side*(.121+.019*v),.412+.02*(u-.55),.017]
  }else if(id<=4){
   s.p=[side*(.304+.095*u+.024*v),-.111-.129*u+.033*v,-.004]
  }else{
   s.p=[side*(.245+.061*u+.025*v),-.332+.095*v,.24+.063*u]
  }
  s.angle=(rng()-.5)*(id===1||id===2 ? .75:1.65);
 }
}


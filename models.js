import {V,rotation,extent,cm} from './engine.js'

// Coordinates use the thickness of a plank. The y argument is the bottom face.
function kit(){
 const pieces=[]
 function place(x,y,z,angles,c=0){
  const q=rotation(angles)
  pieces.push({p:V(x,y+extent(q).y,z),q,color:c})
 }
 const beam=(x,y,z,az=0,c=0,edge=false)=>place(x,y,z,[edge?90:0,az,0],c)
 const post=(x,y,z,az=0,c=0)=>place(x,y,z,[0,az,90],c)
 function rails(x,y,z,alongZ=false,d=5.6,c=0,edge=false){
  for(const s of [-d,d])beam(x+(alongZ?s:0),y,z+(alongZ?0:s),alongZ?90:0,c,edge)
 }
 function deck(x,y,z,c=0,alongZ=true){
  for(let i=-2;i<=2;i++)beam(x+(alongZ?i*3.01:0),y,z+(alongZ?0:i*3.01),alongZ?90:0,c)
 }
 return {pieces,beam,post,rails,deck,place}
}
const signs=[-1,1]
const pitch=15.16
function cathedral({beam,rails,deck,post}){
 // Western façade, three portals, galleries and twin open belfries.
 function arcade(x,y,z,mullions=false){
  for(const side of signs){
   for(const u of mullions?[-5.65,-1.85,1.85,5.65]:[-5.65,5.65]){
    post(x+u,y,z+side*5.45,90)
    post(x+u,y,z+side*4.25,90)
   }
  }
  rails(x,y+15,z,false,4.85)
  rails(x,y+16,z,true)
  beam(x,y+16,z,90)
  rails(x,y+17,z,false,5.6)
 }
 function cornice(x,y,z){
  rails(x,y,z,true,5.6)
  deck(x,y+1,z,0,false)
 }
 const front=3*pitch
 for(let i=-1;i<=1;i++){
  const x=i*pitch
  arcade(x,0,front)
  cornice(x,18,front)
  if(i){
   arcade(x,20,front,true)
   cornice(x,38,front)
  }else{
   // Stained glass between the two towers, with a golden central cross.
   for(let j=0;j<5;j++){
    const c=j===2?2:4
    for(const s of signs)beam(0,20+j*3,front+s*4.15,0,c,true)
   }
   for(const s of signs)for(const u of [-5.7,5.7])post(u,20,front+s*5.8,90)
   post(0,20,front+5.8,90,2)
   rails(0,35,front,false,5.65)
   rails(0,36,front,true)
   rails(0,37,front)
   cornice(0,38,front)
  }
  if(i){
   for(const y of [40,44]){
    rails(x,y,front,true,5.6,0,true)
    rails(x,y+3,front,false,5.55)
   }
   arcade(x,48,front,true)
   cornice(x,66,front)
   rails(x,68,front,true)
   rails(x,69,front,false,5.7,0,true)
   rails(x,72,front,true)
  }
 }
 function roof(x,y,z){
  deck(x,y,z,4)
  for(const s of signs){
   for(let i=0;i<3;i++)beam(x+s*3.01,y+1+i,z,90,4)
  }
  for(let i=0;i<6;i++)beam(x,y+1+i,z,90,4)
  beam(x,y+7,z,90,2)
 }
 for(let i=-3;i<=2;i++){
  const z=pitch*i
  for(const j of [-1,0,1]){
   const x=pitch*j
   if(i===-3&&j)continue
   arcade(x,0,z)
   cornice(x,18,z)
   if(!j||i===0){
    arcade(x,20,z)
    cornice(x,38,z)
    if(i||j)roof(x,40,z)
   }else{
    rails(x,20,z,true,5.55,0,true)
    deck(x,23,z,4,false)
    for(const s of signs)beam(x,24,z+s*4.9,0,0,true)
   }
  }
 }
 // Crossing and progressively narrower spire.
 for(let i=0;i<10;i++)rails(0,40+i*3,0,i%2===0,5.5-i*.36,i<3?0:4,true)
 rails(0,70,0,true,1.7,4)
 beam(0,71,0,0,2)
 post(0,72,0,0,2)
}
function pagoda({beam,post,rails,deck}){
 // Four linked corner pavilions share a central finial.
 for(let level=0;level<4;level++){
  const y=level*21
  for(const s of signs)for(const t of signs){
   const x=s*7.54,z=t*7.54
   const gap=4.8-level*1.1
   for(const a of signs)for(const b of signs){
    post(x+a*gap,y,z+b*gap,0,1)
   }
   rails(x,y+15,z,false,gap,2)
   rails(x,y+16,z,true,Math.max(3.2,gap),1)
   deck(x,y+17,z,4,false)
   rails(x,y+18,z,true,4.2,4)
   rails(x,y+19,z,false,4.2,4)
   deck(x,y+20,z,1)
  }

 }
 for(const s of signs)for(const t of signs)
  rails(s*7.54,84,t*7.54,false,4.5,4)
 deck(0,85,0,4)
 for(let i=0;i<6;i++)rails(0,86+i*3,0,i%2===0,5.7-i*.8,4,true)
 beam(0,104,0,90,2)
 post(0,105,0,0,2)
}
function viaduct({beam,post,rails}){
 // Six piers, two superposed rows of openings and a continuous channel.
 const span=22
 for(let i=0;i<6;i++){
  const x=(i-2.5)*span
  for(let n=0;n<3;n++){
   rails(x,n*6,0,true,3.8,0,true)
   rails(x,n*6+3,0,false,5,0,true)
  }
  rails(x,18,0,true,5.8)
  rails(x,19,0,false,5.6)
  rails(x,20,0,true,5.8)
  for(const s of signs){
   const ax=x+s*5.8
   if((i===0&&s===-1)||(i===5&&s===1)){
    beam(ax,21,0,90)
   }
   beam(ax,22,0,90)
  }
  rails(x,23,0,false,5.6,1)
  for(const a of signs)for(const b of signs)for(const d of [4.1,5.4]){
   post(x+a*d,24,b*5.6)
  }
  rails(x,39,0,false,5.6)
  rails(x,40,0,true,5.8)
  for(const s of signs){
   const ax=x+s*5.8
   if((i===0&&s===-1)||(i===5&&s===1))beam(ax,41,0,90)
   beam(ax,42,0,90)
  }
  rails(x,43,0,false,5.6,1)
  rails(x,44,0,true,5.8)
  if(i<5){
   for(const y of [21,41,45]){
    rails(x+11,y,0,false,5.6)
   }
  }
 }
}
function ring({beam},n,r,y,offset,c=0,edge=false){
 for(let j=0;j<n;j++){
  const angle=(j+offset)*360/n,t=angle*Math.PI/180
  beam(r*Math.sin(t),y,r*Math.cos(t),angle,c,edge)
 }
}
function arena(k){
 const n=14,r=34.96
 for(let i=0;i<3;i++){
  const y=i*20
  for(let j=0;j<n;j++){
   const a=j*360/n,t=a*Math.PI/180
   for(const d of [-3.7,0,3.7])for(const u of [-.6,.6]){
    k.post((r+d)*Math.sin(t)+u*Math.cos(t),y,(r+d)*Math.cos(t)-u*Math.sin(t),a)
   }
   k.beam(r*Math.sin(t),y+15,r*Math.cos(t),a+90)
  }
  for(const d of [-1.12,1.12])ring(k,n,r+d,y+16,.5,i===1?1:0,true)
  for(let j=0;j<n;j++){
   const a=j*360/n,t=a*Math.PI/180
   k.beam(r*Math.sin(t),y+19,r*Math.cos(t),a+90)
  }
 }
}
function helix(k){
 for(let i=0;i<32;i++){
  const n=9,r=23
  for(let j=0;j<n;j++){
   const angle=(j+i*.15)*360/n,t=angle*Math.PI/180
   k.beam(r*Math.sin(t),i,r*Math.cos(t),angle,j%3===0?3:0,false)
  }
 }
}
// Lay out equal spans along the ellipse so a single plank can bridge each bay.
function ellipse(a,b,count){
 const lengths=[0],step=2*Math.PI/2048
 for(let i=0;i<2048;i++){
  const t=(i+.5)*step
  lengths.push(lengths[i]+step*Math.hypot(a*Math.cos(t),b*Math.sin(t)))
 }
 let j=0
 return Array.from({length:count},(_,i)=>{
  const distance=lengths.at(-1)*i/count
  while(lengths[j+1]<distance)j++
  const t=step*(j+(distance-lengths[j])/(lengths[j+1]-lengths[j]))
  const angle=Math.atan2(b*Math.sin(t),a*Math.cos(t))
  const nx=Math.sin(angle),nz=Math.cos(angle)
  return {az:angle*180/Math.PI,at:(u,d)=>[
   a*Math.sin(t)+nz*u+nx*d,b*Math.cos(t)-nx*u+nz*d
  ]}
 })
}
function colosseum({beam,post}){
 const a=128,b=104,wall=ellipse(a,b,44)
 // The missing upper galleries open the view onto the arena.
 const courses=wall.map((_,i)=>{
  const distance=Math.abs((i+18)%44-22)
  return distance<6?1:distance<10?2:distance<13?3:4
 })
 for(const [i,pier] of wall.entries()){
  const prev=courses[(i+43)%44],next=courses[(i+1)%44]
  const neighbor=wall[(i+1)%44]
  function radial(u,y,edge=false){
   const [x,z]=pier.at(u,0)
   beam(x,y,z,pier.az+90,0,edge)
  }
  function lintel(level,y,color=0){
   if(prev<=level)for(const u of [-2.9,-1.7])radial(u,y,true)
   if(next<=level)for(const u of [2.9,1.7])radial(u,y,true)
   else for(const d of [-5,-3.3,3.3,5]){
    const [x,z]=pier.at(0,d),[tx,tz]=neighbor.at(0,d)
    beam((x+tx)/2,y,(z+tz)/2,Math.atan2(z-tz,tx-x)*180/Math.PI,d===5?color:0,true)
   }
  }
  for(let level=0;level<Math.min(courses[i],3);level++){
   const y=level*21
   for(const u of [-2.2,2.2]){
    for(const d of [-5.4,-4.2,4.2,5.4]){
     const [x,z]=pier.at(u,d)
     post(x,y,z,pier.az+90)
    }
    radial(u,y+15)
   }
   for(const u of [-3.04,0,3.04])radial(u,y+16)
   lintel(level,y+17)
   for(const u of [-2.2,2.2])radial(u,y+20)
  }
  // Fragmentary parapet with a recessed ochre stripe.
  if(courses[i]===4){
   for(const y of [63,67,71]){
    lintel(3,y,y===67?2:0)
    for(const u of [-2.2,2.2])radial(u,y+3)
   }
  }
 }
 // Three banks of seating, separated by the four axial entrances.
 for(const [tier,count] of [20,26,32].entries()){
  const inset=54-18*tier
  const seats=ellipse(a-inset,b-inset,count)
  for(const [i,seat] of seats.entries()){
   if(i%(count/2)===0||i%(count/2)===Math.floor(count/4))continue
   function bench(u,y,d,across,edge,color=0){
    const [x,z]=seat.at(u,d)
    beam(x,y,z,seat.az+(across?90:0),color,edge)
   }
   const floor=12*tier
   for(let y=0;y<floor;y+=6){
    for(const s of signs){
     bench(0,y,s*5.6,false,true)
     bench(s*5.6,y+3,0,true,true)
    }
   }
   for(let row=0;row<5;row++){
    const d=(row-2)*3.04
    if(row>=2)bench(0,floor,d,false,true)
    for(let k=row>=2?3:0;k<=row;k++)
     bench(0,floor+k,d,false,false,row===4&&k===4?2:0)
   }
  }
 }
 // Exposed hypogeum with a central aisle, side chambers and transverse walls.
 for(const s of signs){
  for(let i=-3;i<=3;i++){
   const x=i*pitch
   for(const z of [5,17])beam(x,0,s*z,0,0,true)
   for(const u of [-5.5,5.5])beam(x+u,3,s*11,90,0,true)
   for(const z of [5,17])beam(x,6,s*z)
   if(Math.abs(i)<3){
    for(const u of [-5.5,5.5])beam(x+u,0,s*27,90,0,true)
    for(const z of [22,32])beam(x,3,s*z,0,0,true)
    beam(x,6,s*27,90)
   }
  }
 }
}
function eiffel({beam,rails,post,deck}){
 // Four legs, progressively stepped inwards. Each layer crosses the last.
 function legs(y,n,from,to){
  for(let i=0;i<n;i++){
   const t=i/(n-1),r=to+(from-to)*(1-t)*(1-.24*t)
   for(const a of signs)for(const b of signs){
    rails(a*r,y+3*i,b*r,i%2===0,5.75,0,true)
   }
  }
 }
 legs(0,12,21,12.6)
 // Interleaved galleries tie the four feet together.
 for(let k=0;k<4;k++){
  for(const s of signs)for(const d of [6.15,10.5,18.9]){
   for(const u of [-pitch,0,pitch]){
    if(k%2)beam(u,36+3*k,s*d,0,k===2?2:0,true)
    else beam(s*d,36+3*k,u,90,k===2?2:0,true)
   }
  }
 }
 for(const i of [-1,0,1])for(const j of [-1,0,1]){
  deck(i*pitch,48,j*pitch,0,true)
 }
 legs(49,12,12.8,7.9)
 for(let i=0;i<4;i++){
  for(const s of signs)for(const d of [2.4,11.8]){
   for(const u of [-7.58,7.58]){
    if(i%2)beam(u,85+3*i,s*d,0,i===2?2:0,true)
    else beam(s*d,85+3*i,u,90,i===2?2:0,true)
   }
  }
 }
 for(const a of signs)for(const b of signs)deck(a*7.58,97,b*7.58)
 // Tapered open lattice and observation deck.
 for(let j=0;j<4;j++){
  const y=98+j*17,d=5.5-j*.68
  for(const s of signs)for(const t of signs){
   post(s*d,y,t*d,j%2?90:0)
  }
  rails(0,y+15,0,true,d)
  rails(0,y+16,0,false,d)
 }
 deck(0,166,0)
 rails(0,167,0,true,4.7,2)
 rails(0,168,0,false,4.7)
 for(const a of signs)for(const b of signs)post(a*4.7,169,b*4.7)
 rails(0,184,0,false,4.7)
 deck(0,185,0)
 rails(0,186,0,false,2.4,2)
 rails(0,187,0,true,1.8)
 beam(0,188,0)
 post(0,189,0,0,1)
}
export const models=[
 ['colisee','Colisée de Rome',colosseum],
 ['tour-eiffel','Tour Eiffel',eiffel],
 ['notre-dame','Notre-Dame de Paris',cathedral],
 ['pagode','Pagode à quatre étages',pagoda],
 ['arenes','Arènes romaines',arena],
 ['aqueduc','Grand aqueduc',viaduct],
 ['spirale','Tour torsadée',helix],
 ['chateau','Château à deux tours',null]
].map(([id,name,build])=>({id,name,build}))
export function blueprint(model){
 if(model.data)return model.data
 const k=kit()
 model.build(k)
 let x=0,z=0,h=0
 for(const {p,q} of k.pieces){
  const e=extent(q)
  x=Math.max(x,Math.abs(p.x)+e.x)
  z=Math.max(z,Math.abs(p.z)+e.z)
  h=Math.max(h,p.y+e.y)
 }
 return model.data={size:[x,z].map(v=>Math.ceil((v*2+21)*cm)),height:h,pieces:k.pieces}
}
export function loadModel(game,model){
 if(!model.build&&!model.shared){game.size=[55,55];game.example();return}
 const {pieces,size}=blueprint(model)
 game.origin=[0,0];game.size=size;game.reset()
 for(const {p,q,color} of pieces)game.add(p,q,color,true)
 game.step()
}

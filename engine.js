import R from '@dimforge/rapier3d-compat'
import {Vector3, Euler, Quaternion, Matrix4} from 'three'
export const V=(x=0,y=0,z=0)=>new Vector3(x,y,z), Q=()=>new Quaternion()
export const rotation=([x,y,z])=>Q().setFromEuler(new Euler(...[x,y,z].map(n=>n*Math.PI/180),'YXZ'))
export const cm=.78
const m=new Matrix4()
export function extent(q){
  const a=m.makeRotationFromQuaternion(q).elements.map(Math.abs)
  return V(...[0,1,2].map(i=>7.5*a[i]+.5*a[4+i]+1.5*a[8+i]))
}
export async function init(){await R.init()}
export class Game{
 constructor(){this.items=[];this.size=[55,55];this.origin=[0,0];this.reset()}
 reset(){
  this.world?.free()
  this.world=new R.World(V(0,-981/cm,0))
  const w=this.world
  w.timestep=1/120
  w.lengthUnit=14
  w.integrationParameters.normalizedAllowedLinearError=.00012
  w.integrationParameters.normalizedPredictionDistance=.001
  w.numSolverIterations=40
  w.integrationParameters.numInternalPgsIterations=1
  w.integrationParameters.contact_natural_frequency=1200
  w.maxCcdSubsteps=3
  this.items=[];this.floor=null;this.resize(this.size)

  this.height=0
 }
 resize(size,origin=this.origin){
  this.origin=[...origin]
  this.size=[...size]
  if(this.floor)this.world.removeCollider(this.floor,true)
  this.floor=this.world.createCollider(R.ColliderDesc.cuboid(size[0]/(2*cm),1.2,size[1]/(2*cm)).setTranslation(origin[0],-1.2,origin[1]).setFriction(.65))
 }
 add(p,q,color=0,sleep=false){
  const body=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q).setLinearDamping(.12).setAngularDamping(.36).setCcdEnabled(true).setSleeping(sleep))
  const col=this.world.createCollider(R.ColliderDesc.cuboid(7.5,.5,1.5).setDensity(.000254).setFriction(.56).setRestitution(.075),body)
  const it={body,col,color,p:V().copy(p),q:Q().copy(q)}
  this.items.push(it)
  this.height=Math.max(this.height,p.y+extent(q).y)
  return it
 }
 remove(it){
  this.world.removeRigidBody(it.body)
  this.items.splice(this.items.indexOf(it),1)
  for(const a of this.items)if(a.p.distanceTo(it.p)<17)a.body.wakeUp()
 }
 update(){
  this.height=0
  for(let i=this.items.length-1;i>=0;i--){
   const it=this.items[i]
   it.p.copy(it.body.translation());it.q.copy(it.body.rotation())
   if(it.p.y < -75){this.remove(it);continue}
   this.height=Math.max(this.height,it.p.y+extent(it.q).y)
  }
 }
 step(n=1){for(let j=0;j<n;j++)this.world.step();this.update()}
 snapshot(){return {size:[...this.size],origin:[...this.origin],pieces:this.items.map(({p,q,color,body})=>[p.toArray(),q.toArray(),color,body.isSleeping(),Object.values(body.linvel()),Object.values(body.angvel())])}}
 load(s){
  this.size=s.size;this.origin=s.origin;this.reset()
  for(const [p,q,c,asleep,v,a] of s.pieces){
   const b=this.add(V(...p),Q().fromArray(q),c,asleep).body
   if(!asleep){b.setLinvel(V(...v),true);b.setAngvel(V(...a),true)}
  }
  this.step()
 }
 // Swept separating axes for a box travelling vertically. Flush lateral faces
 // are allowed so adjacent planks can be laid without jumping to the next level.
 drop(x,z,q,omit=null){
  let y=extent(q).y
  const basis=r=>[V(1,0,0),V(0,1,0),V(0,0,1)].map(u=>u.applyQuaternion(r))
  const a=basis(q),r=(u,b)=>7.5*Math.abs(u.dot(b[0]))+.5*Math.abs(u.dot(b[1]))+1.5*Math.abs(u.dot(b[2]))
  for(const it of this.items){
   if(it===omit||it.p.y+16<y||Math.abs(x-it.p.x)>16||Math.abs(z-it.p.z)>16)continue
   const b=basis(it.q),d=V(x-it.p.x,0,z-it.p.z)
   let low=-Infinity,high=Infinity
   for(const u of [...a,...b,...a.flatMap(v=>b.map(w=>V().crossVectors(v,w)))]){
    if(u.lengthSq()<1e-10)continue
    u.normalize()
    let h=r(u,a)+r(u,b),c=u.dot(d)
    if(Math.abs(u.y)<1e-5){
     if(Math.abs(c)>=h-.002){high=-Infinity;break}
    }else{
     let mid=it.p.y-c/u.y,dev=h/Math.abs(u.y)
     low=Math.max(low,mid-dev);high=Math.min(high,mid+dev)
     if(low>=high-.001)break
    }
   }
   if(high>low+.001)y=Math.max(high,y)
  }
  return V(x,y+.008,z)
 }
 example(){
  this.origin=[0,0];this.reset()
  const put=(x,y,z,alongZ=false,edge=false,color=0)=>this.add(V(x,y+(edge?1.5:.5),z),rotation([edge?90:0,alongZ?90:0,0]),color,true)
  const pair=(y,alongZ,edge=false,c=0,d=5.75)=>{
   for(const x of [-13.55,13.55])for(const s of [-d,d])put(x+(alongZ?s:0),y,alongZ?0:s,alongZ,edge,c)
  }
  for(const y of [0,6]){pair(y,true,true);pair(y+3,false,true)}
  pair(12,true)
  for(let x of [-15.02,0,15.02])for(let z of [-5.7,0,5.7])put(x,13,z)
  for(let i=-6;i<=6;i++)put(i*3.03,14,0,true)
  for(let x of [-15.02,0,15.02])for(let z of [-5.7,5.7])put(x,15,z,false,true)
  pair(18,true,true)
  pair(21,false,true)
  pair(24,true)
  pair(25,false,false,1)
  pair(26,true)
  pair(27,false,true)
  pair(30,true,true)
  pair(33,false)
  for(const x of [-13.55,13.55])for(let i=-2;i<=2;i++)put(x+i*3.03,34,0,true)
  pair(35,false,false,1)
  for(const x of [-13.55,13.55])for(let i=-1;i<=1;i++)put(x+i*5.7,36,0,true)
  this.step()
 }
}

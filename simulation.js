import {Game,init,V} from './engine.js'

// One transferable buffer per frame, ordered like the board at the last edit.
// Rows hold the original index, position, quaternion, velocities and sleep flag.
const stride=15
export function simulate(){
 const ready=init().then(()=>new Game())
 let timer
 self.onmessage=async({data:{revision,state}})=>{
  const game=await ready
  clearTimeout(timer)
  if(!state)return
  game.load(state,false)
  game.items.forEach((it,i)=>it.index=i)
  let clock=performance.now()
  function tick(){
   const now=performance.now()
   // Never build up a backlog of frames if a collision takes too long.
   clock=Math.max(clock+1000/60,now)
   game.step(2)
   const poses=new Float32Array(stride*game.items.length)
   let awake=0
   for(const [i,{index,p,q,body}] of game.items.entries()){
    const k=stride*i
    poses[k]=index;p.toArray(poses,k+1);q.toArray(poses,k+4)
    if(body.isSleeping()){poses[k+14]=1;continue}
    const v=body.linvel(),w=body.angvel()
    poses[k+8]=v.x;poses[k+9]=v.y;poses[k+10]=v.z
    poses[k+11]=w.x;poses[k+12]=w.y;poses[k+13]=w.z
    awake++
   }
   self.postMessage({revision,poses,height:game.height,awake},[poses.buffer])
   if(awake)timer=setTimeout(tick,Math.max(0,clock-performance.now()))
  }
  tick()
 }
}

// Reuse the standalone bundle, including Rapier's WASM, without a second
// download. If workers are disabled the animation loop runs the same engine.
export function simulation(game,source){
 let worker,revision=0,latest,objects
 const vector=V()
 try{
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
  try{worker=new Worker(url,{name:'Kapla – physique'})}finally{URL.revokeObjectURL(url)}
  worker.onmessage=({data})=>{if(data.revision===revision)latest=data}
  worker.onerror=()=>{worker.terminate();worker=null}
 }catch{return null}
 return {
  restart(){
   latest=null;revision++;this.moving=0
   objects=game.items.slice()
   const state=objects.some(it=>!it.body.isSleeping())?game.snapshot():null
   worker?.postMessage({revision,state})
   return !!state
  },
  moving:0,
  frame(n){
   if(!worker){
    game.step(Math.min(n,2))
    this.moving=game.items.filter(it=>!it.body.isSleeping()).length
    return this.moving>0
   }
   if(!latest)return
   const {poses,height,awake}=latest
   latest=null
   // Keep the editable board and undo snapshots aligned with the visible frame.
   let k=poses.length-stride
   for(let i=game.items.length-1;i>=0;i--){
    const it=game.items[i]
    if(k<0||it!==objects[poses[k]]){game.remove(it,false);continue}
    const {p,q,body}=it
    const sleep=poses[k+14]
    if(!sleep||!body.isSleeping()||p.x!==poses[k+1]||p.y!==poses[k+2]||p.z!==poses[k+3]||
       q.x!==poses[k+4]||q.y!==poses[k+5]||q.z!==poses[k+6]||q.w!==poses[k+7]){
     body.setTranslation(p.fromArray(poses,k+1),true)
     body.setRotation(q.fromArray(poses,k+4),true)
     if(sleep)body.sleep()
     else{
      body.setLinvel(vector.fromArray(poses,k+8),true)
      body.setAngvel(vector.fromArray(poses,k+11),true)
     }
    }
    k-=stride
   }
   this.moving=awake
   game.height=height
   return awake>0
  }
 }
}

import {init,Game,V,extent} from './engine.js'
import {models,loadModel} from './models.js'
await init()
for(const m of models){
 if(process.argv.length>2&&!process.argv.slice(2).includes(m.id))continue
 const g=new Game();loadModel(g,m)
 const original=g.items.map(it=>it.p.clone())
 const axes=g.items.map(it=>[V(7.5,0,0),V(0,.5,0),V(0,0,1.5)].map(v=>v.applyQuaternion(it.q)).filter(v=>Math.abs(v.y)<.01))
 function intersects(i,j){
  const delta=V().subVectors(original[i],original[j])
  const radius=(a,n)=>a.reduce((s,u)=>s+Math.abs(u.dot(n)),0)
  return [...axes[i],...axes[j]].every(a=>{
   const n=a.clone().normalize()
   return Math.abs(delta.dot(n))<radius(axes[i],n)+radius(axes[j],n)-.002
  })
 }
 const count=g.items.length
 const floating=[],overlap=[]
 for(let i=0;i<g.items.length;i++){
  const it=g.items[i]
  let supported=false
  for(let j=0;j<g.items.length;j++){
   const other=g.items[j]
   if(i===j||it.p.distanceToSquared(other.p)>242)continue
   const distance=Math.abs(it.p.y-other.p.y)-extent(it.q).y-extent(other.q).y
   if(distance>.003||!intersects(i,j))continue
   if(distance<-.003)overlap.push([i,j,distance.toFixed(2)])
   if(other.p.y<it.p.y)supported=true
  }
  if(!supported&&it.p.y>extent(it.q).y+.003)floating.push(i)
  it.body.wakeUp()
 }
 console.log(m.id,count,'height',g.height,'floating',floating.length,floating.slice(0,8),'overlaps',overlap.length,overlap.slice(0,3))
 let max=0
 for(let n=0;n<12;n++){
  g.step(60)
  const moved=g.items.map((it,j)=>it.p.distanceTo(original[j]))
  max=Math.max(...moved)
  console.log(m.id,(n+1)*.5,g.height.toFixed(2),g.items.length,'max',max.toFixed(3),'index',moved.indexOf(max),'drift',moved.filter(d=>d>.5).length,'asleep',g.items.filter(i=>i.body.isSleeping()).length)
  if(max>3||g.items.every(it=>it.body.isSleeping()))break
 }
 if(floating.length||overlap.length||max>1||!g.items.every(it=>it.body.isSleeping())||g.items.length!==count)process.exitCode=1
 g.world.free()
}

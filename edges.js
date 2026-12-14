import {cm} from './engine.js'
const distance=(p,a,b)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1]
 const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)))
 return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
}
export function boardEdges(view,game,{clear,commit}){
 const c=view.canvas,label=document.querySelector('#measure'),lines=document.querySelectorAll('#edges path')
 let drag=null,visible=false
 function outline(size,origin){
  const [a,b]=size.map(n=>n/(2*cm)),[x,z]=origin
  const p=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+u,z+v])
  const thick=Math.min(2.4,a/5,b/5)+.23
  return p.map(([u,v],i)=>{
   const [s,t]=p[(i+1)%4]
   return {i,axis:(i+1)%2,sign:i===0||i===3?-1:1,
    a:view.project(u,v),b:view.project(s,t),bottomA:view.project(u,v,-thick),bottomB:view.project(s,t,-thick)}
  })
 }
 function detect(e){
  const edges=outline(game.size,game.origin),p=[e.x,e.y],r=e.pointerType==='touch'?16:9
  const corner=edges.findIndex(({a})=>Math.hypot(p[0]-a[0],p[1]-a[1])<r*1.6)
  if(corner!==-1)return [corner,(corner+3)%4]
  let best=r,result=[]
  for(const edge of edges){
   const {i,a,b,bottomA,bottomB}=edge
   const near=bottomA[1]-a[1]
   const front=(b[0]-a[0])<0
   let d=distance(p,a,b)
   if(front&&near>0){
    const t=Math.max(0,Math.min(1,(p[0]-a[0])/(b[0]-a[0])))
    const drop=Math.max(0,Math.min(near,p[1]-a[1]-t*(b[1]-a[1])))
    d=Math.min(d,distance([p[0],p[1]-drop],a,b),distance(p,bottomA,bottomB))
   }
   if(d<best){best=d;result=[i]}
  }
  return result
 }
 function show(e,indices,size=game.size,origin=game.origin){
  const edges=outline(size,origin),path=indices.map(i=>'M'+edges[i].a+'L'+edges[i].b).join(' ')
  for(const l of lines)l.setAttribute('d',path)
  const {a,b}=edges[indices[0]]
  let angle=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2
  if(indices.length===2){
   const middle=view.project(...origin)
   angle=Math.atan2(a[1]-middle[1],a[0]-middle[0])
  }
  c.style.cursor=['ew-resize','nwse-resize','ns-resize','nesw-resize'][(Math.round(angle*4/Math.PI)+8)%4]
  label.textContent=size.join(' × ')+' cm'+(drag?'':' · Glisser')
  label.hidden=false
  label.style.left=Math.max(8,Math.min(innerWidth-label.offsetWidth-8,e.x-label.offsetWidth/2))+'px'
  label.style.top=(e.y<65?e.y+22:e.y-55)+'px'
  visible=true
 }
 function hide(){
  if(!visible)return
  for(const l of lines)l.removeAttribute('d')
  label.hidden=true;c.style.removeProperty('cursor');visible=false
 }
 function hover(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey){hide();return false}
  const indices=detect(e)
  if(!indices.length||view.hit(e.x,e.y)?.it){hide();return false}
  clear();show(e,indices);return true
 }
 function begin(e){
  if(drag){e.stopImmediatePropagation();return}
  if(!e.isPrimary||e.button!==0||!hover(e))return
  e.preventDefault();e.stopImmediatePropagation()
  c.setPointerCapture(e.pointerId)
  const indices=detect(e),edges=outline(game.size,game.origin)
  const p=view.project(0,0),x=view.project(1,0),z=view.project(0,1)
  const a=x[0]-p[0],b=z[0]-p[0],d=x[1]-p[1],f=z[1]-p[1]
  drag={id:e.pointerId,x:e.x,y:e.y,indices,sides:indices.map(i=>edges[i]),size:[...game.size],origin:[...game.origin],
   // Invert the projected board axes once, using the camera at pointer-down.
   delta:(u,v)=>[(f*u-b*v)/(a*f-b*d),(a*v-d*u)/(a*f-b*d)]}
  show(e,indices)
 }
 function move(e){
  if(!drag)return
  e.stopImmediatePropagation()
  if(e.pointerId!==drag.id)return
  const dx=e.x-drag.x,dy=e.y-drag.y
  const diff=drag.delta(dx,dy)
  let changed=false
  for(const {axis,sign} of drag.sides){
   const n=Math.max(12,Math.round(game.size[axis]+sign*cm*diff[axis]))
   if(n!==drag.size[axis])changed=true
   drag.size[axis]=n;drag.origin[axis]=game.origin[axis]+sign*(n-game.size[axis])/(2*cm)
  }
  if(changed){
   view.base(true,drag.size,drag.origin);view.sync();view.render(true)
  }
  show(e,drag.indices,drag.size,drag.origin)
 }
 function finish(cancel=false){
  if(!drag)return
  const {id,size,origin}=drag;drag=null
  if(c.hasPointerCapture(id))c.releasePointerCapture(id)
  hide()
  if(!cancel&&size.some((n,i)=>n!==game.size[i]))commit(size,origin)
  else{view.base();view.sync();view.render(true)}
 }
 c.addEventListener('pointerdown',begin,true)
 c.addEventListener('pointermove',move,true)
 c.addEventListener('pointerup',e=>{
  if(!drag)return
  e.stopImmediatePropagation()
  if(e.pointerId===drag.id){move(e);finish()}
 },true)
 for(const name of ['pointercancel','lostpointercapture'])c.addEventListener(name,e=>{if(drag?.id===e.pointerId)finish(true)},true)
 c.addEventListener('pointerleave',()=>{if(!drag)hide()})
 for(const name of ['blur','resize'])window.addEventListener(name,()=>{finish(true);hide()})
 return {hover,hide,cancel:()=>finish(true),get active(){return !!drag}}
}

import {ambient} from './ao.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {V,Q,cm,extent} from './engine.js'
const palette=[0xffcf8d,0xe85239,0xffbb27,0x44b684,0x448de8,0xa37ade]
function grain(){
 const c=document.createElement('canvas'),w=c.width=1024,h=c.height=256,ctx=c.getContext('2d')
 let seed=3656
 const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
 const img=ctx.createImageData(w,h)
 const tone=Array.from({length:350},()=>rand())
 const {sin,cos,PI}=Math
 for(let x=0;x<w;x++){
  const t=x/w*PI*2
  for(let y=0;y<h;y++){
   let l=y+4*sin(t+y*.042)+2.3*sin(2*t+y*.06)+.6*cos(5*t+y*.02)+.26*rand()
   let ph=sin(1.09*l+sin(.51*l)+.65*cos(l*.32)+.25*sin(3*t+y*.05))
   let k=249-13*tone[Math.floor(l+30)]-29*Math.pow((ph+1)/2,6)-5*cos(.21*l)-rand()*9
   img.data.set([k+6,k,k-7,255],(y*w+x)*4)
  }
 }
 ctx.putImageData(img,0,0)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
export function createView(canvas,g){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1000)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const draw=ambient(renderer)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const sun=new T.DirectionalLight(0xfff4e3,2.28)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 sun.shadow.bias=-.00015;sun.shadow.normalBias=.035
 const sky=new T.HemisphereLight(0xfff9f4,0xe7c8b7,1.39)
 const fill=new T.DirectionalLight(0xe3f4ff,.28);fill.position.set(1,1,-1)
 scene.add(sun,sun.target,sky,fill)
 const ctl=new OrbitControls(camera,canvas)
 ctl.minPolarAngle=.01;ctl.maxPolarAngle=Math.PI*.492;ctl.zoomSpeed=1.2
 ctl.mouseButtons={LEFT:T.MOUSE.ROTATE,MIDDLE:T.MOUSE.PAN,RIGHT:T.MOUSE.PAN}
 ctl.touches={ONE:T.TOUCH.ROTATE,TWO:T.TOUCH.DOLLY_PAN}
 const tex=grain()
 const wood=new T.MeshStandardMaterial({map:tex,roughness:.79})
 wood.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
  #ifdef USE_INSTANCING
   vMapUv+=vec2(fract(float(gl_InstanceID)*.614),fract(float(gl_InstanceID)*.712));
  #endif`)
 }
 const geom=new RoundedBoxGeometry(15,1,3,1,.079)
 const simple=new T.BoxGeometry(15,1,3)
 let fast=false
 function quality(motion){
  if(motion===fast)return
  fast=motion
  pieces.geometry=fast?simple:geom
  renderer.setPixelRatio(fast?1:Math.min(2,Math.max(1.35,devicePixelRatio)))
 }
 let pieces,board,grid,shadow
 function alloc(n){
  if(pieces){scene.remove(pieces);pieces.dispose()}
  pieces=new T.InstancedMesh(fast?simple:geom,wood,n);pieces.castShadow=pieces.receiveShadow=true
  pieces.frustumCulled=false;scene.add(pieces)
 }
 alloc(256)
 const ghost=new T.Mesh(geom,new T.MeshStandardMaterial({map:tex,transparent:true,opacity:.73,roughness:.8,depthWrite:false}))
 const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(15.04,1.04,3.04)),new T.LineBasicMaterial({color:0x007e76,transparent:true,opacity:.95}))
 ghost.add(outline);ghost.visible=false;scene.add(ghost)
 const tableTex=tex.clone();tableTex.repeat.set(1.3,6)
 const tableMat=new T.MeshStandardMaterial({map:tableTex,color:0xffe6bd,roughness:.9})
 const topMat=new T.MeshStandardMaterial({color:0xfbf5e9,roughness:1})
 const gridMat=new T.LineBasicMaterial({color:0xac8861,transparent:true,opacity:.33})
 const shadeTex=(()=>{
  let c=document.createElement('canvas');c.width=c.height=256
  let ctx=c.getContext('2d');ctx.filter='blur(18px)';ctx.fillRect(34,34,188,188)
  return new T.CanvasTexture(c)
 })()
 const shadeMat=new T.MeshBasicMaterial({color:0x703000,map:shadeTex,transparent:true,opacity:.22,depthWrite:false})
 function base(show=true,size=g.size,origin=g.origin){
  if(board){scene.remove(board);board.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()})}
  const [a,b]=size.map(n=>n/cm)
  board=new T.Group();board.position.set(origin[0],0,origin[1]);scene.add(board)
  const thick=Math.min(2.4,a/10,b/10)
  const side=new T.Mesh(new RoundedBoxGeometry(a,thick,b,4,.52),tableMat)
  side.position.y=-thick/2-.23;board.add(side)
  const top=new T.Mesh(new RoundedBoxGeometry(a-.36,.52,b-.36,3,.25),topMat)
  top.position.y=-.26;top.receiveShadow=true;board.add(top)
  const points=[],pitch=3*Math.max(1,Math.ceil(Math.max(a,b)/1800))
  for(let i=0;i<a/2-.65;i+=pitch)for(let s of i?[1,-1]:[1])points.push(V(s*i,.006,-b/2+.63),V(s*i,.006,b/2-.63))
  for(let i=0;i<b/2-.65;i+=pitch)for(let s of i?[1,-1]:[1])points.push(V(-a/2+.63,.006,s*i),V(a/2-.63,.006,s*i))
  grid=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),gridMat)
  grid.visible=show;board.add(grid)
  shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1),shadeMat,pieces.instanceMatrix.count)
  shadow.frustumCulled=false;board.add(shadow)
 }
 const temp=new T.Object3D(),col=new T.Color(),up=V(0,1,0)
 let focus=null,del=false
 function sync(){
  if(g.items.length>pieces.instanceMatrix.count){alloc(pieces.instanceMatrix.count*2+g.items.length);base(grid.visible)}
  pieces.count=g.items.length;shadow.count=0
  g.items.forEach((it,i)=>{
   temp.position.copy(it.p);temp.quaternion.copy(it.q);temp.scale.setScalar(1);temp.updateMatrix()
   pieces.setMatrixAt(i,temp.matrix)
   col.setHex(palette[it.color]).multiplyScalar(it.color?1:1-.08*(1+Math.sin(i*42.1)))
   if(it===focus)col.lerp(new T.Color(del?0xff293a:0x10f5c5),.67)
   pieces.setColorAt(i,col)
   const gap=it.p.y-extent(it.q).y
   if(gap<4&&gap>-.5&&Math.abs(it.p.x-board.position.x)<board.children[0].geometry.parameters.width/2-2&&Math.abs(it.p.z-board.position.z)<board.children[0].geometry.parameters.depth/2-2){
    let axis=V(1,0,0).applyQuaternion(it.q),v=V(0,0,1).applyQuaternion(it.q)
    let len=Math.hypot(axis.x,axis.z)
    temp.position.set(it.p.x-board.position.x,.014,it.p.z-board.position.z)
    temp.rotation.set(-Math.PI/2,-Math.atan2(axis.z,axis.x),0,'YXZ')
    temp.scale.set(15*len*1.35+2,1.4+3.4*Math.hypot(v.x,v.z),1)
    temp.updateMatrix();shadow.setMatrixAt(shadow.count++,temp.matrix)
   }
  })
  shadow.instanceMatrix.needsUpdate=true
  pieces.boundingSphere=null;pieces.instanceMatrix.needsUpdate=true
  if(pieces.instanceColor)pieces.instanceColor.needsUpdate=true
  const d=Math.max(42,...g.size.map(n=>n/cm*.74),g.height)
  sun.position.set(-d,d*1.95,d*1.5)
  Object.assign(sun.shadow.camera,{left:-d,right:d,bottom:-d,top:d,near:.1,far:d*4})
  sun.shadow.camera.updateProjectionMatrix()
 }
 let dirty=true
 ctl.addEventListener('change',()=>dirty=true)
 function fit(reset=true){
  const w=innerWidth,h=innerHeight
  const mobile=w<=680&&h>500,compact=w<=870||h<=590
  const [a,b]=g.size.map(n=>n/cm)
  const span=a*.866+b*.5,depth=a*.5+b*.866
  const available=mobile?.92:compact?.88:.86
  const padding=mobile?142:compact?73:w<=1100?98:111
  const usable=Math.max(h*.5,h-2*padding)
  let upper=.212*depth
  const bottom=-.212*depth-2.7
  for(const {p,q} of g.items){
   const e=extent(q)
   upper=Math.max(upper,.906*(p.y+e.y)-.423*((p.x-g.origin[0]-e.x)*.5+(p.z-g.origin[1]-e.z)*.866))
  }
  const size=Math.max(span*h/(w*available),(upper-bottom+4)*h/usable)
  const offset=0
  camera.left=-size*(w/2-offset)/h;camera.right=size*(w/2+offset)/h
  camera.top=size*.5;camera.bottom=-size*.5
  ctl.maxZoom=Math.max(size/6,12);ctl.minZoom=.12
  if(reset){
   camera.zoom=1
   const target=(upper+bottom)/(2*.906)
   ctl.target.set(g.origin[0],target,g.origin[1])
   camera.position.copy(ctl.target).add(V(.453,.423,.785).normalize().multiplyScalar(Math.max(320,size*2)))
  }
  camera.far=Math.max(1000,size*10,camera.position.length()*3);camera.updateProjectionMatrix()
  camera.clearViewOffset()
  renderer.setPixelRatio(fast?1:Math.min(2,Math.max(1.35,devicePixelRatio)))
  renderer.setSize(w,h,false)
  ctl.update();dirty=true
 }
 const ray=new T.Raycaster(),plane=new T.Plane(up,0)
 const bounds=new T.Box3(V(-7.5,-.5,-1.5),V(7.5,.5,1.5))
 const local=new T.Ray(),inv=Q(),impact=V()
 function hit(x,y){
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera)
  // Test local boxes instead of the bevel triangles on every pointer event.
  let distance=Infinity,nearest=null
  for(const it of g.items){
   if(ray.ray.distanceSqToPoint(it.p)>60)continue
   inv.copy(it.q).invert()
   local.origin.copy(ray.ray.origin).sub(it.p).applyQuaternion(inv)
   local.direction.copy(ray.ray.direction).applyQuaternion(inv)
   if(!local.intersectBox(bounds,impact))continue
   const d=impact.distanceTo(local.origin)
   if(d<distance){distance=d;nearest=it}
  }
  if(nearest)return {it:nearest,p:ray.ray.at(distance,V())}
  let p=ray.ray.intersectPlane(plane,V())
  if(p&&Math.abs(p.x-g.origin[0])<g.size[0]/cm/2&&Math.abs(p.z-g.origin[1])<g.size[1]/cm/2)return {p}
 }
 function project(x,z,y=0){
  camera.updateMatrixWorld()
  const p=V(x,y,z).project(camera)
  return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
 }
 // Gallery thumbnails are rendered from the actual plans without changing
 // the active world, its camera or its physics state.
 function thumbnail({pieces:parts}){
  const w=540,h=360
  const mini=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.1,700)
  const blocks=new T.InstancedMesh(geom,wood,parts.length)
  blocks.castShadow=blocks.receiveShadow=true
  const key=new T.DirectionalLight(0xfff8ea,2.4)
  key.position.set(-80,210,120)
  key.castShadow=true;key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-110,right:110,bottom:-110,top:110,near:1,far:500})
  key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.09
  mini.add(blocks,key,new T.HemisphereLight(0xfff9f4,0xe7c8b7,1.56))
  eye.position.set(145,125,240);eye.lookAt(0,0,0);eye.updateMatrixWorld()
  const box=new T.Box3()
  parts.forEach(({p,q,color},i)=>{
   temp.position.copy(p);temp.quaternion.copy(q);temp.scale.setScalar(1);temp.updateMatrix()
   blocks.setMatrixAt(i,temp.matrix)
   blocks.setColorAt(i,col.setHex(palette[color]).multiplyScalar(color?1:.92-.08*Math.sin(i*42.1)))
   for(const a of [-7.5,7.5])for(const b of [-.5,.5])for(const c of [-1.5,1.5])
    box.expandByPoint(V(a,b,c).applyMatrix4(temp.matrix).applyMatrix4(eye.matrixWorldInverse))
  })
  const centre=box.getCenter(V()),span=box.getSize(V()),d=Math.max(span.y,span.x*h/w)*.55
  Object.assign(eye,{left:centre.x-d*w/h,right:centre.x+d*w/h,top:centre.y+d,bottom:centre.y-d})
  eye.updateProjectionMatrix()
  const target=new T.WebGLRenderTarget(w,h,{samples:4,colorSpace:T.SRGBColorSpace})
  renderer.setRenderTarget(target);renderer.render(mini,eye);renderer.setRenderTarget(null)
  const pixels=new Uint8Array(w*h*4),image=document.createElement('canvas')
  renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
  image.width=w;image.height=h
  const ctx=image.getContext('2d'),out=ctx.createImageData(w,h)
  for(let y=0;y<h;y++)out.data.set(pixels.subarray(4*y*w,4*(y+1)*w),4*(h-1-y)*w)
  ctx.putImageData(out,0,0)
  target.dispose();blocks.dispose();key.shadow.dispose()
  return image
 }
 base();sync();fit()
 return {canvas,ctl,fit,hit,base,sync,ghost,tex,project,thumbnail,
  hover(it,d){if(it!==focus||d!==del){focus=it;del=d;sync();dirty=true}},
  preview(p,q,c){ghost.visible=!!p;if(p){ghost.position.copy(p);ghost.quaternion.copy(q);ghost.material.color.setHex(palette[c])}dirty=true},
  render(force,motion=false){
   if(!force&&!dirty)return
   quality(motion)
   if(fast)renderer.render(scene,camera)
   else draw(scene,camera)
   dirty=false
  },
  zoom(s){camera.zoom=T.MathUtils.clamp(camera.zoom*s,ctl.minZoom,ctl.maxZoom);camera.updateProjectionMatrix();dirty=true}
 }
}

import {models,blueprint,loadModel} from './models.js'
import {boardEdges} from './edges.js'
import {LayoutGrid,Plus,Minus,Layers,Ruler,RotateCcw,Eraser,Check,Scan,CircleHelp,X} from 'lucide'
import {Euler,Quaternion} from 'three'
import {Game,cm,init} from './engine.js'
import {createView} from './view.js'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const icons={LayoutGrid,Plus,Minus,Layers,Ruler,RotateCcw,Eraser,Check,Scan,CircleHelp,X}
function drawIcons(){
 for(const i of all('i[data-i]:empty')){
  i.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[i.dataset.i].map(([n,a])=>'<'+n+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+' />').join('')+'</svg>'
 }
 for(const b of all('button[title]'))b.setAttribute('aria-label',b.title)
}
let g,edges,lastPointer
function rotation([x,y,z]){
 return new Quaternion().setFromEuler(new Euler(x*Math.PI/180,y*Math.PI/180,z*Math.PI/180,'YZX'))
}
let axes=[0,0,0],color=0,mode='place',moving=null,view,toastTimer,drag,point,preview,touched,active=true
const history=[],future=[]
let anchor=null
let current=models.at(-1)
const previews=new Map()
function loadConstruction(model){
 save()
 if(model){current=model;loadModel(g,model)}else g.reset()
 tool('place');axes=[0,0,0];choose(0);lastPointer=null
 view.base();view.fit();refresh();close()
 notice(model?model.name+' · '+g.items.length+' pièces':'Plateau vide · Cliquez pour poser la première pièce')
}
function gallery(){
 $('#dialog').classList.add('gallery')
 modal('Modèles',`<p>Choisissez une construction à charger sur le plateau.</p><div class="catalog"></div>`)
 for(const model of models){
  const button=document.createElement('button')
  const data=blueprint(model)
  button.className='model'
  button.innerHTML=`<span class="picture"></span><strong>${model.name}</strong><small>${data.pieces.length} pièces · ${pretty(data.height*cm)} cm</small>`
  button.onclick=()=>loadConstruction(model)
  $('.catalog').append(button)
  const frame=button.firstElementChild
  function picture(){
   if(!frame.isConnected||!$('#dialog').open)return
   if(!previews.has(model.id))previews.set(model.id,view.thumbnail(data))
   frame.append(previews.get(model.id))
  }
  if(previews.has(model.id))picture()
  else requestAnimationFrame(picture)
 }
}
const pretty=n=>Number(n.toFixed(2)).toLocaleString('fr-FR')
function notice(msg,ms=2200){
 $('#notice').textContent=msg;$('#notice').style.opacity=msg?1:0;clearTimeout(toastTimer)
 if(ms)toastTimer=setTimeout(()=>notice('',0),ms)
}
function status(){
 const h=g.height*cm
 const txt=h>=100?(h/100).toLocaleString('fr-FR',{maximumFractionDigits:4})+' m':pretty(h)+' cm'
 if($('#height').textContent!==txt)$('#height').textContent=txt
 $('#count').textContent=g.items.length
}
function save(){history.push({...g.snapshot(),model:current});if(history.length>60)history.shift();future.length=0;active=true}
function restore(from,to){
 if(!from.length)return
 to.push({...g.snapshot(),model:current});const s=from.pop()
 const changeView=current!==s.model||s.size.some((n,i)=>n!==g.size[i]||s.origin[i]!==g.origin[i])
 current=s.model
 g.load(s);view.base();if(changeView)view.fit()
 tool('place');refresh()
}
function refresh(){active=true;view.sync();status();view.render(true)}
function turn(axis,amount){
 if(mode==='delete')tool('place')
 if(axis===null)axes=[0,0,0]
 else axes[axis]=(axes[axis]+amount+360)%360
 if(point||lastPointer)aim(point||lastPointer)
 const name=['Tranche','Pivot','Inclinaison'][axis]
 notice(axis===null?'À plat':name+' · '+pretty(axes[axis])+'°',900)
}
function choose(i){
 color=i
 all('#colors button').forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j)})
 if(point)aim(point)
}
function clear(){
 view.preview();view.hover(null,false);preview=null;point=null;touched=null
}
function tool(t){
 mode=t;moving=null;anchor=null;clear();notice('',0)
 $('#remove').setAttribute('aria-pressed',mode==='delete')
 view.canvas.style.cursor=t==='place'?'crosshair':t==='move'?'move':'pointer'
 if(mode==='delete')notice('Cliquez pour retirer · Échap pour revenir à la pose')
 if(mode==='move')notice('Cliquez sur une pièce, puis à sa nouvelle position')
}
function removeMode(){tool(mode==='delete'?'place':'delete')}
function aim(o){
 point=o
 const h=view.hit(o.x,o.y)
 preview=null
 if(!h){view.preview();view.hover(null,false);return}
 if(mode==='delete'||mode==='move'&&!moving){
  view.hover(h.it,mode==='delete');view.preview();return
 }
 let {x,z}=h.p
 if(!o.altKey){
  const round=n=>Math.round(n*2)/2
  x=round(x);z=round(z)
  if(h.it&&h.it!==moving){
   if(Math.abs(x-h.it.p.x)<.65)x=h.it.p.x
   if(Math.abs(z-h.it.p.z)<.65)z=h.it.p.z
  }
 }
 if(mode==='place'&&anchor&&!o.altKey&&Math.hypot(anchor.x-o.x,anchor.y-o.y)<3){
  x=anchor.u;z=anchor.v
 }
 const q=rotation(axes),p=g.drop(x,z,q,moving)
 preview={p,q}
 view.hover(moving,false);view.preview(p,q,color)
}
function act(o){
 const hit=view.hit(o.x,o.y)
 if(!hit){if(moving)tool('move');return}
 if(mode==='delete'){
  if(!hit.it)return
  save();g.remove(hit.it);g.update()
 }else if(mode==='move'&&!moving){
  if(!hit.it){notice('Choisissez une planchette à déplacer.');return}
  moving=hit.it;const a=new Euler().setFromQuaternion(moving.q,'YZX')
  axes=[a.x,a.y,a.z].map(n=>Math.round(n*180/Math.PI*100)/100)
  choose(moving.color);view.hover(moving,false)
  notice('Cliquez pour déposer la pièce · Échap pour annuler',0);return
 }else{
  if(!preview)return
  save()
  if(moving){g.remove(moving);moving=null;notice('',0)}
  g.add(preview.p,preview.q,color)
  anchor=mode==='place'?{x:o.x,y:o.y,u:preview.p.x,v:preview.p.z}:null
 }
 clear();refresh()
}
function modal(title,html){
 clear();$('#title').textContent=title;$('#body').innerHTML=html;$('#dialog').showModal()
}
function close(){$('#dialog').close()}
function ui(){
 const colors=['#edbd82','#e75a49','#ffbc32','#52b689','#548feb','#a681dc']
 ;['Bois naturel','Rouge corail','Jaune soleil','Vert menthe','Bleu','Violet'].forEach((name,i)=>{
  let b=document.createElement('button');b.title=name;b.innerHTML='<i data-i="Check"></i>';b.style.background=colors[i]
  if(!i){b.style.backgroundImage='url('+view.tex.image.toDataURL()+')';b.style.backgroundSize='360px 90px';b.style.backgroundBlendMode='multiply'}
  b.onclick=()=>{if(mode==='delete')tool('place');choose(i)}
  $('#colors').append(b)
 })
 choose(0);drawIcons()
 $('#models').onclick=gallery
 $('#dialog').onclose=()=>$('#dialog').classList.remove('gallery')
 $('#remove').onclick=removeMode
 $('#center').onclick=()=>{anchor=null;view.fit()}
 $('#in').onclick=()=>{anchor=null;view.zoom(1.23)}
 $('#out').onclick=()=>{anchor=null;view.zoom(1/1.23)}
 $('#close').onclick=close
 $('#dialog').onclick=e=>{
  const bounds=$('#dialog').getBoundingClientRect()
  if(e.target===$('#dialog')&&(e.x<bounds.left||e.x>bounds.right||e.y<bounds.top||e.y>bounds.bottom))close()
 }
 $('#reset').onclick=()=>{
  modal('Réinitialiser',`<p>Repartez de zéro ou retrouvez votre dernier modèle.</p><button class="primary" id="empty">Vider le plateau</button><button id="model">Recharger · ${current.name}</button>`)
  $('#empty').onclick=()=>loadConstruction(null)
  $('#model').onclick=()=>loadConstruction(current)
 }
 $('#help').onclick=()=>modal('Commandes',`<p><b>Poser</b> · Cliquez sur le plateau ou une pièce. Cliquez plusieurs fois au même endroit pour empiler. Alt désactive l’aimantation.</p>
 <p><b>Tourner</b> · ← et → font pivoter à plat. ↑ et ↓ redressent ou couchent la pièce. La molette fait rouler la pièce. Les flèches et la molette tournent par pas de 15°. Gardez une flèche enfoncée pour continuer à tourner. Maintenez Maj pour ajuster au degré près. La touche 0 remet à plat.</p>
 <p><b>Plateau</b> · Faites glisser un bord pour modifier une dimension ou un coin pour modifier les deux. Au relâchement, les pièces sans appui tombent. Échap annule le geste.</p>
 <p><b>Retirer</b> · Activez Retirer, puis cliquez sur les pièces. Un second clic sur Retirer ou Échap réactive la pose. M permet de déplacer une pièce en deux clics. Ctrl ou ⌘ + Z annule la dernière action.</p>
 <p><b>Caméra</b> · Glissez pour tourner, avec le bouton droit pour décaler la vue. Utilisez + et − pour zoomer et F pour recentrer.</p>
 <p><b>Écran tactile</b> · Touchez une fois pour viser, une seconde fois pour poser. Faites glisser le doigt sur une pastille de couleur pour orienter la pièce. Pincez à deux doigts pour zoomer.</p>
 <p><b>Échelle</b> · Une pièce mesure 11,7 × 2,34 × 0,78 cm. La hauteur est mesurée depuis le plateau.</p><p class="credit">Jeu indépendant sans affiliation avec la marque KAPLA. Les monuments sont des interprétations en planchettes.</p>`)
 const c=view.canvas
 edges=boardEdges(view,g,{clear:()=>{drag=null;lastPointer=null;clear()},commit:(size,origin)=>{
  save();g.resize(size,origin);view.base();anchor=null;refresh()
  notice('Plateau · '+size.join(' × ')+' cm',1300)
 }})
 const step=fine=>fine?1:15
 const keys={arrowleft:[1,1],arrowright:[1,-1],arrowup:[2,1],arrowdown:[2,-1]}
 let held='',timer,fine=false
 function stopTurning(){clearTimeout(timer);held=''}
 function repeatTurn(){
  if(!held||document.hidden||$('#dialog').open||edges.active)return stopTurning()
  const [axis,direction]=keys[held]
  turn(axis,direction*step(fine))
  timer=setTimeout(repeatTurn,130)
 }
 window.addEventListener('blur',stopTurning)
 document.addEventListener('visibilitychange',stopTurning)
 window.addEventListener('keyup',e=>{
  fine=e.shiftKey
  if(e.key.toLowerCase()===held)stopTurning()
 })
 window.addEventListener('keydown',e=>{
  fine=e.shiftKey
  if(e.ctrlKey||e.metaKey||e.key==='Escape'||e.key==='0')stopTurning()
  if($('#dialog').open)return
  const k=e.key.toLowerCase()
  if(edges.active){if(k==='escape')edges.cancel();return}
  if(e.ctrlKey||e.metaKey){
   if(k==='z'){e.preventDefault();e.shiftKey?restore(future,history):restore(history,future)}
   return
  }
  if(k==='escape'||k==='p'){tool('place');return}
  if(Object.hasOwn(keys,k)){
   e.preventDefault()
   if(e.repeat)return
   stopTurning()
   held=k
   const [axis,direction]=keys[k]
   turn(axis,direction*step(fine))
   timer=setTimeout(repeatTurn,300)
  }
  if(k==='0')turn(null)
  if(k==='r')turn(1,e.shiftKey?1:90)
  if(k==='f'){$('#center').click();clear()}
  if(k==='m')tool('move')
  if(k==='s'&&!e.repeat)removeMode()
 })
 let lastWheel=0,wheelDelta=0
 c.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return
  e.stopImmediatePropagation();e.preventDefault()
  if(edges.active||drag)return
  edges.hide()
  const delta=e.deltaY||e.deltaX
  if(!delta)return
  const now=performance.now()
  if(now-lastWheel>160||Math.sign(delta)!==Math.sign(wheelDelta))wheelDelta=0
  lastWheel=now
  wheelDelta+=e.deltaMode===0?delta:delta*40
  if(Math.abs(wheelDelta)<30)return
  point=lastPointer=e
  turn(0,-Math.sign(wheelDelta)*step(e.shiftKey));wheelDelta=0
 },{capture:true,passive:false})
 view.ctl.addEventListener('change',()=>{anchor=null;edges.hide()})
 let swipe
 $('#colors').addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'){swipe={x:e.x,y:e.y};e.target.setPointerCapture(e.pointerId)}
 })
 $('#colors').addEventListener('pointerup',e=>{
  if(!swipe)return
  const dx=e.x-swipe.x,dy=e.y-swipe.y
  swipe=null
  if(Math.max(Math.abs(dx),Math.abs(dy))>20){
   if(Math.abs(dx)>Math.abs(dy))turn(1,-90*Math.sign(dx))
   else turn(2,-90*Math.sign(dy))
  }
 })
 c.addEventListener('pointerdown',e=>{
  edges.hide()
  if(!e.isPrimary||e.button!==0||e.ctrlKey||e.shiftKey||e.metaKey){drag=null;clear();return}
  drag={x:e.clientX,y:e.clientY}
 })
 c.addEventListener('pointermove',e=>{
  if(e.buttons){
   if(drag&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>5){drag=null;clear()}
  }else if(e.pointerType!=='touch'&&!edges.hover(e)){lastPointer=e;aim(e)}
 })
 c.addEventListener('pointerup',e=>{
  if(!drag||Math.hypot(drag.x-e.x,drag.y-e.y)>6)return
  drag=null;lastPointer=e;aim(e)
  if(e.pointerType==='touch'&&(mode==='place'||moving)&&preview&&(!touched||Math.hypot(touched.x-e.x,touched.y-e.y)>24)){
   touched={x:e.x,y:e.y};notice('Touchez à nouveau pour poser');return
  }
  act(e)
 })
 c.addEventListener('pointercancel',()=>{drag=null;clear()})
 c.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&!e.buttons){lastPointer=null;clear()}})
 c.addEventListener('wheel',()=>{lastPointer=null;clear()},{passive:true})
 window.addEventListener('resize',()=>{clear();view.fit(false)})
}
async function start(){
 await init()
 g=new Game();g.example()
 current.data={pieces:g.items.map(({p,q,color})=>({p:p.clone(),q:q.clone(),color})),size:[...g.size],height:g.height}
 current=models.find(m=>m.id===location.hash.slice(1))||current
 if(current.build)loadModel(g,current)
 view=createView($('#scene'),g)
 ui();status();$('#load').remove()
 let last=performance.now(),acc=0
 function frame(t){
  acc+=Math.max(0,Math.min((t-last)/1000,.065));last=t
  const n=Math.floor(acc*120);acc-=n/120
  let change=active&&n>0&&!edges.active
  if(change){
   g.step(n);view.sync();status()
   active=g.items.some(it=>!it.body.isSleeping())
   if(moving&&!g.items.includes(moving))tool(mode)
  }
  view.render(change)
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
start().catch(e=>{console.error(e);$('#load').textContent='Impossible de démarrer la 3D. Vérifiez que WebGL 2 est activé dans le navigateur.'})

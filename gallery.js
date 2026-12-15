import {createClient} from '@supabase/supabase-js'
import {url,publishableKey} from './public-config.js'
import {V,Q,cm,extent} from './engine.js'
import {models,blueprint} from './models.js'

const $=s=>document.querySelector(s)
const categories={popular:'Populaires',recent:'Nouveautés',official:'Officiels',mine:'Mes modèles'}
const number=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2})
const details=data=>data.pieces.length+' pièce'+(data.pieces.length>1?'s':'')+' · '+number(data.height*cm)+' cm'
let client,signingIn
function db(){
 if(!client)client=createClient(url,publishableKey,{
  auth:{detectSessionInUrl:false,storageKey:'kapla:gallery:v1'},
  global:{fetch:(input,options={})=>fetch(input,{...options,signal:options.signal||AbortSignal.timeout(14000)})}
 })
 return client
}
async function identity(){
 const {data,error}=await db().auth.getSession()
 if(error)throw error
 if(data.session)return
 if(!signingIn)signingIn=db().auth.signInAnonymously().finally(()=>{signingIn=null})
 const login=await signingIn
 if(login.error)throw login.error
}
async function rpc(name,params){
 if(name!=='gallery')await identity()
 const {data,error}=await db().rpc('kapla_'+name,params)
 if(error)throw error
 return data
}
function message(error){
 if(error.message==='post_limit')return 'Limite de 10 publications par heure atteinte. Réessayez plus tard.'
 if(error.message==='model_missing')return 'Ce modèle a été retiré de la galerie.'
 if(error.message?.startsWith('invalid_'))return 'Cette construction ne peut pas être publiée. Vérifiez le titre et attendez que les pièces soient stables.'
 if(error.status===429)return 'Trop de tentatives. Réessayez dans quelques minutes.'
 return 'Connexion à la galerie impossible. Vérifiez votre connexion et réessayez.'
}

// Save relative positions so an asymmetrically resized board can be reconstructed at the origin.
export function capture(game){
 const [x,z]=game.origin
 const pieces=game.items.map(({p,q,color})=>({p:V(p.x-x,p.y,p.z-z),q:q.clone().normalize(),color}))
 return {pieces,size:[...game.size],height:game.height}
}
export function encode(plan){
 return plan.pieces.map(({p,q,color})=>[...p.toArray(),...q.toArray(),color].map(x=>+x.toFixed(6)))
}
export function unpack(row){
 if(row.official)return models.find(m=>m.id===row.id)
 const size=row.board
 if(!Array.isArray(size)||size.length!==2||!size.every(n=>Number.isInteger(n)&&n>=12&&n<=10000)
   ||!Array.isArray(row.pieces)||!row.pieces.length||row.pieces.length>5000)throw Error('invalid_plan')
 let height=0
 const pieces=row.pieces.map(b=>{
  if(!Array.isArray(b)||b.length!==8||!b.every(Number.isFinite)||!Number.isInteger(b[7])||b[7]<0||b[7]>5
   ||Math.abs(b[0])>size[0]/1.56+8||Math.abs(b[2])>size[1]/1.56+8||b[1]<0||b[1]>10000)throw Error('invalid_block')
  const p=V(b[0],b[1],b[2]),q=Q().fromArray(b,3)
  if(Math.abs(q.lengthSq()-1)>.0011)throw Error('invalid_rotation')
  q.normalize()
  height=Math.max(height,p.y+extent(q).y)
  return {p,q,color:b[7]}
 })
 return {id:row.id,name:row.title,shared:true,data:{size,height,pieces}}
}
function button(text,style,fn){
 const b=document.createElement('button')
 b.type='button';b.textContent=text;b.className=style;b.onclick=fn
 return b
}
export function community({game,view,modal,load,drawIcons,notice}){
 const previews=new Map()
 const dialog=$('#dialog')
 let version=0
 function screen(title,html,wide=false){
  version++
  dialog.classList.toggle('gallery',wide)
  dialog.classList.add('community')
  modal(title,html)
  dialog.scrollTop=0
  drawIcons()
 }
 dialog.addEventListener('close',()=>{
  version++
  dialog.classList.remove('gallery','community')
 })
 function publish(){
  if(!game.items.length){notice('Posez au moins une planchette avant de publier.');return}
  if(game.items.length>5000||game.size.some(n=>n>10000)){
   screen('Construction trop grande','<p>Le partage accepte jusqu’à 5 000 pièces sur un plateau de 100 m de côté. Vous pouvez continuer à construire localement.</p>');return
  }
  if(game.items.some(({body,p})=>p.y<0||(!body.isSleeping()&&(V().copy(body.linvel()).length()>2||V().copy(body.angvel()).length()>.3)))){
   screen('Construction en mouvement','<p>Attendez que les pièces se stabilisent pour prendre un aperçu fidèle.</p><button id="again" class="primary">Réessayer</button>')
   $('#again').onclick=publish;return
  }
  const plan=capture(game)
  screen('Publier ma construction',`<form id="submission">
   <div class="picture" id="sample"></div>
   <div class="summary"></div>
   <label>Nom du modèle<input name="title" maxlength="54" required autocomplete="off" placeholder="Ma tour en bois" pattern="[^&lt;&gt;]+"></label>
   <label>Pseudo <span>(facultatif)</span><input name="nickname" maxlength="24" autocomplete="off" placeholder="Anonyme" pattern="[^&lt;&gt;]+"></label>
   <p>Le modèle et le pseudo seront publics. Vous pourrez retirer la publication depuis « Mes modèles » sur ce navigateur.</p>
   <div class="feedback" role="status"></div>
   <button class="primary" type="submit"><i data-i="Upload"></i>Publier dans la galerie</button>
  </form>`)
  const form=$('#submission'),info=form.querySelector('.feedback'),submit=form.querySelector('button')
  $('#sample').append(view.thumbnail(plan))
  form.querySelector('.summary').textContent=details(plan)
  form.elements.namedItem('title').focus()
  const token=version
  form.onsubmit=async e=>{
   e.preventDefault()
   if(submit.disabled)return
   const fields=new FormData(form),title=fields.get('title').trim()
   if(!title){info.textContent='Donnez un nom au modèle.';return}
   submit.disabled=true;info.textContent='Publication en cours…'
   try{
    await rpc('publish',{model_title:title,author_name:fields.get('nickname').trim(),dimensions:plan.size,blocks:encode(plan)})
    if(version===token)gallery('recent',0,'Votre modèle est visible par tous.')
    else notice('Modèle publié')
   }catch(error){info.textContent=message(error);submit.disabled=false}
  }
 }
 function withdraw(row){
  screen('Retirer la publication',`<p>« <b id="removeTitle"></b> » et ses cœurs disparaîtront de la galerie. Le plateau actuel restera intact.</p>
  <div role="status" class="feedback"></div><button class="danger" id="withdraw">Retirer de la galerie</button><button id="cancelPost">Annuler</button>`)
  $('#removeTitle').textContent=row.title
  $('#cancelPost').onclick=()=>gallery('mine')
  const confirm=$('#withdraw'),info=$('.feedback'),token=version
  confirm.onclick=async()=>{
   confirm.disabled=true
   try{
    const removed=await rpc('withdraw',{target:row.id})
    if(version===token)gallery('mine',0,removed?'Publication retirée.':'Cette publication a déjà été retirée.')
   }catch(error){info.textContent=message(error);confirm.disabled=false}
  }
 }
 function thumbnail(frame,model,data){
  if(!frame.isConnected||!dialog.open)return
  let image=previews.get(model.id)
  if(!image){
   image=view.thumbnail(data)
   if(previews.size>=20)previews.delete(previews.keys().next().value)
   previews.set(model.id,image)
  }
  frame.append(image)
 }
 async function gallery(category='popular',page=0,banner=''){
  screen('Modèles',`<div class="bar"><div id="tabs"></div><button class="primary" id="send"><i data-i="Upload"></i>Publier</button></div>
   <div class="feedback" role="status"></div><div class="catalog" aria-busy="true"></div><div id="pages"></div>`,true)
  const catalog=$('.catalog'),info=$('.feedback'),nav=$('#pages'),token=version
  for(const [id,title] of Object.entries(categories)){
   const tab=button(title,'tab',()=>gallery(id))
   tab.setAttribute('aria-pressed',String(id===category))
   $('#tabs').append(tab)
  }
  $('#send').onclick=publish
  $('#send').disabled=!game.items.length
  info.textContent=banner||'Chargement des modèles…'
  let rows,total,offline=false
  try{
   const result=await rpc('gallery',{category,page_index:page})
   rows=result.items;total=result.total
  }catch{
   offline=true
   rows=category==='popular'||category==='official'?models.map(m=>({id:m.id,official:true})):[];total=rows.length
   banner='Galerie hors ligne. Les modèles officiels restent disponibles.'
  }
  if(version!==token||!dialog.open)return
  if(page&&rows.length===0&&!offline)return gallery(category,page-1)
  info.textContent=banner
  if(offline)info.append(button('Réessayer','retry',()=>gallery(category)))
  if(!rows.length&&!offline){
   const text=document.createElement('p')
   text.className='empty'
   text.textContent=category==='mine'?'Vous n’avez publié aucun modèle sur ce navigateur.':'Aucune publication pour le moment. Partagez votre première construction !'
   catalog.append(text)
  }
  for(const row of rows){
   let model
   try{model=unpack(row)}catch{continue}
   if(!model)continue
   const data=blueprint(model),card=document.createElement('article')
   card.className='design'
   const open=button('','model',()=>load(model))
   open.innerHTML='<span class="picture"></span><strong></strong><small></small>'
   open.querySelector('strong').textContent=model.name
   open.querySelector('small').textContent=details(data)
   open.setAttribute('aria-label','Charger '+model.name)
   card.append(open)
   const byline=document.createElement('div')
   byline.className='byline'
   const name=document.createElement('span')
   name.textContent=row.official?'Officiel':row.nickname||'Anonyme'
   byline.append(name)
   if(category==='mine'&&row.mine){
    const remove=button('','trash',()=>withdraw(row))
    remove.innerHTML='<i data-i="Trash2"></i>'
    remove.title='Retirer '+model.name+' de la galerie'
    byline.append(remove)
   }
   if(!offline){
    const heart=button('','heart',async()=>{
     if(heart.disabled)return
     heart.disabled=true
     try{
      const answer=await rpc('heart',{target:model.id,wanted:!row.liked})
      Object.assign(row,answer)
      update()
      if(version===token&&category==='popular')gallery(category,page)
     }catch(error){info.textContent=message(error)}
     finally{heart.disabled=false}
    })
    heart.innerHTML='<i data-i="Heart"></i><span></span>'
    function update(){
     heart.querySelector('span').textContent=number(row.likes)
     heart.setAttribute('aria-pressed',String(row.liked))
     heart.setAttribute('aria-label',(row.liked?'Retirer mon cœur pour ':'Ajouter un cœur à ')+model.name+' · '+row.likes)
    }
    update();byline.append(heart)
   }
   card.append(byline);catalog.append(card)
   requestAnimationFrame(()=>thumbnail(open.firstElementChild,model,data))
  }
  catalog.setAttribute('aria-busy','false')
  if(total>6){
   const back=button('Précédent','',()=>gallery(category,page-1))
   const next=button('Suivant','',()=>gallery(category,page+1))
   back.disabled=page===0;next.disabled=(page+1)*6>=total
   nav.append(back,document.createTextNode((page+1)+' / '+Math.ceil(total/6)),next)
  }
  drawIcons()
 }
 $('#models').onclick=()=>gallery()
 $('#publish').onclick=publish
}

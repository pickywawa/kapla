import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {Game,init} from './engine.js'
import {loadModel,models} from './models.js'

// Run the actual standalone script in a worker, with only the browser
// message interface shimmed. Abandon an ongoing fall by loading a new model.
const {outputFiles}=await build({entryPoints:['main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022'})
const worker=new Worker(`
 const {parentPort}=require('node:worker_threads')
 globalThis.self=globalThis
 self.postMessage=(data,transfer)=>parentPort.postMessage(data,transfer);
 ${outputFiles[0].text}
 parentPort.on('message',data=>self.onmessage({data}))
`,{eval:true})
await init()
const game=new Game()
const frame=async revision=>{
 for(;;){
  const [msg]=await once(worker,'message',{signal:AbortSignal.timeout(10000)})
  if(msg.revision===revision)return msg
 }
}
try{
 loadModel(game,models.find(m=>m.id==='tour-eiffel'))
 game.resize([18,18])
 worker.postMessage({revision:1,state:game.snapshot()})
 let falling
 for(let i=0;i<60;i++){
  falling=await frame(1)
  if(falling.height<game.height-10)break
 }
 assert.ok(falling.awake>0&&falling.height<game.height-10)
 loadModel(game,models.find(m=>m.id==='colisee'))
 worker.postMessage({revision:2,state:game.snapshot()})
 const reset=await frame(2)
 assert.equal(reset.awake,0)
 assert.equal(reset.poses.length,game.items.length*15)
 assert.equal(reset.height,game.height)
 console.log('OK: worker, collapse, transfer and model reload')
}finally{
 await worker.terminate()
 game.world.free()
}

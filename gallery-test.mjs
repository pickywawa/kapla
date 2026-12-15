import assert from 'node:assert/strict'
import {Game,init,rotation,V} from './engine.js'
import {capture,encode,unpack} from './gallery.js'
import {models,loadModel} from './models.js'

await init()
const game=new Game()
function roundTrip(){
 const plan=capture(game)
 const packet={id:'sample',title:'Équilibre',pieces:encode(plan),board:plan.size}
 const model=unpack(JSON.parse(JSON.stringify(packet)))
 assert.equal(model.data.pieces.length,plan.pieces.length)
 assert.ok(Math.abs(model.data.height-plan.height)<.0001)
 loadModel(game,model)
 assert.deepEqual(game.origin,[0,0])
 for(const [i,piece] of plan.pieces.entries()){
  assert.ok(piece.p.distanceTo(game.items[i].p)<.0001)
  assert.ok(Math.abs(piece.q.dot(game.items[i].q))>.99999)
  assert.equal(piece.color,game.items[i].color)
 }
}
for(const model of models){
 loadModel(game,model)
 roundTrip()
}
game.reset()
game.resize([61,70],[10,8])
game.add(V(15,.5,9),rotation([0,47,0]),3,true)
roundTrip()
assert.deepEqual(game.items[0].p.toArray(),[5,.5,1])
for(const pieces of [[],[[0,0,0,0,0,0,0,1]],[[0,1,1,0,0,0,1,9]],[[0,2,NaN,0,0,0,1,1]]]){
 assert.throws(()=>unpack({board:[55,55],pieces}))
}
game.world.free()
console.log('OK: sharing, gallery reload, board coordinates and invalid data')

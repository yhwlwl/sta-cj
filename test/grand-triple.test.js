import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
const code=html.slice(html.indexOf('function staTripleEngine('),html.indexOf('function makeCourse('))
const make=new Function(code+';return staTripleRun')()

test('V0.6 second prize has three real paths, original mixer, single outlet and no qualification',()=>{
 const {e,s}=make(27,60,2),parts=e.geom(s)
 assert.equal(s.balls.length,60)
 for(const k of ['mix','split','bridge','wheel','peg','piston','belt','ramp','paddle'])assert.ok(parts.some(o=>o.k===k),k)
 assert.ok(parts.some(o=>o.x1===486&&o.x2===486&&o.y2===1220))
 assert.equal(s.cuts,undefined)
})
test('triple-track v6 ranks every actual crossing, replays identically and uses quota only for the podium',()=>{
 const run=(n,k)=>{
  const j=make(25604,n,k)
  while(!j.s.done&&j.s.tick<21600)j.step()
  assert.ok(j.s.done)
  const c=j.classification()
  assert.equal(c.ranks.length,n);assert.equal(new Set(c.ranks).size,n)
  for(const [i,w] of j.s.wins.entries()){
   assert.ok(w.x>=486&&w.x<=514&&w.y>=1205)
   assert.ok(c.finish[i].seconds>0&&(i===0||c.finish[i-1].seconds<=c.finish[i].seconds))
   assert.ok([0,1,2].includes(w.lane))
  }
  return c
 }
 const old=run(60,1)
 assert.equal(createHash('sha256').update(JSON.stringify(old)).digest('hex'),'c0907c6a30b6cf884d8c01e1531c755572231c9265126fddd17652a738cd7b53')
 assert.deepEqual(old,run(60,5))
 assert.equal(run(120,12).finish.length,120)
})

test('v7 fast release and longer connected mechanical course, complete honest ranking for every entrant',()=>{
 const fixtures=[[60,2,25603],[120,9,25606]]
 for(const [n,k,seed] of fixtures){
  const j=make(seed,n,k,7)
  assert.equal(j.e.mixTicks,600)
  assert.equal(j.s.ga,600)
  assert.equal(j.e.mergeEnd-j.e.laneEnd,955)
  assert.equal(j.e.finishY-j.e.mergeEnd,285)
  while(j.s.tick<600)j.step()
  assert.equal(j.s.wins.length,0)
  assert.ok(j.s.balls.every(b=>b.active&&b.y<450))
  while(!j.s.done&&j.s.tick<21600)j.step()
  assert.ok(j.s.done)
  const c=j.classification()
  assert.equal(c.finish.length,n)
  assert.equal(new Set(c.ranks).size,n)
  for(const [i,w] of j.s.wins.entries()){
   assert.ok(w.x>=486&&w.x<=514&&w.y>=j.e.finishY)
   assert.ok([0,1,2].includes(w.lane))
   assert.ok(c.finish[i].seconds>=5&&(i===0||c.finish[i-1].seconds<=c.finish[i].seconds))
  }
  const wall=1.5+5+(c.finish[k-1].seconds-5)/.68+2.1
  assert.ok(wall>=30&&wall<=52,wall.toString())
 }
})

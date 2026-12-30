import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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
 assert.deepEqual(run(60,1),run(60,5))
 assert.equal(run(120,12).finish.length,120)
})

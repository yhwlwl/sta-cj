import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Exercise the simulator shipped to the projector, with no DOM or draw records.
const html = readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
const start=html.indexOf('function makeCourse(')
const end=html.indexOf('return sim\n}',start)
assert.ok(start>0 && end>start)
const build=runInNewContext('('+html.slice(start,end+'return sim\n}'.length)+')')

for (const [kind,n,k] of [['drop',80,15],['heat',60,8],['final',8,1],['final',2,1]]){
  test(kind+' / '+n+' simultaneous starters, deterministic order and replay',()=>{
    function run(group){
      const sim=build(187419546,n,kind,k)
      assert.ok(sim.balls.every(b=>b.y===0&&b.vy===0&&!b.place))
      sim.step()
      assert.ok(sim.balls.every(b=>b.y>0&&b.y===sim.balls[0].y))
      while(sim.finishers.length<k&&sim.elapsed<65){
        for(let i=0;i<group;i++)sim.step()
        sim.events.length=0
      }
      const result=Array.from(sim.finishers,b=>[b.i,b.place,b.at])
      assert.equal(result.length,k)
      assert.equal(new Set(result.map(r=>r[0])).size,k)
      result.forEach((row,i)=>{
        assert.equal(row[1],i+1)
        assert.ok(row[2]>0 && (!i || result[i-1][2]<=row[2]))
      })
      if(kind==='final'){
        assert.equal(sim.gates.length,2)
        assert.ok(sim.gates.every(g=>Number.isFinite(g.open)&&g.open<=sim.tick))
      }
      return result
    }
    assert.deepEqual(run(1),run(45))
  })
}

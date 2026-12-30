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
        assert.equal(sim.gates.length,1)
        assert.ok(sim.gates.every(g=>Number.isFinite(g.open)&&g.open<=sim.tick))
      }
      return result
    }
    assert.deepEqual(run(1),run(45))
  })
}

// Real rank prefix must match a full-course rerun used for reserve ordering.
// Keep enough varied seeds to catch stalls and check both historical replay versions.
const nativeBuild=new Function('return ('+html.slice(start,end+'return sim\n}'.length)+')')()
test('v2 course families are distinct and retain v1 replay profile',()=>{
 const signature=kind=>new Set(nativeBuild(42,kind==='final'?8:60,kind,1,2).obstacles.map(x=>x.type))
 assert.ok(signature('drop').has('peg')&&!signature('drop').has('rotor'))
 assert.ok(signature('heat').has('rotor')&&!signature('heat').has('peg'))
 assert.ok(signature('final').has('shift')&&nativeBuild(42,8,'final',1,2).gates.length===1)
 assert.equal(nativeBuild(42,8,'final',1,1).gates.length,2)
})
test('ordered full finish and prefix agree for custom quotas and both race legs',()=>{
 for(const [kind,n,k] of [['drop',80,15],['heat',60,8],['final',8,1],['heat',80,12],['final',8,4],['drop',40,40]]){
  for(let i=0;i<4;i++){
   const seed=i*100003+27
   const race=places=>{
    const sim=nativeBuild(seed,n,kind,places,2)
    while(sim.finishers.length<places&&sim.elapsed<65){sim.step();sim.events.length=0}
    assert.equal(sim.finishers.length,places)
    return sim.finishers.map(b=>[b.i,b.at])
   }
   assert.deepEqual(race(k),race(n).slice(0,k))
  }
 }
})

test('v3 final actually integrates seesaw angular impulse, portal collisions and spring ejection',()=>{
 const sim=nativeBuild(27,8,'final',8,3)
 const seesaws=sim.obstacles.filter(o=>o.type==='seesaw'),initial=seesaws.map(o=>o.angle)
 assert.ok(seesaws.length>=8)
 assert.equal(sim.gates.filter(g=>g.kind==='portal').length,2)
 assert.ok(sim.sprints.length>=8)
 assert.ok(sim.balls.every(b=>b.y===0&&b.vy===0&&!b.place))
 sim.step()
 assert.ok(sim.balls.every(b=>b.y>0&&b.y===sim.balls[0].y))
 const interactions=new Set()
 let maxSpeed=0
 while(sim.finishers.length<8&&sim.elapsed<40){
  sim.step();sim.events.forEach(e=>interactions.add(e[4]));sim.events.length=0
  for(const ball of sim.balls)maxSpeed=Math.max(maxSpeed,ball.vy)
 }
 assert.equal(sim.finishers.length,8)
 for(const kind of ['seesaw','portal','spring'])assert.ok(interactions.has(kind),kind)
 assert.ok(maxSpeed>390)
 assert.ok(seesaws.some((o,i)=>o.angle!==initial[i]))
})
test('v3 reserve order exactly matches same-seed prefix for varied grand custom awards',()=>{
 for(const [n,k] of [[8,1],[8,2],[8,7],[2,1],[12,8],[60,10]]){
  for(let i=0;i<4;i++){
   const seed=i*100003+27
   function run(places){
    const sim=nativeBuild(seed,n,'final',places,3)
    while(sim.finishers.length<places&&sim.elapsed<40){sim.step();sim.events.length=0}
    assert.equal(sim.finishers.length,places);return sim.finishers.map(b=>[b.i,b.at])
   }
   assert.deepEqual(run(k),run(n).slice(0,k))
  }
 }
})

test('v4 uses permanent track geometry, a simultaneous gravity release and observed contact impulses',()=>{
 const sim=nativeBuild(3482885241,8,'final',8,4)
 assert.ok(sim.balls.every(b=>b.vx===0&&b.vy===0&&b.y===0))
 const dims=sim.obstacles.map(o=>[o.x,o.y,o.R,o.arm])
 assert.equal(sim.gates.length,0);assert.equal(sim.sprints.length,0)
 for(let i=0;i<12;i++)sim.step()
 const b=sim.balls[0];assert.ok(Math.abs(b.vy-64.5)<1e-8)
 assert.ok(sim.balls.every(x=>x.y===b.y&&x.vx===0))
 const seen=new Set()
 while(sim.finishers.length<8&&sim.elapsed<75){
  sim.step();for(const e of sim.events)seen.add(e[4]);sim.events.length=0
 }
 assert.ok(sim.finishers.length===8)
 for(const type of ['guide','chute','wheel','bearing'])assert.ok(seen.has(type),type)
 assert.deepEqual(dims,sim.obstacles.map(o=>[o.x,o.y,o.R,o.arm]))
 assert.ok(sim.obstacles.every(o=>o.scale===1))
})
test('v4 uninterrupted, replay and reserve prefix share one real photo-finish order',()=>{
 for(const [i,[n,k]] of [[8,1],[8,2],[8,5],[2,1],[16,10],[60,60]].entries()){
  const seed=3482885241+i
  const run=places=>{
   const s=nativeBuild(seed,n,'final',places,4)
   while(s.finishers.length<places&&s.elapsed<65){s.step();s.events.length=0}
   assert.equal(s.finishers.length,places);assert.equal(new Set(s.finishers.map(b=>b.i)).size,places)
   return s.finishers.map(b=>[b.i,b.at])
  }
  assert.deepEqual(run(k),run(n).slice(0,k))
 }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
const get=(start,end)=>runInNewContext('('+html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start))).trim()+')')
const helpers=runInNewContext('(()=>{'+html.slice(html.indexOf('function staReserveCandidates('),html.indexOf('function Ko('))+';return {staReserveCandidates,staNextReserve,staResultRows}})()')
const next=helpers.staNextReserve
const pool=get('function Ko(','function Cv(')
const members=['a','b','c','d','e','f','g'].map(id=>({id,name:id}))
const record=(id,voided=false)=>({recordId:id,employee:members.find(m=>m.id===id),voided,trace:{rankIds:['a','b','c','d','e','f','g']}})
test('original next rank only, skipped already awarded, absent and missing members',()=>{
 const state={employees:members.filter(m=>m.id!=='d'),records:[record('a'),record('b',true),record('c')]}
 assert.equal(next(state,state.records[0]).id,'e')
 state.records.push(record('e'))
 assert.equal(next(state,state.records[0]).id,'f')
 state.records.push(record('f',true),record('g'))
 assert.equal(next(state,state.records[0]),null)
 assert.equal(next(state,{}),null)
})
test('voided absent members and winners cannot reenter later draws',()=>{
 const state={records:[record('a'),record('b',true)]}
 assert.deepEqual(Array.from(pool(members,state.records,{antiDuplicate:false}),m=>m.id),['c','d','e','f','g'])
})
test('rank saved at draw and checkpoint, race includes all finishers, count checked before drawing',()=>{
 assert.match(html,/rankIds:ordered.map\(m=>m.id\)/)
 assert.match(html,/checkpoint\(b,'pause','',round.target,\{reserves\}\)/)
 assert.match(html,/reserves:data.reserves\|\|\[\]/)
 assert.match(html,/makeCourse\(leg.seed,a.length,leg.kind,a.length,leg.v\|\|1\)/)
 assert.match(html,/rankIds:\[\.\.\.new Set\(ranked.concat\(heatIds\)\)\]/)
 assert.match(html,/requested>a.length/)
 assert.match(html,/Math.max\(active,1,Math.min\(999,Math.floor/)
})

test('candidate rank remains original rank and list skips unavailable identities',()=>{
 const state={employees:members.filter(m=>m.id!=='d'),records:[record('a'),record('b',true),record('c')]}
 assert.deepEqual(Array.from(helpers.staReserveCandidates(state,state.records[0]),x=>[x.rank,x.employee.id]),[[5,'e'],[6,'f'],[7,'g']])
 assert.equal(helpers.staReserveCandidates(state,{}),null)
})
test('replacement retains the absent winner’s display slot even after repeated replacement',()=>{
 const original=[{...record('a',true),prizeId:'third',batchId:'x'},{...record('b'),prizeId:'third',batchId:'x'}]
 const first={...record('c',true),prizeId:'third',batchId:'x',replaces:'a'}
 const second={...record('d'),prizeId:'third',batchId:'x',replaces:'c'}
 assert.deepEqual(Array.from(helpers.staResultRows([second,first,...original],'third'),r=>r.employee.id),['d','b'])
})
test('first-prize animation eliminates worst rank before nearest missed reserve',()=>{
 assert.match(html,/round.cutOrder=ordered.slice\(size\).map\(m=>m.id\).reverse\(\)/)
 assert.match(html,/order\/max\(1,round.cutOrder.length-1\)/)
})

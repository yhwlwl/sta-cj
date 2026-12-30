import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
const fn=Function(html.slice(html.indexOf('function awardRaceInfo('),html.indexOf('function awardStyle('))+';return awardRaceInfo')()
test('real elapsed and absolute original finish rank are maintained on reveal',()=>{
 const trace={entries:[{id:'a'},{id:'b'},{id:'c'}],finish:[{index:1,seconds:2.125},{index:0,seconds:3.375},{index:2,seconds:4.5}],rankIds:['b','a','c']}
 assert.equal(fn({employee:{id:'b'},trace}),'第 1 名 · 2.13 s')
 assert.equal(fn({employee:{id:'c'},trace,replaces:'old'}),'递补 · 第 3 名 · 4.50 s')
 assert.equal(fn({employee:{id:'a'},trace:{rankIds:['a']}}),'')
})
test('qualifier-only replacements show qualification, never fabricated final time',()=>{
 const trace={entries:[{id:'a'}],finish:[{index:0,seconds:5}],rankIds:['a','z'],heat:{kind:'random-shortlist'}}
 assert.equal(fn({employee:{id:'z'},trace,replaces:'old'}),'递补 · 八强候补 · 原场第 2 名')
 trace.heat={entries:[{id:'a'},{id:'z'}],finish:[{index:0,seconds:2},{index:1,seconds:3}]}
 assert.equal(fn({employee:{id:'z'},trace,replaces:'old'}),'递补 · 入围赛第 2 名 · 3.00 s')
})
test('award boundaries erase the outgoing canvas before switching result DOM',()=>{
 const fn=Function('mode','ctx','canvas',html.slice(html.indexOf('function clearAwardForeground('),html.indexOf('function setMode('))+';return clearAwardForeground')
 for(const [from,to,n] of [['running','results',1],['results','ready',1],['results','closing',1],['results','results',0],['ready','running',0]]){
  const calls=[];const ctx={save(){},resetTransform(){},clearRect(...a){calls.push(a)},restore(){}}
  fn(from,ctx,{width:1600,height:900})(to)
  assert.equal(calls.length,n);if(n)assert.deepEqual(calls[0],[0,0,1600,900])
 }
 assert.match(html,/function setMode\(next\)\{\s*clearAwardForeground\(next\)[\s\S]*?sync\(\)/)
 assert.match(html,/function animate\(next,d,fn,done\)\{\s*clearAwardForeground\(next\)[\s\S]*?sync\(\)/)
})

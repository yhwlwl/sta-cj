import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'
test('anonymous audit: previous saves, authentic v6 event order, replacements and hostile roster strings', async()=>{
 const h=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
 const s=h.split('<script id="sta-audit-script">')[1].split('</script>')[0]
 const storage=new Map(),window={},document={getElementById:()=>null,addEventListener(){},createElement:()=>({click(){},remove(){}}),body:{append(){}}};let blob;
 vm.runInNewContext(s,{window,document,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},URL:{createObjectURL:b=>{blob=b;return 'blob:local'},revokeObjectURL(){}},Blob,setTimeout:()=>{}})
 const id='PRIVATE@example.net',id2='SECRET',employees=[{id,name:'VISIBLE_ONLY'},{id:id2}],g=window.STAAudit
 const leg={v:6,kind:'final',seed:0,places:1}
 const pending={id:'grand',ids:[id2,id],kind:'running',target:1,leg}
 g.observe({employees,records:[],pending})
 const trace={leg,entries:[{id:id2,name:'SECRET'},{id}],finish:[{index:1,seconds:30,lane:0},{index:0,seconds:32,lane:'SECRET'}],rankIds:[id,id2]}
 const row={recordId:'record-old',batchId:'batch',prizeId:'grand',timestamp:10000,trace,employee:employees[0],voided:true}
 const r2={...row,employee:employees[1],recordId:'record-new',timestamp:15000,replaces:'record-old',voided:false}
 const state={employees,records:[r2,row],pending:null}
 g.observe({...state,records:[row]});g.observe(state)
 storage.set('galaxy-gala-lottery-state-v1',JSON.stringify(state))
 g.exportLog();const raw=await blob.text();assert.doesNotMatch(raw,/PRIVATE|SECRET|VISIBLE_ONLY|record-old|record-new/);const d=JSON.parse(raw),b=d.batches[0]
 assert.deepEqual(b.trace.entryOrder,['P002','P001']);assert.deepEqual(b.trace.originalOrder,['P001','P002'])
 assert.equal(b.process[0].engine.seed,0);assert.equal(b.trace.engine.version,6)
 assert.equal(b.trace.finish[0].participant,'P001');assert.equal(b.trace.finish[0].simulationSeconds,30);assert.equal(b.trace.finish[0].lane,'捷径');assert.equal(b.trace.finish[1].lane,null)
 assert.equal(b.results[1].replaces,'P001');assert.equal(b.results[1].originalRank,2);assert.equal(b.originalWinnerCount,1)
 assert.equal(g.visible(),false);g.toggle(true);assert.equal(g.visible(),true)
})

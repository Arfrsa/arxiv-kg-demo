const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context=vm.createContext({});
for(const f of ['data','graph','model'])vm.runInContext(fs.readFileSync(__dirname+'/'+f+'.js','utf8'),context);
const {search,analyze,evidence}=context;
async function test(){
 for(const [q,n] of [['哪些论文使用了 RAG？',58],['GNN 在 OpenBookQA 上评估',5],['比较 RAG 和 GNN',144],['知识图谱如何用于医疗？',26],['全图',1000],['使用RAG的论文引用了使用GNN的论文',2],['不存在的术语XYZTEST',0]]){
  const rows=search(q);
  assert.equal(rows.length,n,q);
  const ids=[];
  await analyze(q,rows,async payload=>{
   assert.equal(payload.total,n);
   for(const [id] of payload.papers||[])ids.push(id);
   return 'test'
  });
  assert.equal(new Set(ids).size,n);
  assert.equal(ids.length,n);
  console.log(q,n);
 }
 await assert.rejects(analyze('全图',search('全图'),async()=>{throw Error('failed')}));
}
test().catch(err=>{console.error(err);process.exitCode=1});

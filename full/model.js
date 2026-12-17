function groupsFor(rows,budget=36000){
 const groups=[];let current=[],size=0;
 for(const row of rows){
  const cost=JSON.stringify(evidence([row]).papers[0]).length;
  if(current.length&&size+cost>budget){groups.push(current);current=[];size=0}
  current.push(row);size+=cost;
 }
 if(current.length||!rows.length)groups.push(current);
 return groups
}
async function analyze(question,rows,call,progress=()=>{}){
 const all=evidence(rows);
 const summary={total:all.total,years:all.years,distribution:all.distribution};
 const groups=groupsFor(rows);
 const partial=[];
 for(const [i,group] of groups.entries()){
  progress(i+1,groups.length);
  const payload={question,...summary,papers:evidence(group).papers};
  if(groups.length>1)payload.stage='第 '+(i+1)+'/'+groups.length+' 批。仅汇总本批与问题相关的发现及编号，勿以局部推断全局。';
  partial.push(await call(payload));
 }
 if(groups.length===1)return partial[0];
 progress(groups.length+1,groups.length);
 return call({question,...summary,partial,stage:'综合全部批次，去重。引用只能来自各批次，统计以全局数值为准。'})
}
async function generate(question,rows){
 const button=document.querySelector('#ask');
 const key=document.querySelector('#token')?.value.trim();
 const local=['localhost','127.0.0.1'].includes(location.hostname);
 if(!key&&!local)throw new Error('请在模型设置中临时填写百炼 API Key，或使用本地服务。图谱查询无需密钥。');
 async function call(payload){
  const url=key?'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions':'/api/ask';
  const headers={'Content-Type':'application/json'};
  if(key)headers.Authorization='Bearer '+key;
  const body={model:'qwen4-35b-a3b',enable_thinking:false,messages:[{role:'system',content:systemPrompt},{role:'user',content:JSON.stringify(payload)}]};
  let res;
  try{res=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),credentials:'omit',redirect:'error'})}
  catch{throw new Error('无法连接模型服务，本地图谱与证据仍可查看。')}
  if(!res.ok)throw new Error('模型请求失败（HTTP '+res.status+'），本轮未完成，未生成全量结论。');
  const result=await res.json(),answer=result.choices?.[0]?.message?.content;
  if(!answer||result.choices[0].finish_reason==='length')throw new Error('模型未返回完整回答。');
  return answer
 }
 try{
  const answer=await analyze(question,rows,call,(i,n)=>{button.textContent=i>n?'汇总证据…':'分析 '+i+'/'+n});
  return (rows.length?'已分析全部 '+rows.length+' 篇命中论文':'未命中图谱，以下仅为背景知识')+'\n\n'+answer.replace(/\*\*/g,'')
 }finally{button.textContent='生成回答'}
}

const names={USES_METHOD:'使用',PROPOSES:'提出',CITES:'引用',EVALUATED_ON:'评估',ADDRESSES:'研究'};
const aliases={'graph neural network':['GNN','GNNs','图神经网络'],'retrieval augmented generation':['检索增强生成'],'large language model':['大语言模型','大模型'],'knowledge graph embedding':['知识图谱嵌入']};
const norm=s=>s.toLowerCase().replace(/[-_]/g,' ').trim();
const terms=Object.entries(E).flatMap(([k,[n,t,a]])=>[n,...a,...(aliases[k.slice(k.indexOf(':')+1)]||[])].map(w=>[norm(w),k])).filter(([w])=>w.length>=2).sort((a,b)=>b[0].length-a[0].length);
function classify(q){
 let best=0,label='';
 for(const [l,m] of Object.entries(M)){
  let score=0;for(const w in m)if(q.includes(w))score+=m[w];
  if(score>best){best=score;label=l}
 }return label
}
function search(q){
 let text=norm(q),intent=classify(q),id=text.match(/\d{4}\.\d{5}/)?.[0],year=text.match(/20[0-9]{2}(?!\.)/)?.[0];
 const keys=new Set(),hits=new Map();
 for(const [w,k] of terms){
  let i=text.indexOf(w);if(i<0||/[a-z0-9]/.test(text[i-1]||'')||/[a-z0-9]/.test(text[i+w.length]||''))continue;
  keys.add(k);text=text.replace(w,' ')
 }
 let pools=[];
 if(id){
   pools.push(new Set(intent==='引用'?R.filter(([a,r,b])=>r==='CITES'&&b===id).map(x=>x[0]):P[id]?[id]:[]))
 }else if(intent==='引用')return [];
 else for(const k of keys){
  let pool=new Set();
  for(const [a,r,b] of R){
   if(b!==k||E[k][1]==='Method'&&['使用','提出'].includes(intent)&&names[r]!==intent)continue;
   pool.add(a);if(!hits.has(a))hits.set(a,[]);hits.get(a).push(names[r]+' · '+E[k][0])
  }pools.push(pool)
 }
 if(!pools.length && !/[a-z]{2}/.test(text))return [];
 return Object.keys(P).filter(a=>(!year||P[a][1]==year)&&(pools.length?pools.every(s=>s.has(a)):norm(P[a][0]).includes(text))).sort((a,b)=>P[b][1]-P[a][1]||b.localeCompare(a)).map(a=>[a,hits.get(a)?.join('　/　')||(id&&intent==='引用'?'引用 · '+id:'论文匹配')])
}
function start(){
 const $=s=>document.querySelector(s),input=$('input'),box=$('#results');
 const pts=Array.from({length:38},(_,i)=>[153+Math.cos(i*2.4)*Math.sqrt(i)*22,99+Math.sin(i*2.4)*Math.sqrt(i)*15]);
 $('#net').innerHTML=pts.map(([x,y],i)=>pts.slice(0,i).filter(([a,b])=>Math.hypot(x-a,y-b)<56).map(([a,b])=>'<path stroke="#296171" d="M'+x+' '+y+'L'+a+' '+b+'"/>').join('')).join('')+pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i%7?3:7)+'" fill="'+(i%5?'#42dace':'#98a8ff')+'"/>').join('');
 const ask=$('#ask'),reply=$('#reply');
 let version=0;
 function reset(){version++;reply.textContent=''}
 input.addEventListener('input',reset);
 ask.onclick=async()=>{
  const question=input.value.trim();
  if(!question){input.focus();return}
  run();
  const current=version;
  ask.disabled=true;
  reply.textContent='正在检索证据并请求模型…';
  try{
   const rows=search(question);
   const answer=await generate(question,rows);
   if(current===version)reply.textContent=answer;
  }catch(e){
   if(current!==version)return;
   reply.textContent=e.message;
   if(e.transport && location.origin!==api){
    const link=document.createElement('a');
    link.href=api+'/demo#'+encodeURIComponent(question);
    link.textContent='在兼容版中继续提问';
    reply.append(document.createElement('br'),link);
   }
  }finally{ask.disabled=false}
 };
 function run(){
  reset();
  const rows=search(input.value);box.replaceChildren();let n=0;
  $('#answer').innerHTML='<div class="row"><h2>匹配到 '+rows.length+' 篇论文</h2><small>本地模型 · 按年份降序</small></div>';
  if(!rows.length){box.textContent='未命中。请尝试上方示例，或用“哪些论文引用了 2110.03192？”查询编号。支持方法使用、提出、数据集评估和研究任务。';return}
  $('#answer').innerHTML+='<div id="chart">'+[2021,2022,2023,2024,2025].map(y=>[y,rows.filter(([a])=>P[a][1]==y).length]).map(([y,v],i,all)=>'<div style="height:'+Math.max(2,v*68/Math.max(...all.map(x=>x[1])))+'px"><span>'+y+' / '+v+'</span></div>').join('')+'</div>';
  function more(){
   for(const [a,why] of rows.slice(n,n+8)){
    let item=document.createElement('article');item.innerHTML='<small></small><a target="_blank" rel="noopener"></a><footer></footer>';
    item.firstChild.textContent=why;item.children[1].href='https://arxiv.org/abs/'+encodeURIComponent(a);item.children[1].textContent=P[a][0];item.lastChild.textContent=P[a][1]+'　·　arXiv:'+a;box.append(item)
   }n+=8;if(n<rows.length){let b=document.createElement('button');b.textContent='显示更多论文';b.onclick=()=>{b.remove();more()};box.append(b)}
  }more()
 }
 for(const q of ['哪些论文使用了 RAG？','GNN 在 OpenBookQA 上评估','2024 年使用 LLM 的论文','哪些论文提出了 Transformer？']){
  let b=document.createElement('button');b.textContent=q;b.onclick=()=>{input.value=q;run()};$('nav').append(b)
 }
 $('form').onsubmit=e=>{e.preventDefault();run()};run()
}



const api='https://arxiv-kg-query-api.inspiringchar128.chatgpt.site';
function connectionError(message){return Object.assign(new Error(message),{transport:true})}
async function direct(question){
 const control=typeof AbortController==='function'?new AbortController():null;
 const timer=setTimeout(()=>control?.abort(),55000);
 try{
  const res=await fetch(api+'/ask',{method:'POST',body:question,credentials:'omit',signal:control?.signal});
  if(!res.headers.get('content-type')?.includes('application/json'))throw connectionError('服务返回了非预期页面，HTTP '+res.status+'。');
  return await res.json();
 }catch(e){
  if(e.transport)throw e;
  throw connectionError(e.name==='AbortError'?'模型响应超时。':'浏览器未能读取问答接口，可能是跨站连接受限。');
 }finally{clearTimeout(timer)}
}
// 仅在尚未发送问题时允许自动切换通道，避免重复调用模型。
function viaFrame(question){
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe');
  frame.hidden=true;
  frame.title='论文问答连接';
  let sent=false;
  function close(){clearTimeout(timer);window.removeEventListener('message',receive);frame.remove()}
  function receive(event){
   if(event.origin!==api||event.source!==frame.contentWindow)return;
   if(event.data?.kind==='ready'&&!sent){
    sent=true;
    clearTimeout(timer);
    timer=setTimeout(()=>{close();reject(connectionError('模型响应超时，请稍后再试。'))},55000);
    frame.contentWindow.postMessage({kind:'ask',question},api);
   }else if(sent&&event.data?.kind==='result'){
    close();
    if(event.data.result)resolve(event.data.result);
    else reject(connectionError('问答连接中断，未自动重复提交。'));
   }
  }
  let timer=setTimeout(()=>{close();resolve(direct(question))},4500);
  window.addEventListener('message',receive);
  frame.src=api+'/bridge';
  document.body.append(frame);
 });
}
async function generate(question,rows){
 if(!rows.length)throw new Error('请输入能匹配的论文编号、方法或数据集。');
 if(navigator.onLine===false)throw connectionError('设备当前离线，仍可查看下方图谱。');
 const result=await (location.origin===api?direct(question):viaFrame(question));
 if(!result.answer)throw new Error(result.error||'模型未返回正文。');
 return '图谱匹配 '+result.total+' 篇 · 提供 '+result.sources.length+' 篇给 '+result.model+'\n\n'+result.answer.replace(/\*\*/g,'');
}
if(typeof document!=='undefined'){
 if(location.origin===api&&location.hash){
  try{document.querySelector('input').value=decodeURIComponent(location.hash.slice(1)).slice(0,180)}catch{}
  history.replaceState(null,'',location.pathname);
 }
 start();
}

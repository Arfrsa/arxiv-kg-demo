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
   if(current===version)displayAnswer(reply,answer);
  }catch(e){
   if(current!==version)return;
   reply.textContent=e.message;
  }finally{ask.disabled=false}
 };
 function run(){
  reset();
  const rows=search(input.value);box.replaceChildren();renderGraph(rows);let n=0;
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
 for(const q of ['哪些论文使用了 RAG？','GNN 在 OpenBookQA 上评估','比较 RAG 和 GNN 的研究方向','知识图谱如何用于医疗？']){
  let b=document.createElement('button');b.textContent=q;b.onclick=()=>{input.value=q;run()};$('nav').append(b)
 }
 $('form').onsubmit=e=>{e.preventDefault();run()};run()
}



start();

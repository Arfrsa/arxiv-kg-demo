function renderGraph(rows){
 const root=document.getElementById('evidence');
 root.replaceChildren();
 if(!rows.length)return;
 const heading=document.createElement('h2');
 heading.textContent='证据子图';
 const picker=document.createElement('select');
 picker.setAttribute('aria-label','选择论文查看子图');
 for(const [id] of rows)picker.add(new Option(id+' · '+P[id][0],id));
 const graph=document.createElement('div');
 graph.className='edges';
 const info=document.createElement('p');
 info.textContent='可切换全部 '+rows.length+' 篇命中论文。点击关联实体或引用编号继续查询。';
 root.append(heading,info,picker,graph);
 function draw(){
  const id=picker.value;
  graph.replaceChildren();
  const paper=document.createElement('a');
  paper.href='https://arxiv.org/abs/'+id;paper.target='_blank';paper.rel='noopener';
  paper.textContent=id+' · '+P[id][0];
  const branches=document.createElement('div');
  for(const [relation,name,key] of links.get(id)){
   const edge=document.createElement('div');
   const label=document.createElement('span');
   label.textContent=relation;
   const node=document.createElement('button');
   node.type='button';node.textContent=name;
   node.onclick=()=>{
    const field=document.querySelector('form input');
    field.value=P[key]?key:name;
    field.form.requestSubmit();
    field.scrollIntoView({block:'center'});
   };
   edge.append(label,node);branches.append(edge)
  }
  if(!branches.childElementCount)branches.textContent='此论文暂无已收录的关系。';
  graph.append(paper,branches)
 }
 picker.onchange=draw;draw()
}

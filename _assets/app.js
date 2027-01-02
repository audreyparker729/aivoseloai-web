const $ = s => document.querySelector(s);
const gpu = [
  ['RTX 5090',32,575],['RTX 5080',16,360],['RX 9070 XT',16,304],['RTX 5070 Ti',16,300],['RX 9070',16,220],
  ['RTX 5070',12,250],['RTX 5060 Ti',16,180],['RX 9060 XT',16,160],['RTX 5060',8,145],['RTX 5050',8,130]
].map(([name,size,w],i)=>{
  const nv=name.startsWith('RTX');
  const mem=nv && i!==9?'GDDR7':'GDDR6';
  return {id:'g'+i,type:'gpu',name,w,logo:nv?'nv':'amd',family:nv?'NVIDIA GeForce':'AMD Radeon',
    sub:size+' GB · '+mem, specs:{架构:nv?'Blackwell':'RDNA 4',显存容量:size+' GB',显存类型:mem,板卡功耗:w+' W'}};
});
const cpu = [
  ['9','9950X',16,5.7,170],['9','9900X',12,5.6,120],['7','9800X3D',8,5.2,120],['7','9700X',8,5.5,65],['5','9600X',6,5.4,65]
].map(([series,name,n,f,w],i)=>({id:'c'+i,type:'cpu',name,w,logo:'amd',family:'AMD Ryzen '+series,
  sub:n+' 核 · '+n*2+' 线程',specs:{核心数:n,线程数:n*2,最高加速:f+' GHz',设计热功耗:w+' W',插槽:'AM5'}}));
const data={gpu,cpu}, all=gpu.concat(cpu);
const lookup=id=>all.find(x=>x.id===id);
const clean=s=>s.toLowerCase().replace(/\s/g,'');
const match=(list,q)=>list.filter(x=>clean(x.family+x.name+(x.type==='gpu'?'显卡':'处理器')).includes(clean(q)));
const cards=list=>list.map(x=>`<button class="card" data-id="${x.id}"><img alt="" src="./_assets/${x.logo}.svg"><span>${x.family}<strong>${x.name}</strong><small>${x.sub}</small></span></button>`).join('');
const rows=list=>list.map(x=>`<button class="row" data-id="${x.id}"><img alt="" src="./_assets/${x.logo}.svg"><span>${x.family} <b>${x.name}</b></span><small>${x.w} W</small></button>`).join('') || '<p>没有匹配的型号，请换个关键词。</p>';
const dialog=$('dialog'), content=$('#content'), hits=$('#hits'), search=$('#search');
function show(title,html){
  hits.hidden=true;
  $('#dt').textContent=title;
  content.innerHTML=html;
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  $('#close').focus();
}
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()};
let favorites=new Set();
try{favorites=new Set(JSON.parse(localStorage.getItem('favorites')||'[]'))}catch{}
$('#saved').onclick=()=>show('我的收藏',favorites.size?rows(all.filter(x=>favorites.has(x.id))):'<p>还没有收藏。打开型号详情，点击「加入收藏」即可保存在这里。</p>');
function details(x){
  show(x.family+' '+x.name,`${table([x])}<div class="actions"><button id="save"></button><a class="primary" href="./index.html#${x.type}-${x.id}">加入对比 →</a></div>`);
  const save=$('#save');
  const update=()=>save.textContent=favorites.has(x.id)?'取消收藏':'加入收藏';
  update();
  save.onclick=()=>{
    if(favorites.has(x.id))favorites.delete(x.id);else favorites.add(x.id);
    try{localStorage.setItem('favorites',JSON.stringify([...favorites]))}catch{}
    update();
  };
  $('.actions a').onclick=()=>{dialog.close();if($('#panel'))route('#'+x.type+'-'+x.id)};
}
function table(list){
  return '<table>'+(list.length===2?'<tr><th>型号</th>'+list.map(x=>'<th>'+x.name+'</th>').join('')+'</tr>':'')+
    Object.keys(list[0].specs).map(k=>'<tr><th>'+k+'</th>'+list.map(x=>'<td>'+x.specs[k]+'</td>').join('')+'</tr>').join('')+'</table>';
}
search.onfocus=search.oninput=()=>{hits.innerHTML=rows(match(all,search.value));hits.hidden=false};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){hits.hidden=true;menu(false)}
  if(e.key==='/'&&!dialog.open&&e.target.tagName!=='INPUT'){e.preventDefault();search.focus()}
  if(e.target===search && e.key==='Enter')hits.querySelector('button')?.click();
});
function menu(open){
  $('#menu').classList.toggle('open',open);
  $('#toggle').setAttribute('aria-expanded',open);
}
document.addEventListener('click',e=>{
  if(!e.target.closest('.search'))hits.hidden=true;
  menu(!!e.target.closest('#toggle')&&!$('#menu').classList.contains('open'));
  const btn=e.target.closest('[data-id]');
  if(btn) details(lookup(btn.dataset.id));
});
$('.search').onfocusout=e=>{if(!e.currentTarget.contains(e.relatedTarget))hits.hidden=true};
const panel=$('#panel');
let mode='gpu', extra=80;
const selected={gpu:[],cpu:[],power:[gpu[3],cpu[2]]};
function route(hash=location.hash){
  const [type,id]=hash.slice(1).split('-');
  if(!['gpu','cpu','power'].includes(type))return;
  mode=type;
  if(id && lookup(id)?.type===type) selected[type]=[lookup(id)];
  render();
  $('#compare').scrollIntoView();
}
function render(){
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  const power=mode==='power', pair=selected[mode];
  const types=power?['gpu','cpu']:[mode,mode];
  function field(type,i){
    const x=pair[i];
    return `<button class="pick" data-side="${i}"><img alt="" src="./_assets/${type}.svg">${x?x.family+' '+x.name:'选择'+(type==='gpu'?'显卡':'处理器')}<i></i></button>`;
  }
  panel.innerHTML=field(types[0],0)+'<b class="vs">'+(power?'+':'VS')+'</b>'+field(types[1],1)+
    (power?'<div class="estimate"><label>其他部件 <input type="range" min="30" max="200" step="5" value="'+extra+'"> <span></span></label>预计负载 <output></output></div>':'<button class="primary" id="start">开始对比 <span>→</span></button>');
  function choose(i){
    const type=types[i], list=data[type].filter(x=>x!==pair[1-i]);
    show(type==='gpu'?'选择显卡':'选择处理器','<input id="query" type="search" placeholder="搜索品牌或型号" aria-label="搜索品牌或型号"><div id="options"></div>');
    const input=$('#query'), options=$('#options');
    input.oninput=()=>options.innerHTML=rows(match(list,input.value));
    input.oninput(); input.focus();
    options.onclick=e=>{
      const btn=e.target.closest('[data-id]');
      if(!btn)return;
      e.stopPropagation();
      pair[i]=lookup(btn.dataset.id);
      dialog.close();render();panel.querySelectorAll('.pick')[i].focus();
    };
  }
  panel.querySelectorAll('.pick').forEach((b,i)=>b.onclick=()=>choose(i));
  if(power){
    const slider=$('.estimate input');
    slider.oninput=()=>{
      extra=Number(slider.value);
      $('.estimate span').textContent=extra+' W';
      $('output').textContent=pair[0].w+pair[1].w+extra+' W';
    };
    slider.oninput();
  }else $('#start').onclick=()=>{
    if(!pair[0]||!pair[1])return choose(pair[0]?1:0);
    show(mode==='gpu'?'显卡对比':'处理器对比',table(pair)+'<p>标称功耗相差 '+Math.abs(pair[0].w-pair[1].w)+' W。实际用电随负载和散热条件变化。</p>');
  };
}
if(panel){
  for(const key of ['gpu','cpu'])$('#'+key+'List').innerHTML=cards(data[key]);
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.mode; history.replaceState(null,'','#'+mode);render();
  });
  render();route();window.onhashchange=()=>route();
}
if($('#library')){
  const category=$('#category'),filter=$('#filter'),sort=$('#sort');
  function refresh(){
    const list=match(data[category.value],filter.value);
    if(sort.value!=='default')list.sort((a,b)=>(a.w-b.w)*(sort.value==='low'?1:-1));
    $('#count').textContent=list.length?'共 '+list.length+' 款':'没有匹配的型号，请尝试其他关键词。';
    $('#library').innerHTML=cards(list);
  }
  filter.oninput=sort.onchange=refresh;
  category.onchange=()=>{history.replaceState(null,'','#'+category.value);filter.value='';refresh()};
  window.onhashchange=()=>{category.value=location.hash==='#cpu'?'cpu':'gpu';refresh()};
  window.onhashchange();
}
document.querySelectorAll('[data-pair]').forEach(button=>button.onclick=()=>{
  const pair=button.dataset.pair.split(',').map(lookup);
  mode=pair[0].type;
  selected[mode]=pair;
  history.replaceState(null,'','#'+mode);
  render();
  $('#start').click();
});

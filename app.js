const $=id=>document.getElementById(id);
let city;
try {
  city=parseCity(cityData);
  if(city.nodes.length!==20 || city.roads.length!==35 || !['Ambulance','Fire','Police'].every(s=>city.nodes.some(n=>n.service===s)))
    throw new Error('The supplied scenarios need the original city layout.');
} catch(error){
  document.querySelector('main').textContent='Cannot load the map. '+error.message+' Check city.txt and rebuild the page.';
  throw error;
}
const {nodes,roads}=city;
const nameOf=i=>nodes[i].name;
const minutes=t=>isFinite(t)?t+' min':'No route';
const itinerary=r=>r.path.map(nameOf).join(' → ')||'No route';
const normal=graph(city,new Set(),new Set());
let closed=new Set(),traffic=new Set(),service='Ambulance',mode='block',plan,baseline,adj;
let historyList=[];
const validNode=id=>/^[0-9]+$/.test(String(id)) && String(+id)===String(id) && +id<nodes.length;
function validEntry(e){
  const validRoads=list=>Array.isArray(list) && list.every(id=>Number.isInteger(id) && id>=0 && id<roads.length);
  return e && ['Ambulance','Fire','Police'].includes(e.service) && (e.start==='auto'||validNode(e.start))
    && validNode(e.end) && validRoads(e.closed) && validRoads(e.traffic)
    && !e.traffic.some(id=>e.closed.includes(id)) && typeof e.summary==='string';
}
try{
  const saved=JSON.parse(localStorage.getItem('grid-v1')||'[]');
  if(Array.isArray(saved)) historyList=saved.filter(validEntry).slice(0,30);
}catch{ /* The planner also works when the browser blocks local storage. */ }

let previous=[];
function remember(){
  previous.push({closed:[...closed],traffic:[...traffic],scenario:$('scenario').value});
  if(previous.length>50) previous.shift();
}
$('undo').onclick=()=>{
  const state=previous.pop();
  if(!state) return;
  closed=new Set(state.closed);traffic=new Set(state.traffic);
  $('scenario').value=state.scenario;update();
};
$('plus').onclick=()=>scaleMap(zoom+.5);
$('minus').onclick=()=>scaleMap(zoom-.5);
$('fit').onclick=()=>scaleMap(1);

const options=nodes.map((p,i)=>'<option value="'+i+'">'+p.name+'</option>').join('');
$('end').innerHTML=options;
$('end').value=13;

function setService(value){
  service=value;
  for(const b of $('service').children) {
    b.classList.toggle('active',b.textContent===value);
    b.setAttribute('aria-pressed',b.textContent===value);
  }
  $('start').innerHTML='<option value="auto">Nearest available station</option>'+
    nodes.map((p,i)=>p.service===value?'<option value="'+i+'">'+p.name+' · '+value+'</option>':'').join('')+
    '<optgroup label="Custom starting point">'+nodes.map((p,i)=>p.service!==value?'<option value="'+i+'">'+p.name+'</option>':'').join('')+'</optgroup>';
}
function update(){
  adj=graph(city,closed,traffic);
  const end=+$('end').value;
  const candidates=$('start').value==='auto'?nodes.map((n,i)=>n.service===service?i:-1).filter(i=>i>=0):[+$('start').value];
  plan=candidates.map(i=>solve(adj,i,end)).sort((a,b)=>a.time-b.time)[0];
  // Keep the start fixed so the comparison measures only the effect of road changes.
  baseline=solve(normal,plan.start,end);
  const delta=plan.time-baseline.time;
  $('undo').disabled=!previous.length;
  $('mobileTime').textContent=minutes(plan.time)+(delta>0&&isFinite(delta)?'  ·  +'+minutes(delta)+' delay':'')+'  /  '+nameOf(plan.start)+' → '+nameOf(end);
  const selected=$('roadList').value||'0';
  $('roadList').innerHTML=roads.map((r,i)=>`<option value="${i}">${roadName(i)} · ${closed.has(i)?'Closed':minutes(r.w+(traffic.has(i)?5:0))}</option>`).join('');
  $('roadList').value=selected;
  roadAction();
  const available=plan.path.length>0;
  const same=plan.start===end;
  $('results').innerHTML=`<div class="metrics">
    <div><small>Travel time</small>${available?'<strong>'+plan.time+'</strong> min':'<strong class="fail">No route</strong>'}</div>
    <div><small>Normal</small><b>${minutes(baseline.time)}</b></div>
    <div><small>Delay</small><b class="${delta>0?'later':''}">${available?(delta>0?'+':'')+minutes(delta):'—'}</b></div></div>
    <div class="kicker">${same?'Already at the incident':available?'Route from '+nameOf(plan.start):'Incident at '+nameOf(end)}</div>
    <div>${plan.path.map(i=>`<div class="route">${nameOf(i)}<small>${minutes(plan.dist[i])}</small></div>`).join('')||
      '<p>No open route from '+($('start').value==='auto'?'any '+service.toLowerCase()+' station':nameOf(plan.start))+'. Restore a road or change the start.</p>'}</div>
    <p class="status ${plan.lost.length?'warning':''}">${plan.lost.length?'Unreachable from '+nameOf(plan.start)+' · '+plan.lost.map(nameOf).join(', '):'All '+nodes.length+' locations reachable'}</p>`;
  $('hint').textContent=(mode==='block'?'Click a road to close it or reopen it.':'Click a road to add or remove a five-minute delay.')+' A = start, B = incident. Select a location to move B.';
  $('changes').innerHTML=[...closed,...traffic].map(id=>`<div class="spread notice sep"><span>${closed.has(id)?'Closed':'Slow'} · ${roadName(id)}</span><button class="textbtn" onclick="clearRoad(${id})">Restore</button></div>`).join('');
  $('save').textContent='Save route';
  draw();
  analysis();
}
function roadName(i){
  const r=roads[i];
  return nameOf(r.a)+(r.both?' ↔ ':' → ')+nameOf(r.b);
}
function roadAction(){
  const id=+$('roadList').value;
  $('applyRoad').textContent=mode==='block'?(closed.has(id)?'Reopen road':'Close road'):(traffic.has(id)?'Clear traffic':'Add traffic');
}
$('roadList').onchange=roadAction;
$('applyRoad').onclick=()=>toggleRoad(+$('roadList').value);

function clearRoad(id){
  remember();closed.delete(id);traffic.delete(id);$('scenario').value='custom';update();
}
function toggleRoad(id){
  const target=mode==='block'?closed:traffic;
  if(target.has(id)) return clearRoad(id);
  remember();closed.delete(id);traffic.delete(id);target.add(id);
  $('scenario').value='custom';update();
}

function analysis(){
  const check=bellmanFord(adj,plan.start);
  $('analysis').innerHTML=`<div class="spread"><h2>Route comparison</h2><button onclick="show(0)">Back to planner</button></div>
  <div class="analysis"><b>All roads open · ${minutes(baseline.time)}</b><p>${itinerary(baseline)}</p></div>
  <div class="analysis"><b>Current conditions · ${minutes(plan.time)}</b><p>${itinerary(plan)}</p></div>
  <h2>Algorithm check</h2><p>From ${nameOf(plan.start)}, Dijkstra and Bellman-Ford ${check.every((d,i)=>d===plan.dist[i])?'give the same result for every location.':'disagree. Check the graph.'} BFS reached ${nodes.length-plan.lost.length} of ${nodes.length} locations.</p>
  <p>Active network · ${nodes.length} vertices · ${adj.flat().length} directed edges · ${closed.size} closed roads · ${traffic.size} delayed roads</p>
  <details class="analysis"><summary>How the algorithms work</summary>
  <p>V counts locations and E counts open directed edges. Dijkstra’s algorithm scans the unvisited locations and picks the one with the shortest known travel time. Every road takes time, so a later detour cannot improve that result. The planner follows the previous stops backwards to recover the route. Each run takes O(V² + E) time.</p>
  <p>Breadth-first search (BFS) follows open roads in the direction of travel. Any location it misses is unreachable from this starting point. The search takes O(V + E) time.</p>
  <p>Bellman-Ford checks every edge on each pass. It stops when no travel time improves or after V − 1 passes. Its worst-case running time is O(VE). The graph takes O(V + E) space, and each algorithm needs O(V) extra space per run.</p>
  <p>Automatic dispatch compares travel times from all stations for the selected service. If two tie, the first station in the data file wins. Both routes above start at the same location.</p>
  <b>Order in which Dijkstra’s algorithm confirmed travel times</b><p>${plan.order.map(nameOf).join(' → ')}</p></details>
  <div class="tablewrap"><table><thead><tr><th>Location</th><th>Normal</th><th>Dijkstra</th><th>Bellman-Ford</th><th>BFS</th></tr></thead><tbody>${nodes.map((n,i)=>`<tr><td>${n.name}</td><td>${minutes(baseline.dist[i])}</td><td>${minutes(plan.dist[i])}</td><td>${minutes(check[i])}</td><td>${plan.lost.includes(i)?'Unreachable':'Reachable'}</td></tr>`).join('')}</tbody></table></div>`;
}

function show(i){
  ['planner','analysis','history'].forEach((id,j)=>{
    $(id).hidden=i!==j;
    document.querySelectorAll('nav button')[j].classList.toggle('on',i===j);
  });
  if(i===2) renderHistory();
  if(i===0 && $('viewport').clientWidth && zoom===1) scaleMap(1);
  document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-current',i===j?'page':'false'));
  window.scrollTo(0,0);
}
function persist(){
  try{localStorage.setItem('grid-v1',JSON.stringify(historyList));return true}catch{return false}
}
function renderHistory(){
  $('history').innerHTML='<h2>Saved routes</h2><p>Choose Save route in the planner to replay a trip here. This browser keeps your last 30 trips. If local storage is unavailable, reloading the page clears the list.</p>';
  if(!historyList.length){
    const empty=document.createElement('p');
    empty.textContent='No saved routes yet.';
    $('history').append(empty);
  }
  historyList.forEach((entry,i)=>{
    const row=document.createElement('div');
    row.className='analysis sep';
    const p=document.createElement('p');
    p.textContent=entry.summary;
    row.append(p);
    for(const label of ['Replay','Delete']){
      const button=document.createElement('button');
      button.textContent=label;
      button.onclick=()=>{
        if(label==='Delete'){historyList.splice(i,1);persist();renderHistory();return;}
        previous=[];setService(entry.service);
        $('start').value=entry.start;$('end').value=entry.end;
        closed=new Set(entry.closed);traffic=new Set(entry.traffic);
        $('scenario').value='custom';update();show(0);
      };
      row.append(button);
    }
    $('history').append(row);
  });
}
$('save').onclick=()=>{
  historyList.unshift({service,start:$('start').value,end:$('end').value,closed:[...closed],traffic:[...traffic],
    summary:[new Date().toLocaleString(),service,minutes(plan.time),plan.path.length?itinerary(plan):nameOf(plan.start)+' → '+nameOf(plan.end)].join(' · ')});
  historyList=historyList.slice(0,30);
  $('save').textContent=persist()?'Saved':'Saved until reload';
};
function scenario(kind){
  previous=[];closed.clear();traffic.clear();
  if(!['normal','bridge','isolate','rush'].includes(kind)) kind='normal';
  if(kind!=='normal'){
    setService('Ambulance');$('start').value=1;
    $('end').value=kind==='isolate'?19:13;
  }
  if(kind==='bridge') closed.add(23);
  if(kind==='rush') traffic=new Set([5,23,10]);
  // Roads 15 and 30 are the only ways into South Gate.
  if(kind==='isolate') closed=new Set([15,30]);
  $('scenario').value=kind;update();
}
function tool(id){
  mode=id;
  for(const key of ['block','delay']){
    $(key).classList.toggle('active',mode===key);
    $(key).setAttribute('aria-pressed',mode===key);
  }
  update();
}
$('scenario').onchange=e=>scenario(e.target.value);
$('start').onchange=$('end').onchange=update;
for(const b of $('service').children) b.onclick=()=>{setService(b.textContent);update()};
for(const key of ['block','delay']) $(key).onclick=()=>tool(key);
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>show(i));
$('map').onclick=e=>{
  const g=e.target.closest('g[data-road],g[data-place]');
  if(!g) return;
  if(g.hasAttribute('data-road')) {$('roadList').value=g.dataset.road;toggleRoad(+g.dataset.road);}
  else {$('end').value=g.dataset.place;update();}
};
$('map').onkeydown=e=>{
  if(!e.repeat && (e.key==='Enter'||e.key===' ')){e.preventDefault();$('map').onclick(e);}
};
function reset(){
  setService('Ambulance');$('start').value=1;$('end').value=13;
  $('roadList').value='0';show(0);mode='block';scenario('normal');tool('block');scaleMap(1);
}
$('reset').onclick=reset;
reset();

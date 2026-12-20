// Both versions read one record per line. Reject incomplete rows before building edges.
function parseCity(text) {
  const lines=text.trim().split(/\r?\n/).map(s=>s.trim());
  const count=lines.shift(),n=Number(count);
  const integer=(v,max)=>/^\d+$/.test(v) && Number(v)<=max;
  if(!integer(count,1000)||n<1||lines.length<=n) throw Error('Check the location count and roads.');
  const nodes=lines.splice(0,n).map((line,i)=>{
    const [x,y,service,...name]=line.split(/\s+/);
    if(!integer(x,840)||!integer(y,632)||!['Ambulance','Fire','Police','-'].includes(service)
       ||!name.length||/[<>&]/.test(name.join(' '))) throw Error('Invalid location '+i+'.');
    return {x:+x,y:+y,service,name:name.join(' ')};
  });
  const arcs=new Set();
  const roads=lines.map((line,i)=>{
    const [a,b,w,dir,...extra]=line.split(/\s+/);
    if(extra.length||!integer(a,n-1)||!integer(b,n-1)||+a===+b||!integer(w,100000)||+w<1
       ||!['B','F'].includes(dir)) throw Error('Invalid road '+i+'.');
    const add=(u,v)=>{
      const key=Number(u)+'/'+Number(v);
      if(arcs.has(key)) throw Error('Duplicate direction on road '+i+'.');
      arcs.add(key);
    };
    add(a,b);
    if(dir==='B') add(b,a);
    return {a:+a,b:+b,w:+w,both:dir==='B'};
  });
  return {nodes,roads};
}

function graph(city,closed,traffic) {
  const adj=city.nodes.map(()=>[]);
  city.roads.forEach(({a,b,w,both},id)=>{
    // Skip the whole road before adding either direction.
    if(closed.has(id)) return;
    const cost=w+(traffic.has(id)?5:0);
    adj[a].push({to:b,cost,id});
    if(both) adj[b].push({to:a,cost,id});
  });
  return adj;
}

// Scanning 20 locations keeps the code simple and avoids a priority queue.
function dijkstra(adj,start) {
  const dist=adj.map(()=>Infinity), prev=adj.map(()=>-1), done=new Set(), order=[];
  dist[start]=0;
  while(true) {
    let u=-1;
    for(let i=0;i<adj.length;i++)
      if(!done.has(i) && dist[i]<Infinity && (u<0 || dist[i]<dist[u])) u=i;
    if(u<0) break; // All remaining locations are unreachable.
    done.add(u);
    order.push(u);
    for(const {to,cost} of adj[u]) {
      if(dist[u]+cost<dist[to]) {
        dist[to]=dist[u]+cost;
        prev[to]=u;
      }
    }
  }
  return {dist,prev,order};
}

function bfs(adj,start) {
  const queue=[start],seen=new Set(queue);
  for(let head=0;head<queue.length;head++)
    for(const {to} of adj[queue[head]])
      if(!seen.has(to)) {seen.add(to);queue.push(to);}
  return adj.map((_,i)=>i).filter(i=>!seen.has(i));
}

function bellmanFord(adj,start) {
  const dist=adj.map(()=>Infinity);
  dist[start]=0;
  for(let pass=1;pass<adj.length;pass++) {
    let changed=false;
    adj.forEach((edges,u)=>{
      for(const {to,cost} of edges)
        if(dist[u]+cost<dist[to]) {dist[to]=dist[u]+cost;changed=true;}
    });
    if(!changed) break;
  }
  return dist;
}

function solve(adj,start,end) {
  const {dist,prev,order}=dijkstra(adj,start),path=[];
  // Check the distance first. Otherwise a blocked trip would look like a one-stop route.
  if(isFinite(dist[end]))
    for(let v=end;v!==-1;v=prev[v]) path.push(v);
  return {start,end,time:dist[end],path:path.reverse(),lost:bfs(adj,start),dist,order};
}
if(typeof module!=='undefined') module.exports={parseCity,graph,solve,bellmanFord};

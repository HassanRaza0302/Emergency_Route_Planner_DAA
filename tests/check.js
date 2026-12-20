const fs=require('fs'),assert=require('assert'),vm=require('vm');
const {graph,parseCity,solve,bellmanFord}=require('../engine');
const city=parseCity(fs.readFileSync('city.txt','utf8'));
const expected=fs.readFileSync(0,'utf8').trim().split(/\s+/).map(Number);
let count=0;
assert.equal(expected.length,80000);
const before=performance.now();
for(let id=0;id<200;id++){
  const closed=new Set(),slow=new Set();
  if(id>=1&&id<=35) closed.add(id-1);
  if(id===36){closed.add(15);closed.add(30);}
  if(id>=37&&id<72) slow.add(id-37);
  if(id===72) [5,23,10].forEach(i=>slow.add(i));
  let seed=id;
  if(id>72) for(let i=0;i<city.roads.length;i++){
    seed=(1664525*seed+1013904223)>>>0;
    const choice=(seed>>>16)%10;
    if(id===73||choice<3) closed.add(i);
    else if(choice<6) slow.add(i);
  }
  const adj=graph(city,closed,slow);
  for(let s=0;s<20;s++){
    const bf=bellmanFord(adj,s);
    for(let t=0;t<20;t++){
      const r=solve(adj,s,t);
      assert.equal(r.time,bf[t]);
      assert.equal(r.lost.includes(t),!isFinite(r.time));
      assert.equal(isFinite(r.time)?r.time:-1,expected[count++]);
      if(isFinite(r.time)){
        assert.equal(r.path[0],s);
        assert.equal(r.path.at(-1),t);
        let sum=0;
        for(let i=1;i<r.path.length;i++)sum+=adj[r.path[i-1]].find(e=>e.to===r.path[i]).cost;
        assert.equal(sum,r.time);
      } else assert.equal(r.path.length,0);
    }
  }
}
console.log(count,'route checks passed in',Math.round(performance.now()-before),'ms');
assert.throws(()=>parseCity('0'));
const raw=fs.readFileSync('city.txt','utf8');
for(const row of ['0 1 0 B','0 1 -1 B','0 1 4 X','0 21 2 B','0 1 4 B extra','1 1 4 B','1 2 2 F','0 1 4','0 1 200000 B'])
  assert.throws(()=>parseCity(raw.replace('0 1 4 B',row)));
assert.throws(()=>parseCity(raw.replace('Police Gulgasht','Police')));
assert.throws(()=>parseCity(raw.replace('Police Gulgasht','Unknown Gulgasht')));
assert.throws(()=>parseCity(raw.replace('95 80','950 80')));
console.log('13 invalid map checks passed');
// These controls let Node run the page script without rendering the map.
const element=()=>({style:{},clientWidth:800,clientHeight:600,scrollLeft:0,scrollTop:0,classList:{toggle(){}},setAttribute(){},append(){},children:[]});
const els={},get=id=>els[id]??=element();
get('service').children=['Ambulance','Fire','Police'].map(textContent=>({...element(),textContent}));
const nav=[element(),element(),element()];
const context=vm.createContext({document:{getElementById:get,querySelectorAll:()=>nav,createElement:element},window:{scrollTo(){}},localStorage:{getItem(){return '[null,{"start":"bad"}]'},setItem(){throw Error("No storage")}}});
const run=code=>vm.runInContext(code,context);
run(fs.readFileSync('EmergencyRoutePlanner.html','utf8').split('<script>')[1].split('</script>')[0]);
assert.equal(run('plan.time'),11);
assert.equal(run('toggleRoad(23);plan.time'),14);
assert.equal(run('scenario("isolate");plan.lost.join()'),'19');
assert.equal(run('plan.time'),Infinity);
run('$("save").onclick();show(2);reset();tool("delay");toggleRoad(5)');
// The detour through Saddar saves a minute over waiting in traffic.
assert.equal(run('plan.time'),15);
run('reset();setService("Police");$("start").value="auto";update()');
assert.equal(run('plan.start'),8);
assert.equal(run('plan.time'),6);
assert.equal(run('validEntry({})'),false);
assert.equal(run('historyList.length'),1);
assert.equal(run('reset();$("end").value=1;update();plan.time'),0);
assert(run('$("map").innerHTML.includes(">AB<")'));
assert.equal(run('reset();toggleRoad(23);$("undo").onclick();plan.time'),11);
assert.equal(run('scenario("rush");plan.time'),16);
assert.equal(run('scenario("bridge");plan.time'),14);
assert.equal(run('reset();$("start").value="auto";update();plan.start'),14);
assert.equal(run('for(let i=0;i<35;i++) $("save").onclick(); historyList.length'),30);
assert.equal(run('$("save").textContent'),'Saved until reload');
assert.equal(run('scaleMap(5);zoom'),3);
assert.equal(run('scaleMap(0);zoom'),1);
console.log('Planner controls passed the simulated checks');

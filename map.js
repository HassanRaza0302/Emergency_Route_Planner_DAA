// Draw the base map once. Only the roads and markers change during a trip.
function baseMap(){
  let seed=332;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  let blocks='';
  for(let y=-90;y<780;y+=53){
    for(let x=-130;x<1000;x+=80){
      if(random()<.07) continue;
      const w=28+random()*42,h=14+random()*24;
      blocks+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="'+(random()<.14?'#d7e4cd':'#dddfd3')+'"/>';
    }
  }
  return `<defs>
    <pattern id="neighbourhood" width="160" height="106" patternUnits="userSpaceOnUse">
      <rect width="160" height="106" fill="#e8e9df"/>
      <path d="M0 1H160M0 54H160M1 0V106M81 0V53M40 53V106M121 53V106" stroke="#fafaf4" stroke-width="5"/>
      <path d="M5 9H70M96 46H150M6 62H31M52 98H106M130 98H154" stroke="#dcdfd4" stroke-width="6"/>
    </pattern>
    <pattern id="trees" width="24" height="25" patternUnits="userSpaceOnUse"><rect width="24" height="25" fill="#c2dab3"/><circle cx="6" cy="6" r="3" fill="#b0cfa1"/><circle cx="19" cy="18" r="4" fill="#b8d4a9"/></pattern>
    <g id="grid"><rect x="-600" y="-300" width="2200" height="1300" fill="url(#neighbourhood)"/><g opacity=".62">${blocks}</g></g>
    <clipPath id="east"><path d="M480 -500L545 160 525 360 475 1000H1600V-500Z"/></clipPath>
    <clipPath id="south"><path d="M-500 410L240 350 440 467 1100 390V1100H-500Z"/></clipPath>
    <path id="water" d="M-400 395C-120 365 25 271 190 295S419 366 575 321 722 282 920 338L1500 395"/>
  </defs>
  <use href="#grid" transform="rotate(-12 400 310)"/>
  <use href="#grid" clip-path="url(#east)" transform="rotate(17 660 200)"/>
  <use href="#grid" clip-path="url(#south)" transform="rotate(7 430 510)"/>
  <path fill="url(#trees)" d="M-300 -200H145L104 22 55 54 31 138 -160 165ZM287 115L370 96 397 172 343 204 302 188ZM696 124L868 80 904 206 777 193 751 165ZM-100 412L48 393 70 467 16 505 -120 493ZM468 424L529 395 562 481 501 506ZM255 616L380 575 425 705H232Z"/>
  <g fill="none" stroke="#fffef6" stroke-width="7" stroke-linejoin="round">
  <path d="M-140 203L129 157 224 56 450 12 497 157 654 168 899 -95M-85 595L192 471 345 435 504 480 780 436 920 568M141 -70L169 133 205 248 160 441 111 665M916 219L714 177 646 255 681 493 623 706"/>
  <path d="M-40 30L178 78 380 43 568 68 660 18 980 94M-50 403L302 376 330 200 477 120 698 70M242 692L333 460 484 394 571 371 788 366 976 435"/>
  </g>
  <path d="M-160 686L155 497 400 463 662 591 1080 666" fill="none" stroke="#a2a89e" stroke-width="4"/>
  <path d="M-160 686L155 497 400 463 662 591 1080 666" fill="none" stroke="#f5f5ed" stroke-width="2" stroke-dasharray="6 4"/>
  <use href="#water" stroke="#c7dfc2" stroke-width="43" fill="none"/>
  <use href="#water" stroke="#94cbd8" stroke-width="27" fill="none"/>
  <use href="#water" stroke="#acdce5" stroke-width="23" fill="none"/>
  <text x="137" y="300" fill="#326879" font-size="10" letter-spacing="2.3" font-weight="bold" transform="rotate(5 137 300)">CANAL</text>
  <g font-size="11" letter-spacing="3" fill="#617872" font-weight="bold"><text x="285" y="24">NORTH DISTRICT</text><text x="30" y="462" transform="rotate(-12 30 462)">CANTT</text><text x="541" y="598">SOUTH DISTRICT</text></g>
  <g transform="translate(804 36)" fill="#244744"><text y="-10" text-anchor="middle" font-size="12" font-weight="bold">N</text><path d="M0 -7L-8 16L0 10L8 16Z"/></g>`;
}

// A gentle bend leaves room for a time label at the road's midpoint.
function geometry({a,b},id){
  const A=nodes[a],B=nodes[b],dx=B.x-A.x,dy=B.y-A.y;
  const angle=Math.atan2(dy,dx),bend=[7,-8,5,-6,9,-5][id%6];
  const x=(A.x+B.x)/2-Math.sin(angle)*bend,y=(A.y+B.y)/2+Math.cos(angle)*bend;
  const path=`M${A.x} ${A.y}Q${2*x-(A.x+B.x)/2} ${2*y-(A.y+B.y)/2} ${B.x} ${B.y}`;
  return {x,y,angle:angle*180/Math.PI,path};
}

let backdrop='',zoom=1;
function scaleMap(level){
  const view=$('viewport'),old=zoom;
  zoom=Math.min(3,Math.max(1,level));
  const cx=(view.scrollLeft+view.clientWidth/2)/old,cy=(view.scrollTop+view.clientHeight/2)/old;
  $('map').style.width=$('map').style.height=zoom*100+'%';
  view.scrollLeft=cx*zoom-view.clientWidth/2;
  view.scrollTop=cy*zoom-view.clientHeight/2;
  $('plus').disabled=zoom>=3;
  $('minus').disabled=zoom<=1;
}
function draw(){
  const focus=document.activeElement?.closest?.('[data-place],[data-road]');
  const selector=focus && (focus.hasAttribute('data-place')?'[data-place="'+focus.dataset.place+'"]':'[data-road="'+focus.dataset.road+'"]');
  if(!backdrop) backdrop=baseMap();
  let base='',overlay='',controls='',markers='';
  roads.forEach((r,id)=>{
    const {a,b,w,both}=r;
    const {x,y,angle,path}=geometry(r,id);
    const step=plan.path.findIndex((v,i)=>i>0 && ((v===b && plan.path[i-1]===a)||(v===a && plan.path[i-1]===b)));
    const used=step>0,blocked=closed.has(id),slow=traffic.has(id);
    const ink=blocked?'#ad1f42':slow?'#885000':used?'#b93408':'#455e5b';
    const label=roadName(id)+' · '+(blocked?'closed':minutes(w+(slow?5:0))+(slow?' with traffic':''));
    const line=(color,size,dash='')=>`<path d="${path}" stroke="${color}" stroke-width="${size}" stroke-dasharray="${dash||'none'}" fill="none"/>`;
    base+=line('#b3bdb1',12)+line('#fffefa',9);
    if(used) overlay+=line('#fffaf3',14)+line('#ed541e',9);
    if(blocked) overlay+=line(ink,6,'9 5');
    if(slow) overlay+=line('#e4a212',used?4:6,'5 3');
    const arrowAngle=angle+(used&&plan.path[step]===a?180:0);
    controls+=`<g class="road" role="button" tabindex="0" aria-label="${label}" data-road="${id}">
      <title>${label}</title><path class="hit" d="${path}" stroke="transparent" stroke-width="28" fill="none"/>
      ${(!both||used)&&!blocked?`<path transform="translate(${x} ${y}) rotate(${arrowAngle})" d="M21 -6L32 0L21 6Z" fill="${used?'#fff':'#254847'}" stroke="${used?'#a83a15':'#fff'}" stroke-width=".8"/>`:''}
      <rect x="${x-12}" y="${y-10}" width="24" height="20" rx="6" fill="${blocked||used||slow?ink:'#fffefa'}" stroke="${blocked||used||slow?'white':'#b3bdb1'}"/>
      <text x="${x}" y="${y+4.5}" font-size="${blocked?17:13}" fill="${blocked||used||slow?'white':ink}" text-anchor="middle" font-weight="bold">${blocked?'×':w+(slow?5:0)}</text></g>`;
  });
  nodes.forEach(({x,y,name,service:s},i)=>{
    const origin=i===plan.start,end=i===plan.end,station=s===service,lost=plan.lost.includes(i);
    const fill=end?'#b7390d':origin?'#006355':lost?'#a12542':station?'#006355':plan.path.includes(i)?'#e54d15':'#294747';
    const symbol=end&&origin?'AB':end?'B':origin?'A':lost?'×':station?'+':'';
    const above=[1,2,3,4,6,7,8,9,11,12,14].includes(i);
    const offset=(above?-1:1)*(symbol?28:21);
    markers+=`<g class="place" tabindex="0" role="button" data-place="${i}" aria-label="Set incident at ${name}${lost?', unreachable':''}">
      <title>${name}${station?' · '+s+' station':''}${lost?' · unreachable':''}</title>
      <circle cx="${x}" cy="${y}" r="17" fill="transparent"/>
      <circle class="marker" cx="${x}" cy="${y}" r="${origin||end?16:symbol?11:7}" stroke="#fff" stroke-width="3" fill="${fill}"/>
      <text x="${x}" y="${y+5}" text-anchor="middle" font-weight="bold" fill="#fff" font-size="14">${symbol}</text>
      <text x="${x}" y="${y+offset+5}" text-anchor="middle" font-weight="bold" font-size="14" stroke="#f8f9f1" stroke-width="5" stroke-linejoin="round" paint-order="stroke" fill="#183534">${name}</text></g>`;
  });
  $('map').innerHTML=`<svg viewBox="0 0 840 632" style="overflow:visible" aria-label="Multan simulation. A is the start and B is the incident.">${backdrop}<g stroke-linecap="round">${base}${overlay}</g>${controls}${markers}</svg>`;
  // Replacing the SVG discards the focused element. Return to the same map control.
  if(selector) $('map').querySelector(selector)?.focus({preventScroll:true});
}

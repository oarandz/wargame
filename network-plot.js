/* Static, local SVG diagram for a single spectator report. */
(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const views = new WeakMap();
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const safeInk = colour => /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(colour) ? colour : '#7b9187';
  const countryName = team => team.name?.trim() || `Team ${team.id + 1}`;
  function svg(tag, attrs = {}, text) {
    const el = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // A staggered lattice reserves space for labels and makes positions repeatable.
  // Place close allies in nearby slots; isolated countries still get their own slot.
  function slotsFor(n, w, h) {
    const cols = clamp(Math.round(Math.sqrt(n * w / (h * 1.22))), 1, n);
    const rows = Math.ceil(n / cols), slots = [];
    const marginX = Math.min(w * .12, n > 32 ? 26 : 48), marginY = n > 32 ? 16 : 23;
    for (let row = 0; row < rows; row++) {
      const count = Math.floor(n / rows) + (row < n % rows ? 1 : 0);
      const width = w - marginX * 2, height = h - marginY * 2;
      const dx = width / count, dy = height / rows;
      for (let col = 0; col < count; col++) {
        const stretch = rows > 1 && count > 1 ? .17 * (row % 2 ? 1 : -1) : 0;
        // Offset alternate columns slightly; links between peers remain distinct.
        const lift = count > 1 && rows > 1 ? (col % 2 ? .12 : -.12) : 0;
        slots.push({x: Math.round(marginX + dx * (col + .5 + stretch)),
          y: Math.round(marginY + dy * (row + .5 + lift) - (n <= 32 ? 5 : 0)), dx, dy});
      }
    }
    return slots;
  }

  function arrange(teams, edges, slots) {
    const index = new Map(teams.map((t, i) => [t.id, i]));
    const neighbours = teams.map(() => []), n = teams.length;
    for (const edge of edges) {
      const a = index.get(edge.a), b = index.get(edge.b);
      if (a === undefined || b === undefined || a === b) continue;
      const weight = edge.kind === 'alliance' ? 4 + Math.max(0, edge.score || 0) * .25
        : edge.kind === 'war' ? .85 : n <= 24 ? .20 : 0;
      if (!weight) continue;
      neighbours[a].push([b, weight]); neighbours[b].push([a, weight]);
    }
    // In a very dense network many placements are equivalent. Use the strongest
    // local ties for layout. Every published tie is still drawn in the diagram.
    for (const ties of neighbours) {
      ties.sort((a,b) => b[1] - a[1] || a[0] - b[0]);
      if (ties.length > 12) ties.length = 12;
    }
    const placement = teams.map((_, i) => i);
    const distance = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2;
    function gain(i, dest, skip) {
      const from = slots[placement[i]], to = slots[dest];
      let result = 0;
      for (const [j, weight] of neighbours[i]) if (j !== skip) {
        const peer = slots[placement[j]];
        result += weight * (distance(from,peer) - distance(to,peer));
      }
      return result;
    }
    for (let pass=0; pass<3; pass++) {
      let changed = false;
      for (let i=0; i<n; i++) {
        let best=i, bestGain=1;
        for (let j=i+1; j<n; j++) {
          const improvement = gain(i, placement[j], j) + gain(j, placement[i], i);
          if (improvement>bestGain) {best=j;bestGain=improvement;}
        }
        if (best!==i) { [placement[i],placement[best]] = [placement[best],placement[i]]; changed=true; }
      }
      if (!changed) break;
    }
    return placement;
  }

  const edgeLabels = {contact:'Contact',alliance:'Alliance',war:'War'};
  function route(a,b,straight,obstacles,w,h) {
    if (straight) return {d:`M${a.x},${a.y}L${b.x},${b.y}`,x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
    const normalX=-dy/length,normalY=dx/length,baseBend=Math.min(length*.09,16);
    let bend=baseBend;
    // A link running straight through a third country's dot could suggest two
    // entirely different relationships. Prefer a clear arc in smaller diagrams.
    if (obstacles.length) {
      let best=Infinity;
      for (const depth of [baseBend,-baseBend,35,-35,65,-65,100,-100]) {
        let cost=Math.abs(depth)*.07;
        for (const p of obstacles) {
          if (p===a||p===b) continue;
          const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/(length*length);
          if (t<=0||t>=1) continue;
          const curve=2*t*(1-t)*depth;
          const x=a.x+dx*t+normalX*curve,y=a.y+dy*t+normalY*curve;
          const clearance=Math.hypot(p.x-x,p.y-y);
          cost+=Math.max(0,20-clearance)**2;
          // Labels are under their dots. Avoid their nearest few letters too.
          if (Math.abs(x-p.x)<22&&y>p.y+10&&y<p.y+28) cost+=25;
        }
        const midX=(a.x+b.x)/2+normalX*depth/2,midY=(a.y+b.y)/2+normalY*depth/2;
        if (midX<6||midY<6||midX>w-6||midY>h-6) cost+=1000;
        if (cost<best) {best=cost;bend=depth;}
        if (cost<=baseBend*.07) break;
      }
    }
    const x=Math.round((a.x+b.x)/2+normalX*bend), y=Math.round((a.y+b.y)/2+normalY*bend);
    return {d:`M${a.x},${a.y}Q${x},${y} ${b.x},${b.y}`,x,y};
  }

  // Place scores on their actual curves. Reserve the country names and dots,
  // then give short links first choice because they have fewer possible slots.
  function scoreLabels(graph,links,names,positions,boxes,w,h) {
    const layer=svg('g',{class:'network-scores'});
    graph.append(layer);
    for(const p of positions.values())boxes.push({x:p.x-14,y:p.y-14,w:28,h:28});
    for(const link of links) {
      const a=positions.get(link.edge.a),b=positions.get(link.edge.b);
      link.ax=a.x; link.ay=a.y; link.dx=b.x-a.x; link.dy=b.y-a.y;
      link.bx=2*link.curve.x-a.x-b.x; link.by=2*link.curve.y-a.y-b.y;
      link.len2=link.dx**2+link.dy**2||1;
    }
    links.sort((a,b)=>a.len2-b.len2||a.edge.a-b.edge.a||a.edge.b-b.edge.b);
    for(const link of links) {
      const {a,b,score,kind}=link.edge;
      const label=score>0?'+'+score:String(score).replace('-','−');
      const half=label.length===3?17:label.length===2?14:10;
      let best=null,bestCost=Infinity;
      for(let i=0;i<=20;i++) {
        const t=.5+Math.ceil(i/2)*(i%2?-1:1)*.04, bend=t*(1-t);
        const x=link.ax+t*link.dx+bend*link.bx,y=link.ay+t*link.dy+bend*link.by;
        if(x-half<2||x+half>w-2||y<12||y>h-12) continue;
        if(boxes.some(r=>x+half+2>r.x&&x-half-2<r.x+r.w&&y+12>r.y&&y-12<r.y+r.h))continue;
        // Keep crossings visible, especially at the midpoint of a pair of diagonals.
        let cost=Math.abs(t-.5)*15;
        if(links.length<=120)for(const other of links) {
          if(other===link)continue;
          const dx=x-other.ax,dy=y-other.ay,u=(dx*other.dx+dy*other.dy)/other.len2;
          if(u<0||u>1)continue;
          const p=u*(1-u);
          const dist=((dx-u*other.dx-p*other.bx)/half)**2+((dy-u*other.dy-p*other.by)/10)**2;
          if(dist<2)cost+=(2-dist)*5;
          if(cost>=bestCost)break;
        }
        if(cost<bestCost){best={x,y};bestCost=cost;}
        if(cost===0)break;
      }
      if(!best)continue;
      const {x,y}=best;
      boxes.push({x:x-half,y:y-10,w:half*2,h:20});
      const title=`${names.get(a)} and ${names.get(b)} · ${edgeLabels[kind]} (${label})`;
      const mark=svg('g',{class:'network-score','data-a':a,'data-b':b,'data-score':score,
        'data-sign':score>0?'positive':score<0?'negative':'neutral',role:'img','aria-label':title});
      mark.append(svg('title',{},title),svg('path',{d:link.curve.d}),
        svg('rect',{x:x-half,y:y-10,width:half*2,height:20,rx:8}),
        svg('text',{x,y:y+4.5,'text-anchor':'middle'},label));
      layer.append(mark);
    }
    return layer.childElementCount;
  }

  let measure;
  function labelWidth(s) {
    measure ??= document.createElement('canvas').getContext('2d');
    measure.font='600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    return measure.measureText(s).width;
  }
  function shortLabel(name,space) {
    if (labelWidth(name)<=space) return name;
    const chars=Array.from(name);
    let lo=0,hi=chars.length;
    while (lo<hi) {
      const mid=Math.ceil((lo+hi)/2);
      if (labelWidth(chars.slice(0,mid).join('')+'…')<=space) lo=mid; else hi=mid-1;
    }
    return chars.slice(0,lo).join('')+'…';
  }
  function paint(host,state) {
    const {teams:raw,edges,layoutEdges=edges,focus=null,onFocus,onPair,showScores,onScores} = state.model;
    const w=Math.round(host.clientWidth);
    if (!w) return;
    const teams=[...raw].sort((a,b)=>a.id-b.id), n=teams.length;
    if (!n) {host.replaceChildren();return;}
    const baseH=n===1?145:n===2?178:clamp(Math.round((w<480?218:205)+(w<480?9:6.5)*n),245,w<480?560:515);
    const h=showScores&&n>2?clamp(Math.round((layoutEdges.length*5200+n*8000)/w),baseH+Math.min(105,n*8),760):baseH;
    const slots=slotsFor(n,w,h);
    const roster=teams.map(t=>t.id).join(',');
    // Keep countries anchored when the host refreshes, changes a score or applies
    // a filter. The same original network is used when the viewport changes size.
    if (state.roster!==roster || !state.placement) {
      state.roster=roster;state.placement=arrange(teams,layoutEdges,slots);
      state.hadTies=layoutEdges.length>0;
    } else if (!state.hadTies&&layoutEdges.length) {
      state.placement=arrange(teams,layoutEdges,slots);state.hadTies=true;
    }
    state.width=w;
    const pendingFocus=host.contains(document.activeElement)?Number(document.activeElement.dataset.team):null;
    const ids=new Set(teams.map(t=>t.id)),positions=new Map(teams.map((t,i)=>[t.id,slots[state.placement[i]]]));
    const obstacles=n<=40?slots:[];
    const names=new Map(teams.map(t=>[t.id,countryName(t)]));
    const graph=svg('svg',{viewBox:`0 0 ${w} ${h}`,class:'network-canvas',role:'group','aria-label':'Country relationship network'});
    graph.append(svg('desc',{},'Countries are buttons. Use left and right arrow keys to move between countries and Enter to show their relationships.'));
    const layers={}, degree=new Map(),connected=new Set(), dense=edges.length>=900;
    const buckets=new Map(),links=[];
    let known=0;
    for (const kind of ['contact','alliance','war']) {
      layers[kind]=svg('g',{class:'network-edge-layer'});graph.append(layers[kind]);
    }
    const band = edges.length > 3000 && focus===null ? ' dense' : '';
    for (const edge of edges) {
      const {a,b,kind,score}=edge;
      if (!layers[kind]||a===b||!ids.has(a)||!ids.has(b)) continue;
      const weight=kind==='contact'?1:kind==='war'?6:4;
      degree.set(a,(degree.get(a)||0)+weight);degree.set(b,(degree.get(b)||0)+weight);
      if (focus===a) connected.add(b);if (focus===b) connected.add(a);
      const muted=focus!==null&&a!==focus&&b!==focus, emphasis=kind!=='contact'&&Number.isInteger(score)&&Math.abs(score)>=8;
      const curve=route(positions.get(a),positions.get(b),edges.length>180,obstacles,w,h);
      const d=curve.d;
      if(showScores&&!muted&&Number.isInteger(score)) {
        known++;
        // Thousands of contacts can share one chart. Keep the drawing bounded
        // and let the country picker expose the complete list for any team.
        if(links.length<500)links.push({edge,curve});
      }
      const classes=`network-edge network-edge-${kind}${muted?' network-muted':''}${emphasis?' strong':''}${band}`;
      if (dense) {
        let bucket=buckets.get(classes);
        if (!bucket) {bucket={kind,segments:[]};buckets.set(classes,bucket);}
        bucket.segments.push(d);continue;
      }
      const path=svg('path',{class:classes,d,'data-kind':kind,'data-a':a,'data-b':b,'data-edge-count':1});
      if (edges.length<=180 && typeof onPair==='function') {
        const hit=svg('path',{class:'network-edge-hit',d,'data-a':a,'data-b':b});
        hit.append(svg('title',{},`${names.get(a)} and ${names.get(b)} · ${edgeLabels[kind]}${score==null?'':` (${score>0?'+':''}${score})`}`));
        layers[kind].append(hit);
      }
      layers[kind].append(path);
    }
    for (const [classes,{kind,segments}] of buckets) layers[kind].append(svg('path',{
      class:classes,d:segments.join(''),'data-kind':kind,'data-edge-count':segments.length}));

    const rank=[...teams].sort((a,b)=>(Number(b.id===focus)-Number(a.id===focus))||
      (Number(connected.has(b.id))-Number(connected.has(a.id)))||(degree.get(b.id)||0)-(degree.get(a.id)||0)||a.id-b.id);
    const labels=new Map(), envelopes=[];
    for (const t of rank) {
      const p=positions.get(t.id), large=n>32;
      if (large && labels.size>=Math.max(4,Math.floor(w/70))) break;
      const maxWidth=large?Math.min(112,w*.46):Math.max(20,Math.min(200,p.dx*.90));
      const name=shortLabel(names.get(t.id),maxWidth);
      const lw=labelWidth(name)+8, r=large?4:n>16?6:8;
      const x=clamp(p.x,lw/2+3,w-lw/2-3), y=clamp(p.y+r+17,18,h-5);
      const box={x:x-lw/2,y:y-14,w:lw,h:18};
      if (large && envelopes.some(ex=>box.x<ex.x+ex.w && ex.x<box.x+box.w && box.y<ex.y+ex.h && ex.y<box.y+box.h)) continue;
      envelopes.push(box);labels.set(t.id,{x,y,name});
    }
    if(showScores) {
      const shown=scoreLabels(graph,links,names,positions,envelopes,w,h);
      onScores?.(shown,known);
    }
    const nodes=svg('g',{class:'network-nodes'});graph.append(nodes);
    const entryId=ids.has(state.tabId)?state.tabId:ids.has(focus)?focus:teams[0].id;
    for (const t of teams) {
      const id=t.id,p=positions.get(id),active=id===focus,muted=focus!==null&&!active&&!connected.has(id);
      const r=n>100?3.6:n>32?4.7:n>16?6:8;
      const g=svg('g',{role:'button','data-team':id,class:'network-node'+(muted?' network-muted':''),
        tabindex:id===entryId?0:-1,'aria-pressed':active,'aria-label':names.get(id)});
      const hitRadius=Math.max(r+3,Math.min(22,p.dx*.48,p.dy*.46));
      g.append(svg('title',{},names.get(id)),svg('circle',{class:'network-node-hit',cx:p.x,cy:p.y,r:hitRadius}),
        svg('circle',{class:'network-node-ring',cx:p.x,cy:p.y,r:r+3}),
        svg('circle',{class:'network-node-core',cx:p.x,cy:p.y,r,fill:safeInk(t.color)}));
      const label=labels.get(id);
      if (label) g.append(svg('text',{x:label.x,y:label.y,'text-anchor':'middle',class:'network-label'},label.name));
      nodes.append(g);
    }
    graph.addEventListener('click',event=>{
      const node=event.target.closest('[data-team]');
      if (node) {state.tabId=Number(node.dataset.team);onFocus(state.tabId);return;}
      const edge=event.target.closest('[data-a][data-b]');
      if (edge&&onPair) onPair(Number(edge.dataset.a),Number(edge.dataset.b));
    });
    graph.addEventListener('keydown',event=>{
      const node=event.target.closest('[data-team]');if (!node) return;
      const id=Number(node.dataset.team);
      if (event.key==='Enter'||event.key===' ') {event.preventDefault();onFocus(id);return;}
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
      event.preventDefault();const i=teams.findIndex(t=>t.id===id),last=n-1;
      const next=event.key==='Home'?0:event.key==='End'?last:(i+(event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1)+n)%n;
      graph.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');
      state.tabId=teams[next].id;
      const target=nodes.querySelector(`[data-team="${state.tabId}"]`);target.setAttribute('tabindex','0');target.focus({preventScroll:true});
    });
    host.replaceChildren(graph);
    if (pendingFocus!==null&&ids.has(pendingFocus)) nodes.querySelector(`[data-team="${pendingFocus}"]`).focus({preventScroll:true});
  }
  function draw(host,model) {
    let state=views.get(host);
    if (!state) {
      state={width:0};views.set(host,state);
      if (typeof ResizeObserver==='function') {
        state.resize=new ResizeObserver(()=>{
          if (host.clientWidth>0 && state.model && Math.abs(host.clientWidth-state.width)>1) paint(host,state);
        });state.resize.observe(host);
      }
    }
    state.model=model;paint(host,state);
  }
  function clear(host) {
    const state=views.get(host);
    if (state) {
      state.resize?.disconnect();
      state.model=null;
      views.delete(host);
    }
    host.replaceChildren();
  }
  window.TerritoryNetworkPlot=Object.freeze({draw,clear});
})();

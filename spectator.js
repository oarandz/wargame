(() => {
  'use strict';
  const pollMs = 60000;
  const roomPollMs = 10000;
  const roomRead = 'https://acjcwndofkwpupggebnh.supabase.co/rest/v1/rpc/territory_read';
  const publishable = 'sb_publishable_XNg7I2WQ7kS7xfB7mvqRcw_h-KJf2eO';
  const maxQuietMs = pollMs * 2 + 15000;
  const prefix = 'territory-live-v1.';
  const compact = /^[A-Za-z0-9_-]+$/;
  const byId = id => document.getElementById(id);
  const fmt = new Intl.NumberFormat(undefined);
  let session = null;
  let latest = null;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function nonnegative(value) {
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  }
  function ink(color) {
    return typeof color === 'string' && /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(color) ? color : '#7b9187';
  }
  function teamDot(team) {
    const dot = element('span', undefined, 'dot');
    dot.style.backgroundColor = ink(team.color);
    dot.setAttribute('aria-hidden', 'true');
    return dot;
  }
  function textName(team) {
    return typeof team.name === 'string' && team.name.trim() ? team.name.trim() : 'Team ' + (team.id + 1);
  }
  function forceCount(n) {
    return n == null ? '–' : fmt.format(nonnegative(n));
  }
  function shortForce(n, label) {
    return n == null ? null : fmt.format(nonnegative(n)) + ' ' + label + (n === 1 ? '' : 's');
  }
  function resetBoard() {
    byId('find-country').value='';byId('rank-by').value='tiles';
    latest = null;clearBoards();angerFocus=null;angerLimit=3;
    byId('board').hidden = true;
    displayed=null;selectedId=null;news=[];trendIds=null;relationA=relationB=networkFocus=null;delete byId('trend-choices').dataset.signature;openView('overview');
    for(const input of document.querySelectorAll('#network-filters input'))input.checked=input.defaultChecked;
    if(byId('network-chart'))window.TerritoryNetworkPlot?.clear(byId('network-chart'));
    byId('network-contacts')?.replaceChildren();
    for (const id of ['profile-sections','country-identity','event-filter','country-choice','latest-list','world-facts','change-facts']) byId(id).replaceChildren();
    for (const id of ['event-filter','country-choice']) delete byId(id).dataset.signature;
    for (const id of ['teams', 'wars', 'alliances', 'event-list', 'distribution']) byId(id).replaceChildren();
  }
  function notice(title, message, retry = false) {
    byId('notice-title').textContent = title;
    byId('notice-message').textContent = message;
    byId('notice').hidden = false;
    byId('retry').hidden = !retry;
  }
  function unpack(text) {
    if (!compact.test(text) || text.length % 4 === 1) throw new Error('Invalid base64url');
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(binary, char => char.charCodeAt(0));
  }
  function readFragment(hash=location.hash) {
    const params = new URLSearchParams(hash.slice(1));
    if (params.has('room')) {
      const room=params.get('room'),key=params.get('key');
      if ([...params].length!==2 || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(room) ||
          !/^[A-Za-z0-9_-]{43}$/.test(key)) return null;
      return {room,key};
    }
    const fields = ['repo','issue','key'];
    if (!fields.every(k => params.getAll(k).length === 1)) return null;
    const repo = params.get('repo'), issue = params.get('issue'), key = params.get('key');
    const parts = repo.split('/');
    if (parts.length !== 2 || !/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(parts[0]) ||
        !/^[a-z0-9_.-]{1,100}$/i.test(parts[1]) || parts[1] === '.' || parts[1] === '..' ||
        !/^[1-9][0-9]{0,9}$/.test(issue) || !/^[A-Za-z0-9_-]{43}$/.test(key)) return null;
    return {endpoint:'https://api.github.com/repos/'+parts.map(encodeURIComponent).join('/')+'/issues/'+issue, key};
  }
  function unpackTeams(s) {
    if (!s || s.teamFormat !== 'rows-v1') return s;
    if (!Array.isArray(s.teams) || s.teams.length > 254) return null;
    const teams = [];
    for (const row of s.teams) {
      if (!Array.isArray(row) || row.length !== 9) return null;
      const [id,name,color,tiles,tech,tanks,missiles,nukes,alive] = row;
      teams.push({id,name,color,tiles,tech,tanks,missiles,nukes,alive});
    }
    return {...s,teams};
  }
  function validSnapshot(value) {
    if (!value || value.version !== 1 || !['live','paused','finished'].includes(value.status) ||
        !Number.isSafeInteger(value.generation) || value.generation < 0 || !value.map ||
        !Array.isArray(value.teams) || value.teams.length > 254 ||
        !value.teams.every(t => t && Number.isSafeInteger(t.id) && typeof t.name === 'string') ||
        !Array.isArray(value.wars) || !Array.isArray(value.alliances) || !Array.isArray(value.events)) return false;
    return true;
  }
  function renderTeams(teams) {
    const all=teams;
    const sum=all.reduce((n,t)=>n+nonnegative(t.tiles),0);
    byId('total-land').textContent=fmt.format(sum)+' tiles';
    const find=byId('find-country');
    find.hidden=all.length<=10;
    const term=find.hidden?'':find.value.toLocaleLowerCase().trim();
    const by=byId('rank-by').value;
    teams=[...teams].sort((a,b)=>
      Number(a.alive===false)-Number(b.alive===false) ||
      (by==='name'?textName(a).localeCompare(textName(b)):(b[by]??-1)-(a[by]??-1)) ||
      b.tiles-a.tiles || a.id-b.id);
    const positions=new Map(teams.map((t,i)=>[t.id,i+1]));
    if(term)teams=teams.filter(t=>textName(t).toLocaleLowerCase().includes(term));
    const rows = document.createDocumentFragment();
    const distribution = document.createDocumentFragment();
    teams.forEach((team, index) => {
      const row = element('tr');
      const head = element('th'); head.scope = 'row';
      const teamCell = element('div', undefined, 'team-cell');
      const rank = element('span', String(positions.get(team.id)), 'rank');
      const name = element('span', undefined, 'team-name');
      name.append(countryLink(team,'standing'));
      if (team.alive === false) name.append(element('span', 'Eliminated', 'eliminated'));
      teamCell.append(rank, teamDot(team), name); head.append(teamCell);
      row.append(head, element('td', fmt.format(nonnegative(team.tiles))), element('td', 'T' + nonnegative(team.tech)),
        element('td', forceCount(team.tanks), 'force'), element('td', forceCount(team.missiles), 'force'),
        element('td', forceCount(team.nukes), 'force'));
      if(team.alive===false)row.className='retired';
      else if(sum){
        const portion=100*nonnegative(team.tiles)/sum;
        const chip=element('span',portion.toFixed(1)+'%','share-label');
        row.cells[1].append(chip);
      }
      const detail = element('tr', undefined, 'mobile-force');
      const detailCell = element('td', [shortForce(team.tanks, 'tank'), shortForce(team.missiles, 'missile'),
        shortForce(team.nukes, 'nuke')].filter(Boolean).join(' · '));
      detailCell.colSpan = 3; detail.append(detailCell);
      rows.append(row, detail);
    });
    all.forEach(team=>{
      if (nonnegative(team.tiles) > 0) {
        const segment = element('span');
        segment.title=textName(team)+' · '+(100*team.tiles/sum).toFixed(1)+'%';
        segment.style.flexGrow = String(nonnegative(team.tiles));
        segment.style.backgroundColor = ink(team.color);
        distribution.append(segment);
      }
    });
    if (!teams.length) {
      const row = element('tr'), cell = element('td', term?'No matching countries.':'No teams yet.', 'empty'); cell.colSpan = 6;
      row.append(cell); rows.append(row);
    }
    byId('teams').replaceChildren(rows);
    byId('distribution').replaceChildren(distribution);
  }
  // Topographic decoration is drawn once. It is independent of the map
  // and uses no game coordinates, downloadable images or external fonts.
  function drawTerrain(parent) {
    if (!parent || parent.firstChild) return;
    const svg=(tag,attrs,within=parent)=>{
      const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
      within.append(node);return node;
    };
    const art=svg('svg',{viewBox:'0 0 820 298','preserveAspectRatio':'xMidYMid meet'});
    const coord=(x,i)=>{
      const z=i/35;
      const peak=(a,w)=>Math.exp(-((x-a)**2)/(w*w));
      const rise=150*peak(443+z*72,70)*Math.exp(-((z-.49)**2)*13)+
        90*peak(212+z*102,86)*Math.exp(-((z-.35)**2)*17)+
        92*peak(659-68*z,86)*Math.exp(-((z-.75)**2)*20);
      const rough=1+.074*Math.sin(.053*x+z*6)+.039*Math.sin(x*.117-z*13)+.045*Math.cos(.22*x+z*4);
      return [x,94+z*166+Math.sin(.024*x+7*z)*14+Math.cos(.058*x-11*z)*4-rise*rough];
    };
    for(let i=0;i<36;i++){
      let points=[];
      for(let x=0;x<=820;x+=4)points.push(coord(x,i).map(Math.round).join(','));
      svg('path',{d:'M'+points.join('L')+'V300H0Z',fill:'#111f32',stroke:i%5===0?'#75b8c4':'#518598','stroke-opacity':.40+Math.sin(i/35*Math.PI)*.4,'stroke-width':i%5===0?1.55:.78},art);
    }
    const pins=[coord(241,14),coord(472,15),coord(619,27)];
    const [a,b,c]=pins;
    svg('path',{d:'M'+a.join(' ')+' Q302 12 '+b.join(' ')+' Q582 34 '+c.join(' '),stroke:'#ffad68',fill:'none','stroke-width':'1.7','stroke-dasharray':'5 5'},art);
    for(const [x,y] of pins) {
      for(const [r,w,opacity] of [[19,1,.35],[11,1.2,.9],[5,2,1]])svg('circle',{cx:x,cy:y,r,fill:r===5?'#ffac61':'none',stroke:r===5?'#fff0d4':'#ffaa65','stroke-width':w,opacity},art);
    }
  }
  function renderFronts(){
    const {s,names}=displayed;
    const pairs=asList(s.wars).filter(p=>Array.isArray(p)&&names.has(p[0])&&names.has(p[1]));
    const box=byId('current-fronts');box.hidden=!pairs.length;
    const frag=document.createDocumentFragment();
    for(const [a,b] of pairs.slice(0,4)){
      const item=element('button',undefined,'front');
      item.type='button';item.dataset.focusKey='front-'+a+'-'+b;
      const t=names.get(a),u=names.get(b);
      item.append(teamDot(t),element('span',textName(t)),element('span','vs','versus'),teamDot(u),element('span',textName(u)),element('span','›','forward'));
      item.addEventListener('click',()=>{
        openView('diplomacy',true);
        const related=diplomaticNetwork().detailByCountry.get(a)?.some(q=>q.other===b||q.a===b||q.b===b);
        if(related)openNetworkPair(a,b);
        else byId('wars-title').scrollIntoView({block:'center'});
      });
      frag.append(item);
    }
    if(pairs.length>4){
      const more=element('button','View all '+fmt.format(nonnegative(s.warCount)||pairs.length)+' wars →','text-action');
      more.addEventListener('click',()=>{openView('diplomacy',true);byId('wars-title').scrollIntoView({block:'center'});});
      frag.append(more);
    }
    byId('short-fronts').replaceChildren(frag);
  }
  function updateStandings(){
    if(displayed)renderTeams(displayed.s.teams);
  }

  const asList = value => Array.isArray(value) ? value : [];
  // Dates are a display convention. Keep sample coordinates and record keys in
  // generations, including on older reports, so several samples can share a month.
  const gameMonths=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function gameDate(gen,full=false){
    if(!Number.isSafeInteger(gen)||gen<0)return '—';
    // 146097 generations span ten complete 400-year Gregorian cycles. Reduce
    // before multiplying, and set year 0 explicitly to avoid Date.UTC's 1900 offset.
    const d=new Date(0);
    d.setUTCFullYear(0,0,1+10*(gen%146097));
    const year=Math.floor(gen/146097)*4000+d.getUTCFullYear(),month=gameMonths[d.getUTCMonth()];
    return full?month+' · Year '+year:month.slice(0,3)+' '+year;
  }
  function gameText(text){
    // Existing snapshots and archived discussions may include dates and
    // durations in the text itself. Convert only presentation copies.
    return text.replace(/\b(?:G|gen(?:eration)?\.?)\s*#?(\d{1,3}(?:[,.  ]\d{3})+|\d+)\b/gi,
        (_,n)=>gameDate(Number(n.replace(/\D/g,''))))
      .replace(/\b(\d{1,3}(?:[,.  ]\d{3})+|\d+)(-|\s+)gen(?:eration)?s?\b/gi,
        (_,n,gap)=>fmt.format(Number(n.replace(/\D/g,''))*10)+(gap==='-'?'-day':' days'))
      .replace(/\b(?:one|a single|a) generation\b/gi,'10 days')
      .replace(/\b(?:per|every|each) generation\b/gi,term=>term.split(' ')[0]+' 10 days');
  }
  const cleanFacts = value => asList(value).slice(0,160).filter(pair => Array.isArray(pair) && pair.length === 2 &&
    pair.every(item => typeof item === 'string' && item.trim()));
  const sections = [['society','Society and settlements'],['industry','Industry and logistics'],
    ['forces','Armed forces'],['research','Research']];
  const eventLabels = {aid:'Allied aid',alliance:'Alliances',pact:'Alliances',war:'War',peace:'Peace',milestone:'Milestones',
    preparation:'War preparations',objective:'War objectives',ceasefire:'Ceasefires',battle:'Battles',landing:'Landings',
    bombing:'Bombing',record:'Records',city:'Settlements',capital:'Capitals',capture:'Captures',recovery:'Recovery',
    research:'Research',construction:'Construction',disaster:'Natural disasters',espionage:'Espionage'};
  const eventLabel = kind => Object.hasOwn(eventLabels,kind) ? eventLabels[kind] :
    (typeof kind === 'string' && kind ? kind.charAt(0).toUpperCase()+kind.slice(1).replace(/[_-]/g,' ') : 'Other');
  let displayed = null, selectedId = null, currentView = 'overview', news = [];
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function openView(view, focus = false) {
    const selected = byId('tab-'+view);
    if (!tabs.includes(selected)) return;
    const moved = currentView !== view;
    currentView = view;
    for (const tab of tabs) {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      byId(tab.getAttribute('aria-controls')).hidden = !active;
    }
    if(displayed&&view==='boards')updateBoards();
    if(displayed&&view==='trends')renderTrends();
    if(displayed&&view==='diplomacy'){renderNetwork();renderRelations();}
    if (focus) selected.focus({preventScroll:true});
    if (moved && window.scrollY>0) {
      const headerBottom=byId('board').querySelector('.overview').getBoundingClientRect().bottom;
      if (headerBottom<0) window.scrollBy(0,headerBottom);
    }
  }
  function countryLink(team, context) {
    const button = element('button',textName(team),'team-link');
    button.type = 'button';
    button.dataset.team = String(team.id);
    button.dataset.focusKey = context + '-' + team.id;
    button.setAttribute('aria-label','Open country profile for '+textName(team));
    return button;
  }
  function setOptions(select, pairs, value) {
    const signature = JSON.stringify(pairs);
    if (select.dataset.signature !== signature) {
      const options = document.createDocumentFragment();
      for (const [v,label] of pairs) options.append(new Option(label,String(v)));
      select.replaceChildren(options);
      select.dataset.signature = signature;
    }
    select.value = String(value);
  }
  function addFacts(list, facts) {
    const content = document.createDocumentFragment();
    for (const [key,value] of facts) {
      const row = element('div');
      row.append(element('dt',gameText(key)),element('dd',gameText(value)));content.append(row);
    }
    list.replaceChildren(content);
  }
  function indexedDetails(rows) {
    const indexed = new Map();
    for (const entry of asList(rows)) {
      if (Number.isSafeInteger(entry?.a) && Number.isSafeInteger(entry?.b))
        indexed.set(pairKey(entry.a,entry.b),cleanFacts(entry.facts));
    }
    return indexed;
  }
  function pairKey(a,b) { return Math.min(a,b)+'-'+Math.max(a,b); }
  function renderPairs(id, pairs, names, joiner, emptyLabel, details, more = 0) {
    const list = document.createDocumentFragment();
    for (const pair of pairs) {
      if (!Array.isArray(pair) || pair.length !== 2 || !names.has(pair[0]) || !names.has(pair[1])) continue;
      const key = pairKey(...pair), row = element('li',undefined,'pair-entry'), heading = element('div',undefined,'pair');
      for (const teamId of pair) {
        if (heading.childElementCount) heading.append(element('span',joiner,'join'));
        const team = names.get(teamId),span = element('span',undefined,'pair-name');
        span.append(teamDot(team),countryLink(team,id+'-'+key));heading.append(span);
      }
      row.append(heading);
      const facts = details.get(key);
      if (facts?.length) {
        const dl = element('dl',undefined,'pair-info facts');addFacts(dl,facts);row.append(dl);
      }
      list.append(row);
    }
    if (!list.childElementCount && !more) list.append(element('li',emptyLabel,'empty'));
    if (more > 0) {
      const unit=id==='alliances'?'alliance':'war';
      list.append(element('li',fmt.format(more)+' more active '+unit+(more===1?'':'s'),'empty'));
    }
    byId(id).replaceChildren(list);
  }
  function renderProfile(id) {
    if (!displayed) return;
    const {s,detail,names,profiles} = displayed;
    const team = names.get(id) || s.teams[0];
    if (!team) { byId('page-countries').querySelector('.country-head').hidden=true;byId('country-intel').hidden=true;byId('profile-sections').replaceChildren();return; }
    byId('page-countries').querySelector('.country-head').hidden=false;
    selectedId = team.id;
    setOptions(byId('country-choice'),s.teams.map(t=>[t.id,textName(t)]),selectedId);
    byId('country-title').replaceChildren(teamDot(team),document.createTextNode(textName(team)));
    const rank = s.teams.indexOf(team)+1;
    byId('country-standing').textContent = (team.alive === false?'Eliminated · ':'')+'Rank '+rank+
      ' · '+fmt.format(nonnegative(team.tiles))+' tiles · Tech '+nonnegative(team.tech);
    const profile = profiles.get(selectedId),identity = document.createDocumentFragment();
    const priority = byId('country-priority');priority.hidden=true;
    for (const [label,raw] of cleanFacts(profile?.identity)) {
      const value=gameText(raw);
      if (label.toLowerCase()==='current priority') {
        priority.hidden=false;byId('priority-text').textContent=value;continue;
      }
      const row=element('div'),definition=element('dd'),split=value.indexOf(' · ');
      if (split>0) definition.append(element('strong',value.slice(0,split)),document.createTextNode(value.slice(split+3)));
      else definition.append(element('strong',value));
      row.append(element('dt',label),definition);identity.append(row);
    }
    byId('country-identity').replaceChildren(identity);
    renderNationalIntel(team);
    const container = byId('profile-sections');
    const previous = new Map([...container.querySelectorAll('details')].map(d=>[d.dataset.group,d.open]));
    const parts = [];
    function group(key,title,facts,defaultOpen) {
      if (!facts.length) return;
      const d=element('details'), summary=element('summary',title), list=element('dl',undefined,'facts');
      d.dataset.group=key;summary.dataset.focusKey='group-'+key;d.open=previous.get(key) ?? defaultOpen;
      addFacts(list,facts);d.append(summary,list);parts.push(d);
    }
    const otherTeams = pairs => pairs.filter(p=>Array.isArray(p) && p.includes(team.id))
      .map(p=>names.get(p[0]===team.id?p[1]:p[0])).filter(Boolean);
    const relations=[];
    for (const [label,pairs] of [['Allies',s.alliances],['At war with',s.wars]]) {
      const other=otherTeams(pairs);
      const value=other.map(textName).join(', ');
      const partial=(label==='Allies'?s.allianceCount:s.warCount)>pairs.length;
      relations.push([label,partial?(value?value+' (partial list)':'Details limited in this update'):(value||'None')]);
    }
    const inventory = [['Tanks',team.tanks],['Stored missiles',team.missiles],['Stored nuclear warheads',team.nukes]]
      .filter(([,n])=>n!=null).map(([label,n])=>[label,fmt.format(nonnegative(n))]);
    for (const [key,title] of sections) {
      const facts=cleanFacts(profile?.[key]);
      if (key==='forces' && !facts.length) group(key,title,inventory,true);
      else group(key,title,facts,key==='society' || key==='industry');
    }
    group('relations','Diplomatic relations',relations,(!detail || !profile));
    container.replaceChildren(...parts);
  }
  function collectNews(s,detail) {
    const seen=new Set(),rows=[];
    for (const e of [...asList(detail?.dispatches),...s.events]) {
      if (typeof e?.text!=='string' || !e.text.trim() || !Number.isSafeInteger(e.gen)) continue;
      const key=e.gen+'\n'+e.text;
      if (!seen.has(key)) { seen.add(key);rows.push(e); }
    }
    return rows.sort((a,b)=>b.gen-a.gen);
  }
  function newsList(id,items) {
    const entries=document.createDocumentFragment();
    for (const event of items) {
      const row=element('li'),body=element('div');
      body.append(element('span',eventLabel(event.type),'event-category'),element('p',gameText(event.text)));
      row.append(element('span',gameDate(event.gen),'event-gen'),body);entries.append(row);
    }
    if (!entries.childElementCount) entries.append(element('li','No recent events.','empty'));
    byId(id).replaceChildren(entries);
  }
  function renderNews() {
    const select=byId('event-filter');
    const kinds=[...new Set(news.map(e=>eventLabel(e.type)))].sort();
    const current=kinds.includes(select.value)?select.value:'';
    setOptions(select,[['','All events'],...kinds.map(k=>[k,k])],current);
    newsList('event-list',news.filter(e=>!current || eventLabel(e.type)===current));
    newsList('latest-list',news.slice(0,3));
  }
  async function decodeDetail(s) {
    if (s.detail && typeof s.detail==='object' && !Array.isArray(s.detail)) return {detail:s.detail};
    if (!s.detailDeflate) return {};
    if (typeof DecompressionStream!=='function') return {error:'This browser can display the standings. Open this link in a newer browser to read the full country profiles.'};
    let reader;
    try {
      reader = new Blob([unpack(s.detailDeflate)]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
      const chunks=[];let total=0;
      while (true) {
        const {done,value}=await reader.read();
        if (done) break;
        total+=value.length;
        if (total>4*1024*1024) throw Error('Detail limit exceeded');
        chunks.push(value);
      }
      const bytes=new Uint8Array(total);let index=0;
      for (const chunk of chunks) { bytes.set(chunk,index);index+=chunk.length; }
      const detail=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if (!detail || typeof detail!=='object' || Array.isArray(detail)) throw Error('Invalid detail');
      return {detail};
    } catch {
      if (reader) await reader.cancel().catch(()=>{});
      return {error:'Some country details could not be read in this update. The standings are available below.'};
    }
  }
  const trendMeasures=[
    ['Land held','Claimed land tiles at each recorded date.'],
    ['Military strength','Active tanks, bombers and aircraft carriers combined.'],
    ['Equipment produced','Total factory equipment batches completed since production tracking began.'],
    ['Technology level','Overall technology level at each recorded date.'],
    ['Research output','Cumulative laboratory work, rounded to whole units.'],
    ['Tanks','Active tanks recorded for each country.'],
    ['Missiles','Standard missile stocks. Gaps indicate unavailable readings or technology.'],
    ['Nuclear warheads','Nuclear missile stocks. Gaps indicate unavailable readings or technology.']
  ];
  const dashPatterns=['','7 3','2 3','8 3 2 3','10 4','3 2 1 2'];
  const compactNumber=new Intl.NumberFormat(undefined,{notation:'compact',maximumFractionDigits:1});
  let trendIds=null,relationA=null,relationB=null;
  function relStage(n){
    if(n===-10)return 'Bitter enemies';
    if(n<=-8)return 'Entrenched war';
    if(n<=-6)return 'Escalated war';
    if(n<=-4)return 'At war';
    if(n<=-2)return 'Strained';
    if(n<=1)return 'Neutral';
    if(n<=3)return 'Cordial';
    if(n<=5)return 'Allies';
    if(n<=7)return 'Defence pact';
    if(n===8)return 'Strategic allies';
    return n===9?'Joint command':'Integrated forces';
  }
  const signed=n=>n>0?'+'+n:String(n).replace('-','−');
  const networkAlphabet='0123456789ABCDEFGHIJKL';
  const tieNames={alliance:'Allied',war:'At war',contact:'Contact'};
  const tieKind=score=>score>=4?'alliance':score<=-4?'war':'contact';
  let networkFocus=null;
  let angerFocus=null,angerLimit=3;
  const angerKey=(a,b)=>a*256+b;
  const diplomaticCauses=['','Proxy support for an enemy','Espionage','Sanctions','Broken commitment','Nuclear aggression',
    'Territorial grievance','Alliance rivalry','Diplomatic deception','Diplomatic dispute'];
  const politicalFactions=['Military','Industrialists','Scientists','Nationalists','Peace movement'];
  const publicTraits=['Warmonger','Untrustworthy','Reliable partner','Nuclear aggressor','Opportunist','Protector'];
  const validIntelScore=n=>Number.isInteger(n)&&n>=0&&n<=100;
  const intelText=(v,size=180)=>typeof v==='string'&&v.length<=size*2?gameText(v.trim()):'';
  const intelGen=g=>Number.isSafeInteger(g)&&g>=0&&g<=displayed.s.generation;
  function intelCountry(id){
    if(!displayed.intelCountries){
      const countries=displayed.intelCountries=new Map();
      for(const c of asList(displayed.detail?.intel?.countries)){
        if(!c||!displayed.names.has(c.team)||!Number.isInteger(c.leader)||!politicalFactions[c.leader]||
            !intelGen(c.since)||asList(c.factions).length!==5||asList(c.reputation).length!==6||
            !c.factions.every(validIntelScore)||!c.reputation.every(validIntelScore))continue;
        countries.set(c.team,c);
      }
    }
    return displayed.intelCountries.get(id);
  }
  function intelViews(){
    if(!displayed.intelViews){
      const views=displayed.intelViews=new Map();
      for(const v of asList(displayed.detail?.intel?.pairs)){
        if(!v||v.team===v.other||!displayed.names.has(v.team)||!displayed.names.has(v.other)||
            ![v.fear,v.trust,v.respect,v.dependency].every(validIntelScore))continue;
        views.set(angerKey(v.team,v.other),v);
      }
    }
    return displayed.intelViews;
  }
  function intelBars(labels,values,tones,suffix=''){
    const list=element('dl',undefined,'intel-bars');
    for(let i=0;i<labels.length;i++){
      const row=element('div'),measure=element('dd'),track=element('span'),bar=element('i');
      row.dataset.tone=tones[i]||'neutral';
      bar.style.width=values[i]+'%';
      track.append(bar);track.setAttribute('aria-hidden','true');
      measure.append(track,element('b',values[i]+suffix));
      row.append(element('dt',labels[i]),measure);
      list.append(row);
    }
    return list;
  }
  function renderNationalIntel(team){
    const profile=intelCountry(team.id),card=byId('country-intel');
    card.hidden=!profile;card.replaceChildren();
    if(!profile)return;
    const government=element('div'),reputation=element('div');
    const title=element('h3','Political influence'),lead=element('p',undefined,'intel-summary');
    lead.append(element('strong',politicalFactions[profile.leader]),
      document.createTextNode((team.alive===false?' led from ':' in power since ')+boardGen(profile.since)));
    government.append(title,lead,intelBars(politicalFactions,profile.factions,
      politicalFactions.map((_,i)=>i===profile.leader?'positive':'neutral'),'%'));
    reputation.append(element('h3','Global reputation'),element('p','Each trait has its own score out of 100.','intel-summary'),
      intelBars(publicTraits,profile.reputation,['warning','warning','positive','warning','warning','positive']));
    card.append(government,reputation);
    const goals=asList(profile.intentions).slice(0,3).map(v=>intelText(v)).filter(Boolean);
    if(goals.length){
      const plans=element('div',undefined,'intel-goals'),items=element('ul');
      for(const goal of goals)items.append(element('li',goal));
      plans.append(element('h3',team.alive===false?'Last reported plans':'Current intentions'),items);
      card.append(plans);
    }
  }
  // A short interpretation of the visible readings. Stated plans and
  // grievances below come directly from the game and are never inferred.
  function intelMood(v,anger){
    const afraid=v.fear>=60,angry=anger>=60;
    if(angry)return afraid?'Angry and wary':v.trust>=65?'Angry but trusting':'Angry';
    if(v.trust<=30)return afraid?'Fearful and distrustful':v.dependency>=60?'Dependent but distrustful':'Distrustful';
    if(v.trust>=65)return afraid?'Trusting but wary':v.respect>=60?'Trusting and respectful':'Trusting';
    if(afraid)return 'Wary';
    if(v.respect>=65)return 'Respectful';
    if(v.dependency>=60)return 'Economically dependent';
    return 'Mixed feelings';
  }
  function appendIntel(side,v,anger){
    const tag=element('span',intelMood(v,anger),'intel-mood');
    tag.title='Summary of the current scores';
    const summary=element('div',undefined,'intel-summary');
    summary.append(tag);
    const profile=intelCountry(v.team);
    if(profile){
      const button=countryLink(displayed.names.get(v.team),'intel-country');
      button.textContent='Government →';
      summary.append(button);
    }
    side.append(summary,intelBars(['Fear','Respect','Trust','Trade dependency'],
      [v.fear,v.respect,v.trust,v.dependency],['warning','positive','positive','neutral']));
    const plan=intelText(v.plan);
    if(plan)side.append(element('h4','Current intentions'),element('p',plan,'intel-plan'));
    const items=element('ul',undefined,'intel-grievances');
    for(const row of asList(v.grievances).slice(0,4)){
      if(!Array.isArray(row)||!intelGen(row[0])||!intelText(row[1],166))continue;
      const line=element('li');
      line.append(element('span',boardGen(row[0])),document.createTextNode(intelText(row[1],166)));
      items.append(line);
    }
    if(items.childElementCount)side.append(element('h4','Outstanding grievances'),items);
  }
  // Pair scores in the network are shared. Anger is a separate reading in
  // each direction, taken at the same generation as the rest of the report.
  function angerReport(){
    if(displayed.anger)return displayed.anger;
    const {s,names,detail}=displayed,data=detail?.anger;
    const current=Array.isArray(data?.rows),rows=new Map();
    let partial=data?.limited!==false;
    const score=n=>Number.isInteger(n)&&n>=0&&n<=100;
    if(current){
      for(const row of data.rows){
        if(!Array.isArray(row)){partial=true;continue;}
        const [a,b,level,items]=row;
        if(a===b||!names.has(a)||!names.has(b)||!score(level)){partial=true;continue;}
        const incidents=[];
        for(const item of asList(items).slice(0,8)){
          if(!Array.isArray(item)||item.length!==6||!item.every(Number.isSafeInteger))continue;
          const [gen,kind,distance,count,before,after]=item;
          if(gen<0||gen>s.generation||kind<0||kind>5||distance< -1||distance>26||count<0||count>1000000||
             !(before===-1&&after===-1||score(before)&&score(after)&&before<=after))continue;
          if(kind===5){
            if(distance===-1&&diplomaticCauses[count])incidents.push({gen,cause:diplomaticCauses[count],before,after});
            continue;
          }
          const subject=kind===4?(count?fmt.format(count)+' tank'+(count===1?'':'s'):'Tanks'):
            ['Nuclear blast','Missile blast','Bombing raid','Explosion'][kind];
          const target=textName(names.get(a))+'’s ',force=textName(names.get(b))+'’s ';
          const units=distance+' tile'+(distance===1?'':'s');
          const where=distance===0?(kind===4?' entered ':' hit ')+target+'territory':
            distance<0?' near '+target+'border':' within '+units+' of '+target+'border';
          let cause=force+subject.toLowerCase()+where;
          if(kind===4&&count>1)cause=fmt.format(count)+' tanks from '+textName(names.get(b))+' · '+
            (distance===0?'entered '+target+'territory':distance<0?'near '+target+'border':'closest within '+units+' of '+target+'border');
          incidents.push({gen,cause,summary:subject+where,before,after});
        }
        rows.set(angerKey(a,b),{a,b,level,incidents});
      }
    }else{
      // Earlier hosts reported only occasional incidents. Never present a
      // historic reading as a live score, or infer a score from chat text.
      for(const entry of boards.entries){
        if(entry.kind!=='outcome'||entry.source!=='World events'||entry.gen>s.generation||
           !['Nuclear incident','Border incident'].includes(entry.title))continue;
        const match=/ · ((?:Their |They )[^·]{1,200}) Anger (\d{1,3})\/100\.$/.exec(entry.text);
        if(!match||!score(+match[2]))continue;
        const {team:a,other:b}=entry,key=angerKey(a,b);
        if(!rows.has(key))rows.set(key,{a,b,level:+match[2],incidents:[]});
        const log=rows.get(key).incidents;
        if(log.length<8)log.push({gen:entry.gen,cause:match[1],before:-1,after:+match[2]});
      }
    }
    return displayed.anger={current,partial,rows};
  }
  function angerReading(a,b){
    const {rows,current,partial}=angerReport();
    return rows.get(angerKey(a,b))||{a,b,level:current&&!partial?0:null,incidents:[]};
  }
  function angerHeading({a,b,level}){
    const names=displayed.names,heading=element('span',undefined,'anger-heading');
    const label=element('span',undefined,'anger-label');
    label.append(teamDot(names.get(a)),element('b',textName(names.get(a))),
      element('span','towards'),element('b',textName(names.get(b))));
    const mark=element('strong',level==null?'—':String(level),'anger-score');
    if(level!=null)mark.append(element('small','/100'));
    heading.append(label,mark);
    return heading;
  }
  function renderAngerRanking(){
    const {current,partial,rows}=angerReport(),{names,s}=displayed;
    const card=byId('anger-card'),grid=byId('anger-ranking');
    card.hidden=!current&&!rows.size;
    if(card.hidden)return;
    const living=s.teams.filter(t=>t.alive!==false);
    if(!living.some(t=>t.id===angerFocus))angerFocus=null;
    setOptions(byId('anger-country'),[['','All countries'],...living.map(t=>[t.id,textName(t)])],angerFocus??'');
    const ranked=[...rows.values()].filter(r=>r.level>0&&(angerFocus==null||r.a===angerFocus)&&
      names.get(r.a).alive!==false&&names.get(r.b).alive!==false)
      .sort((x,y)=>y.level-x.level||(y.incidents[0]?.gen??0)-(x.incidents[0]?.gen??0));
    byId('anger-title').textContent=current?'Anger between countries':'Last reported anger';
    byId('anger-caption').textContent=!current?'This host only shares occasional incident reports. Scores may have cooled since then.':
      (ranked.length?'Select a score to see what happened on both sides.':'No active anger reported.')+
      (partial?' Some records were shortened for this update.':'');
    const content=document.createDocumentFragment();
    for(const r of ranked.slice(0,angerLimit)){
      const button=element('button'),last=r.incidents[0];
      button.type='button';button.dataset.focusKey='anger-'+r.a+'-'+r.b;
      button.append(angerHeading(r),element('span',last?boardGen(last.gen)+' · '+(last.summary||last.cause):'Cause unavailable','anger-recent'));
      button.addEventListener('click',()=>openNetworkPair(r.a,r.b));
      content.append(button);
    }
    grid.replaceChildren(content);
    const more=byId('anger-more');more.hidden=ranked.length<=3;
    more.textContent=ranked.length>angerLimit?'Show more ('+fmt.format(ranked.length-angerLimit)+' left)':'Show fewer';
    more.onclick=()=>{angerLimit=ranked.length>angerLimit?angerLimit+9:3;renderAngerRanking();};
  }
  function renderPairAnger(a,b){
    const {current,partial,rows}=angerReport(),section=byId('pair-anger'),sides=byId('pair-anger-sides');
    const views=intelViews(),hasIntel=views.has(angerKey(a,b))||views.has(angerKey(b,a));
    section.hidden=a==null||b==null||(!hasIntel&&!current&&!rows.has(angerKey(a,b))&&!rows.has(angerKey(b,a)));
    if(section.hidden)return;
    byId('pair-anger-title').textContent=hasIntel?'How each side sees the other':current?'Anger on each side':'Anger at the last reported incident';
    const caption=byId('pair-anger-caption');
    caption.textContent=current?
      'As of '+boardGen(displayed.s.generation)+'. Anger falls by 1 point every 320 days without a new incident.'+
        (partial?' This update has limited records.':''):
      'This report has no current anger readings. Any anger score is from the last reported incident.';
    if(hasIntel)caption.textContent+=' Other scores are out of 100. Attitudes summarise the scores.';
    if(displayed.detail?.intel?.limited)caption.textContent+=' Some diplomatic details were shortened or omitted.';
    const expanded=new Set([...sides.querySelectorAll('details[open]')].map(d=>d.id));
    sides.replaceChildren();
    for(const r of [angerReading(a,b),angerReading(b,a)]){
      const side=element('div',undefined,'anger-side'),view=views.get(angerKey(r.a,r.b)),heading=angerHeading(r);
      if(hasIntel){
        const mark=element('span');
        mark.append(element('span','Anger','intel-anger'),heading.lastElementChild);
        heading.append(mark);
      }
      side.append(heading);
      if(r.level!=null){
        const bar=element('span',undefined,'anger-meter'),fill=element('i');
        fill.style.width=r.level+'%';bar.append(fill);bar.setAttribute('aria-hidden','true');side.append(bar);
      }
      if(view)appendIntel(side,view,current?r.level:null);
      else if(hasIntel)side.append(element('p','No government assessment in this report.','anger-recent'));
      if(hasIntel)side.append(element('h4','Recent incidents'));
      if(!r.incidents.length){
        side.append(element('p',r.level==null?'No reading in this report.':
          r.level?'This report has no incident details.':'No incidents recorded.','anger-recent'));
      }
      const earlier=element('details');earlier.id='anger-earlier-'+r.a+'-'+r.b;
      earlier.open=expanded.has(earlier.id);
      const toggle=element('summary','Earlier incidents ('+(r.incidents.length-2)+')');
      toggle.dataset.focusKey=earlier.id;
      earlier.append(toggle);
      r.incidents.forEach(({gen,cause,before,after},i)=>{
        const line=element('div',undefined,'anger-entry'),stamp=element('span',boardGen(gen));
        if(before>=0)stamp.append(element('b',before+' → '+after+'  ('+signed(after-before)+')'));
        else stamp.append(element('b',after>=0?after+'/100':'Earlier save'));
        line.append(stamp,element('p',cause));
        (i<2?side:earlier).append(line);
      });
      if(r.incidents.length>2)side.append(earlier);
      sides.append(side);
    }
  }

  function diplomaticNetwork(){
    if(displayed.network)return displayed.network;
    const {s,detail,plots}=displayed;
    const teams=s.teams.filter(t=>t.alive!==false).sort((a,b)=>a.id-b.id);
    const alive=new Set(teams.map(t=>t.id)),pairs=new Map();
    const packed=detail?.network;
    const complete=typeof packed==='string'&&packed.length===teams.length*(teams.length-1)/2&&
      !/[^0-9A-L]/.test(packed);
    function add(a,b,kind,score,record){
      if(a===b||!alive.has(a)||!alive.has(b))return;
      const key=pairKey(a,b);
      pairs.set(key,{...record,a:Math.min(a,b),b:Math.max(a,b),kind,score});
    }
    if(complete){
      let offset=0;
      for(let i=0;i<teams.length;i++)for(let j=i+1;j<teams.length;j++){
        const code=packed[offset++];if(code==='0')continue;
        const score=networkAlphabet.indexOf(code)-11,a=teams[i].id,b=teams[j].id;
        const record=plots.contacts.get(pairKey(a,b));
        add(a,b,tieKind(score),score,record?.score===score?record:undefined);
      }
    }else{
      for(const r of plots.contacts.values())add(r.a,r.b,tieKind(r.score),r.score,r);
      for(const [list,kind] of [[s.alliances,'alliance'],[s.wars,'war']])for(const row of list){
        if(!Array.isArray(row)||row.length!==2)continue;
        const [a,b]=row,existing=pairs.get(pairKey(a,b));
        if(existing?.kind!==kind)add(a,b,kind,null);
      }
    }
    const edges=[...pairs.values()],byCountry=new Map(teams.map(t=>[t.id,[]]));
    for(const r of edges){byCountry.get(r.a).push(r);byCountry.get(r.b).push(r);}
    // The history selectors can also show reports about a country that has since fallen.
    const detailByCountry=new Map([...byCountry].map(([id,links])=>[id,links.slice()]));
    for(const r of plots.contacts.values())if(!alive.has(r.a)||!alive.has(r.b)){
      for(const id of [r.a,r.b]){
        if(!detailByCountry.has(id))detailByCountry.set(id,[]);
        detailByCountry.get(id).push(r);
      }
    }
    // An abbreviated report can retain a provocation but omit the pair's
    // treaty. Keep its history selectable without inventing a network link.
    const known=new Set([...pairs.keys(),...plots.contacts.keys()]);
    function keepContact(a,b){
      const key=pairKey(a,b);if(known.has(key))return;
      known.add(key);
      const record={a,b,kind:'contact',score:null};
      for(const id of [a,b]){
        if(!detailByCountry.has(id))detailByCountry.set(id,[]);
        detailByCountry.get(id).push(record);
      }
    }
    for(const {a,b} of angerReport().rows.values())keepContact(a,b);
    for(const {team,other} of intelViews().values())keepContact(team,other);
    let coverage='';
    if(!complete){
      if(!detail?.relations)coverage='This report names alliances and wars. Other contacts may be missing.';
      else if(detail.relations.total>plots.contacts.size||s.warCount>s.wars.length||s.allianceCount>s.alliances.length)
        coverage='This report contains a partial network. Some known relationships are missing.';
      else if(packed!=null)coverage='Showing the relationships listed individually in this report.';
    }
    return displayed.network={teams,edges,byCountry,detailByCountry,coverage};
  }
  function openNetworkPair(a,b){
    relationA=a;relationB=b;renderRelations();
    byId('relation-heading').focus({preventScroll:true});
    byId('relation-heading').scrollIntoView({block:'start'});
  }
  function focusNetwork(id){
    networkFocus=id;renderNetwork();
  }
  function renderNetwork(){
    if(!displayed||!byId('network-card'))return;
    renderAngerRanking();
    const {teams,edges,byCountry,coverage}=diplomaticNetwork();
    if(!byCountry.has(networkFocus))networkFocus=null;
    const teamOptions=teams.map(t=>[t.id,textName(t)]).sort((a,b)=>a[1].localeCompare(b[1])||a[0]-b[0]);
    setOptions(byId('network-country'),[['','All countries'],...teamOptions],networkFocus??'');
    const filters=new Set([...byId('network-filters').querySelectorAll('input[value]:checked')].map(input=>input.value));
    const focused=networkFocus!==null,available=focused?byCountry.get(networkFocus):edges;
    const visible=available.filter(edge=>filters.has(edge.kind));
    const count=(n,singular,plural)=>fmt.format(n)+' '+(n===1?singular:plural);
    const subject=focused?textName(displayed.names.get(networkFocus)):count(teams.length,'country','countries');
    const total=count(available.length,'relationship','relationships');
    byId('network-summary').textContent=subject+' · '+(visible.length===available.length?total:fmt.format(visible.length)+' of '+total);
    const plot=byId('network-chart');
    const showScores=byId('network-scores').checked,noteScores=byId('network-score-note');
    noteScores.hidden=!showScores||!visible.length;
    function onScores(shown,known) {
      let note='Scores range from −10 to +10. War starts below −3 and alliances above +3.';
      if(!known)note='This report doesn’t include scores for these connections.';
      else if(shown<known)note='Showing '+fmt.format(shown)+' of '+fmt.format(known)+' scores to avoid overlaps. '+
        (focused?'See every score in the list below.':'Focus a country to see all its scores.');
      else if(known<visible.length)note+=' Some connections have no reported score.';
      if(noteScores.textContent!==note)noteScores.textContent=note;
    }
    window.TerritoryNetworkPlot?.draw(plot,{teams,edges:visible,layoutEdges:edges,focus:networkFocus,onFocus:focusNetwork,onPair:openNetworkPair,showScores,onScores});
    let hint='Select a country to see its connections.';
    if(!teams.length)hint='No countries remain in this game.';
    else if(!available.length)hint=focused?'This country has no reported connections.':'No connections have been reported between the surviving countries.';
    else if(!visible.length)hint='Turn on a relationship type to see its connections.';
    else if(focused)hint='Select a connection below to see the pair’s diplomatic record.';
    byId('network-message').textContent=hint;
    const note=byId('network-coverage');note.textContent=coverage;note.hidden=!coverage;
    const list=byId('network-contacts');list.replaceChildren();
    if(!focused||!visible.length)return;
    const buttons=document.createDocumentFragment();
    const otherId=r=>r.a===networkFocus?r.b:r.a;
    const order={war:0,alliance:1,contact:2};
    visible.sort((a,b)=>order[a.kind]-order[b.kind]||Math.abs(b.score)-Math.abs(a.score)||
      textName(displayed.names.get(otherId(a))).localeCompare(textName(displayed.names.get(otherId(b)))));
    for(const r of visible){
      const id=otherId(r),t=displayed.names.get(id);
      const button=element('button');button.type='button';button.dataset.contact=id;button.dataset.focusKey='network-contact-'+networkFocus+'-'+id;
      button.append(teamDot(t),element('span',textName(t)),element('small',r.score===null?tieNames[r.kind]:relStage(r.score)+' '+signed(r.score)));
      buttons.append(button);
    }
    list.append(buttons);
  }
  function chartData(detail,names){
    const ordered=new Map(),contacts=new Map(),validPair=(a,b)=>a!==b&&names.has(a)&&names.has(b);
    const isScore=s=>Number.isInteger(s)&&Math.abs(s)<=10;
    for(const s of asList(detail?.history?.samples).slice(-32)){
      if(!Number.isSafeInteger(s?.gen)||s.gen<0)continue;
      const t=new Map(),r=new Map();
      for(const row of asList(s.teams).slice(0,48))if(Array.isArray(row)&&row.length===9&&names.has(row[0]))t.set(row[0],row);
      for(const row of asList(s.scores).slice(0,64))if(Array.isArray(row)&&validPair(row[0],row[1])&&isScore(row[2]))r.set(pairKey(row[0],row[1]),row[2]);
      ordered.set(s.gen,{g:s.gen,t,r});
    }
    for(const p of asList(detail?.relations?.pairs).slice(0,128)){
      if(p&&validPair(p.a,p.b)&&isScore(p.score))contacts.set(pairKey(p.a,p.b),p);
    }
    return {samples:[...ordered.values()].sort((a,b)=>a.g-b.g),contacts};
  }
  function svg(name,attrs,text){
    const n=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
    if(text!==undefined)n.textContent=text;
    return n;
  }
  function chartInk(team){
    const hex=ink(team.color).slice(1),rgb=(hex.length===3?[...hex].map(c=>c+c).join(''):hex).match(/../g).map(s=>parseInt(s,16));
    const dark=matchMedia('(prefers-color-scheme: dark)').matches;
    const l=rgb[0]*.21+rgb[1]*.72+rgb[2]*.07;
    const scale=dark&&l<126?(210-l)/255:!dark&&l>145?(l-124)/220:0;
    return 'rgb('+rgb.map(v=>Math.round(v*(1-scale)+(dark?255:0)*scale)).join(',')+')';
  }
  function drawGraph(target,series,gens,opts){
    const out=byId(target);out.replaceChildren();
    if(!gens.length||!series.some(s=>s.values.some(Number.isFinite))){
      out.append(element('p',opts.empty,'chart-empty'));return;
    }
    const small=matchMedia('(max-width: 38rem)').matches,w=small?350:860,h=small?202:260,left=43,right=w-16,top=14,bottom=h-45;
    const graph=svg('svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':opts.title+'. Exact values are available below.'});
    const max=opts.scores?10:Math.max(1,...series.flatMap(s=>s.values.filter(Number.isFinite))),min=opts.scores?-10:0;
    const x=i=>gens.length===1?(left+right)/2:left+(gens[i]-gens[0])/(gens.at(-1)-gens[0])*(right-left);
    const y=v=>bottom-(v-min)/(max-min)*(bottom-top);
    if(opts.scores)for(const [from,to,fill] of [[4,10,'#69a580'],[-10,-4,'#c57d70']])graph.append(svg('rect',{x:left,y:y(to),width:right-left,height:y(from)-y(to),fill,'fill-opacity':.105}));
    const ticks=opts.scores?[-10,-4,0,4,10]:[...new Set([0,.25,.5,.75,1].map(f=>Math.round(f*max)))];
    for(const v of ticks){
      graph.append(svg('line',{x1:left,x2:right,y1:y(v),y2:y(v),class:v===0?'axis-zero':'axis-line'}),svg('text',{x:left-6,y:y(v)+4,'text-anchor':'end'},opts.scores?signed(v):compactNumber.format(v)));
    }
    // Space ticks by calendar time, regardless of uneven sample density.
    // Keep the actual sample times for all points, titles and table rows.
    const first=gens[0],last=gens.at(-1),single=gameDate(first)===gameDate(last);
    const nTicks=single?1:Math.min(gens.length,small?3:5),seen=new Set();
    for(let n=0;n<nTicks;n++){
      const f=single ? .5 : n/(nTicks-1),label=gameDate(Math.round(first+f*(last-first)));
      if(seen.has(label))continue;
      seen.add(label);
      graph.append(svg('text',{x:left+f*(right-left),y:bottom+18,'text-anchor':f===0?'start':f===1?'end':'middle'},label));
    }
    graph.append(svg('text',{x:(left+right)/2,y:h-4,'text-anchor':'middle'},'Month and year'));
    for(const s of series){
      let path='',last=null;
      for(let i=0;i<gens.length;i++){
        const v=s.values[i];if(!Number.isFinite(v)){last=null;continue;}
        const px=x(i),py=y(v);
        if(last===null)path+='M '+px+' '+py+' ';
        else path+='L '+px+' '+py+' ';
        last=v;
      }
      if(path)graph.append(svg('path',{d:path,fill:'none',stroke:s.colour,'stroke-width':2.4,'stroke-linejoin':'round','stroke-dasharray':s.dash||'none'}));
      for(let i=0;i<gens.length;i++)if(Number.isFinite(s.values[i])){
        const dot=svg('circle',{cx:x(i),cy:y(s.values[i]),r:series.length>12?1.5:2.7,fill:s.colour});
        dot.append(svg('title',{},s.name+' · '+gameDate(gens[i],true)+' · '+(opts.scores?signed(s.values[i]):fmt.format(s.values[i]))));graph.append(dot);
      }
    }
    out.append(graph);
  }
  function graphTable(id,series,gens,scores){
    const parent=byId(id);parent.replaceChildren();
    if(!gens.length||!series.length)return;
    const table=element('table'),headers=element('thead'),head=element('tr'),body=element('tbody');
    for(const name of ['Date',...series.map(s=>s.name)]){const cell=element('th',name);cell.scope='col';head.append(cell);}
    headers.append(head);
    for(let i=gens.length-1;i>=0;i--){
      const row=element('tr'),g=element('th',gameDate(gens[i]));g.scope='row';row.append(g);
      for(const s of series){const n=s.values[i];row.append(element('td',Number.isFinite(n)?scores?signed(n):fmt.format(n):'–'));}
      body.append(row);
    }
    table.append(headers,body);parent.append(table);
  }
  function renderTrends(){
    if(!displayed)return;
    const {plots,s}=displayed;
    const metric=Number(byId('trend-metric').value)||1,period=Number(byId('trend-period').value)||32;
    const all=plots.samples,samples=all.slice(-period),gens=samples.map(p=>p.g);
    const available=s.teams.filter(t=>all.some(p=>p.t.has(t.id)));
    const choices=byId('trend-choices');
    byId('trend-controls').hidden=!all.length;byId('trend-description').textContent=all.length?trendMeasures[metric-1][1]:'';
    if(trendIds===null&&available.length)trendIds=new Set(available.slice(0,4).map(t=>t.id));
    const signature=JSON.stringify(available.map(t=>[t.id,t.name]));
    if(signature!==choices.dataset.signature){
      const content=document.createDocumentFragment();
      for(const t of available){
        const label=element('label'),input=element('input');input.type='checkbox';input.value=String(t.id);
        input.checked=!!trendIds?.has(t.id);input.dataset.focusKey='chart-team-'+t.id;
        label.append(input,teamDot(t),document.createTextNode(textName(t)));content.append(label);
      }
      choices.replaceChildren(content);choices.dataset.signature=signature;
    }
    const selected=available.filter(t=>trendIds?.has(t.id));
    const series=selected.map((t,j)=>({name:textName(t),colour:chartInk(t),dash:dashPatterns[j%dashPatterns.length],
      values:samples.map(p=>{const n=p.t.get(t.id)?.[metric];return Number.isSafeInteger(n)&&n>=0?n:null;})}));
    const legend=byId('trend-legend');legend.replaceChildren();
    for(const line of series){
      const key=svg('svg',{viewBox:'0 0 28 10',class:'chart-line-key','aria-hidden':'true'});key.append(svg('line',{x1:0,x2:28,y1:5,y2:5,stroke:line.colour,'stroke-width':3,'stroke-dasharray':line.dash||'none'}));
      const tag=element('span');tag.append(key,document.createTextNode(line.name));const current=line.values.at(-1);
      if(Number.isFinite(current))tag.append(element('b',fmt.format(current)));legend.append(tag);
    }
    const title=trendMeasures[metric-1][0],empty=!all.length?'This update has no saved trend samples. The host app starts recording them when live sharing is active.':!selected.length?'Choose a country to show its trend.':'No readings for this measure in the selected period.';
    drawGraph('trend-chart',series,gens,{title,empty});const data=byId('trend-table-section');
    data.hidden=!series.some(line=>line.values.some(Number.isFinite));if(data.open)graphTable('trend-values',series,gens,false);
  }
  function renderRelations(){
    if(!displayed)return;
    const {plots,names,detail}=displayed;
    const {detailByCountry}=diplomaticNetwork();
    const country=byId('relation-country'),other=byId('relation-other');
    const all=[...names.values()].filter(t=>detailByCountry.get(t.id)?.length);
    if(!detailByCountry.get(relationA)?.length)relationA=all[0]?.id??null;
    setOptions(country,all.map(t=>[t.id,textName(t)]),relationA);
    const candidates=(detailByCountry.get(relationA)||[]).map(p=>[p.a===relationA?p.b:p.a,p]);
    candidates.sort((a,b)=>Math.abs(b[1].score)-Math.abs(a[1].score)||textName(names.get(a[0])).localeCompare(textName(names.get(b[0]))));
    if(!candidates.some(([id])=>id===relationB))relationB=candidates[0]?.[0]??null;
    setOptions(other,candidates.map(([id,p])=>[id,textName(names.get(id))+' ('+(p.score==null?tieNames[p.kind]:signed(p.score))+')']),relationB);
    const rec=candidates.find(([id])=>id===relationB)?.[1],card=byId('relation-current');card.replaceChildren();
    renderPairAnger(relationA,relationB);
    byId('relation-controls').hidden=!rec;byId('relation-boards').hidden=!rec;
    const note=byId('relation-note'),holder=byId('relation-table-section');
    if(!rec){
      note.textContent=detail?.relations?'No country contacts have been reported in this update.':'This update includes no relationship scores.';
      byId('relation-chart').replaceChildren();holder.hidden=true;return;
    }
    if(rec.score!=null){
      const score=element('span',signed(rec.score),'relation-score');score.dataset.sign=rec.score<0?'negative':'positive';
      card.append(score);
    }
    card.append(element('strong',rec.score==null?tieNames[rec.kind]:relStage(rec.score)),element('span',textName(names.get(relationA))+' and '+textName(names.get(relationB)),'relation-stage'));
    const why=typeof rec.reason==='string'?gameText(rec.reason.trim()):'';
    note.textContent=(Number.isSafeInteger(rec.at)&&rec.at>=0?'Last change in '+boardGen(rec.at)+(why?' · '+why:'.'):why);
    if(rec.score==null)note.textContent='This report gives the diplomatic status only.';
    const k=pairKey(relationA,relationB),gens=plots.samples.map(p=>p.g),series=[{name:'Relationship score',colour:chartInk(names.get(relationA)),dash:'',values:plots.samples.map(p=>p.r.get(k)??null)}];
    drawGraph('relation-chart',series,gens,{title:'Relationship score',scores:true,empty:'No historical readings have been recorded for this pair yet.'});
    holder.hidden=!series[0].values.some(Number.isFinite);if(holder.open)graphTable('relation-values',series,gens,true);
  }
  // A report is a moving window. Keep received lines in this link's memory
  // only, so a later compact report cannot erase the start of a conversation.
  const boardNode = key => byId('board-'+key);
  const boardSmall = matchMedia('(max-width: 48rem)');
  const boardString = v => typeof v==='string' ? v.trim() : '';
  const boardGen = gen => gameDate(gen,true);
  function freshBoards(){
    return {country:null,other:-1,entries:[],keys:new Set(),leaders:new Map(),loaded:new Set(),
      pane:'chat',busy:false,status:'',chat:{limit:30},journal:{limit:20}};
  }
  let boards = freshBoards();
  function clearBoards(){
    boards = freshBoards();
    for(const key of ['country','other','leader','title','progress','info','journal-list','chat-list','chat-summary','journal-summary']){
      const node=boardNode(key);node.replaceChildren();delete node.dataset.signature;
    }
    boardNode('archive').hidden=true;
  }
  function addBoardEntries(rows,earlier){
    if(!displayed)return 0;
    const added=[],{names}=displayed;
    for(const row of asList(rows)){
      if(!row||!Number.isSafeInteger(row.gen)||row.gen<0||!names.has(row.team)||
        !['journal','message','outcome'].includes(row.kind))continue;
      const {gen,team,other,kind}=row;
      if(!(kind==='journal'&&other===-1)&&(!names.has(other)||team===other))continue;
      const title=boardString(row.title),text=boardString(row.text),source=boardString(row.source);
      if(!title&&!text)continue;
      const key=JSON.stringify([gen,team,other,kind,title,text]);
      if(boards.keys.has(key))continue;
      boards.keys.add(key);
      added.push({gen,team,other,kind,title,text,source,id:boards.keys.size});
    }
    if(added.length){
      if(!displayed.detail?.anger){delete displayed.anger;delete displayed.network;}
      boards.entries=(earlier?boards.entries.concat(added):added.concat(boards.entries)).sort((a,b)=>b.gen-a.gen);
    }
    return added.length;
  }
  function updateBoards(){
    const local=typeof window.showGameStats==='function';
    if(local&&currentView!=='boards')return;
    const data=displayed.detail?.boards;
    for(const leader of asList(data?.leaders)){
      if(displayed.names.has(leader?.team))boards.leaders.set(leader.team,leader);
    }
    // Local snapshots contain the same append-only ledger in reverse order.
    // Process its new prefix once, even if the game refreshes the charts often.
    let rows=asList(data?.entries);
    if(local&&rows.length&&!data.limited){
      const previous=boards.localLength||0;
      boards.localLength=rows.length;
      if(previous&&previous<=rows.length)rows=rows.slice(0,rows.length-previous);
    }
    addBoardEntries(rows,false);
    if(currentView==='boards')renderBoards();
  }
  window.territoryBoardArchive = rows => {
    const count=addBoardEntries(rows,true);
    if(currentView==='boards')renderBoards();
    return count;
  };
  function pageStamp(page){
    return [page.id,page.token,page.count,page.from,page.to].join('/');
  }
  function remainingArchive(){
    const raw=displayed?.s.boardArchive;
    if(!raw||raw.v!==1)return null;
    return {...raw,pages:asList(raw.pages).filter(p=>p&&p.id&&!boards.loaded.has(pageStamp(p)))};
  }
  function renderArchive(){
    const archive=remainingArchive(),button=boardNode('fetch'),progress=boardNode('progress');
    const more=archive?.pages.length>0;
    button.hidden=!more&&!boards.busy;
    button.textContent=boards.busy?'Loading…':'Load earlier records';
    button.disabled=boards.busy||typeof window.territoryLoadBoardArchive!=='function';
    const notes=[];
    if(boards.status)notes.push(boards.status);
    if(more&&!boards.busy&&button.disabled)notes.push('Older records are unavailable in this viewer.');
    if(archive?.limited)notes.push('This update can’t include every older record.');
    else if(archive?.pending>0)notes.push('The host is still uploading older records.');
    progress.textContent=notes.join(' ');
    boardNode('archive').hidden=button.hidden&&!notes.length;
  }
  async function loadEarlierBoards(){
    const owner=boards,archive=remainingArchive();
    if(owner.busy||!archive?.pages.length||typeof window.territoryLoadBoardArchive!=='function')return;
    owner.busy=true;owner.status='';renderArchive();
    try{
      const result=await window.territoryLoadBoardArchive(archive);
      if(owner!==boards)return;
      if(!Array.isArray(result?.entries))throw Error('Invalid board archive');
      const remaining=new Set(asList(result.next?.pages).filter(Boolean).map(pageStamp));
      for(const p of archive.pages)if(!remaining.has(pageStamp(p)))owner.loaded.add(pageStamp(p));
      const count=addBoardEntries(result.entries,true);
      owner.status=count?'Added '+fmt.format(count)+' older '+(count===1?'record.':'records.'):'These records are already here.';
    }catch{
      owner.status='Could not load older records. Try again in a moment.';
    }finally{
      if(boards===owner){
        owner.busy=false;
        if(currentView==='boards')renderBoards();
      }
    }
  }
  function boardProfile(team){
    const box=boardNode('leader'),data=displayed.detail?.boards,leader=boards.leaders.get(team.id);
    const heading=boardNode('title');
    heading.replaceChildren(teamDot(team),document.createTextNode(textName(team)));
    if(team.alive===false)heading.append(element('span','Eliminated','board-tag'));
    const notes=[];
    if(!data)notes.push('This update has no government boards.'+(boards.entries.length||leader?' Showing previously received records.':''));
    else if(!data.enabled)notes.push('AI governments are off. Showing national plans, diplomatic events and any earlier negotiations.');
    else if(!leader)notes.push('No cabinet report for this country in this update.');
    if(data?.limited)notes.push('This report contains a selection of records. Earlier entries may be missing.');
    const info=boardNode('info');info.textContent=notes.join(' ');info.hidden=!notes.length;
    box.replaceChildren();box.hidden=!leader;
    if(!leader)return;
    const bio=element('div'),plan=element('div');
    const current=(data?.enabled||leader.source==='National plan')&&team.alive!==false&&asList(data?.leaders).some(l=>l?.team===team.id);
    bio.append(element('p','Leadership','board-kicker'),element('h3',boardString(leader.leader)||'Cabinet'),
      element('p',boardString(leader.temperament)));
    const meta=[];
    if(Number.isSafeInteger(leader.gen)&&leader.gen>=0)meta.push(boardGen(leader.gen));
    if(boardString(leader.source))meta.push(boardString(leader.source));
    plan.append(element('p',current?'Current plan':'Last reported plan','board-kicker'),
      element('h3',gameText(boardString(leader.policy))),element('p',gameText(boardString(leader.rationale))),
      element('p',meta.join(' · '),'board-caption'));
    box.append(bio,plan);
  }
  function boardLine(entry){
    const {names}=displayed,from=names.get(entry.team),to=names.get(entry.other);
    const journal=entry.kind==='journal',outcome=entry.kind==='outcome';
    const item=element('li',undefined,journal?'journal-note':outcome?'chat-outcome':
      entry.team===boards.country?'chat-out':'chat-in');
    item.dataset.entry=String(entry.id);
    const meta=element('div',undefined,'board-line-meta');
    meta.append(element('span',boardGen(entry.gen)));
    if(entry.source)meta.append(element('span',entry.source));
    if(journal){
      if(to)meta.append(element('span','About '+textName(to)));
      item.append(meta);
    }else{
      const route=element('div',undefined,'board-route');
      route.append(teamDot(from),element('b',textName(from)),
        element('span',outcome?'and':'to'),teamDot(to),element('b',textName(to)));
      item.append(route);
    }
    if(entry.title&&entry.title!==entry.text)item.append(element('h3',gameText(entry.title)));
    if(entry.text)item.append(element('p',gameText(entry.text)));
    if(!journal)item.append(meta);
    return item;
  }
  function renderFeed(key,entries,empty){
    const feed=boardNode(key),list=boardNode(key+'-list'),more=boardNode(key+'-more');
    if(!feed.getClientRects().length)return;
    const chat=key==='chat',state=boards[key],top=feed.scrollTop;
    const latest=chat?feed.scrollHeight-feed.clientHeight-top<4:top<4;
    const first=!state.items,reading=!first&&!latest;
    if(reading&&state.head&&state.head!==entries[0]?.id){
      state.limit+=Math.max(0,entries.findIndex(r=>r.id===state.head));
    }
    state.head=entries[0]?.id;
    const edge=feed.getBoundingClientRect().top;
    const anchor=reading&&[...list.children].find(item=>item.getBoundingClientRect().bottom>edge);
    const before=anchor&&anchor.getBoundingClientRect().top-edge;
    const count=entries.length,rows=entries.slice(0,state.limit);
    if(chat)rows.reverse();
    boardNode(key+'-summary').textContent=count?
      (rows.length<count?fmt.format(rows.length)+' of ':'')+fmt.format(count)+(count===1?' entry':' entries')+
      (chat?' · Latest at the bottom':' · Newest first'):'';
    const signature=JSON.stringify([empty,rows.map(r=>r.id),state.limit<count,
      [...new Set(rows.flatMap(r=>[r.team,r.other]))].map(id=>[displayed.names.get(id)?.name,displayed.names.get(id)?.color])]);
    if(signature===state.items)return;
    state.items=signature;
    const focused=document.activeElement===more;
    more.hidden=rows.length>=count;
    list.replaceChildren(...(count?rows.map(boardLine):[element('li',empty,'board-empty')]));
    if(focused&&more.hidden)feed.focus({preventScroll:true});
    if(state.earlier){
      feed.scrollTop=chat?0:top;
      state.earlier=false;
    }else if(!reading){
      feed.scrollTop=chat?feed.scrollHeight:0;
    }else{
      const found=anchor&&[...list.children].find(item=>item.dataset.entry===anchor.dataset.entry);
      if(found)feed.scrollTop+=found.getBoundingClientRect().top-edge-before;
      else feed.scrollTop=top;
    }
  }
  function renderBoards(){
    if(!displayed)return;
    const {names,s}=displayed;
    const team=names.get(boards.country)||names.get(selectedId)||s.teams[0];
    const chatPanel=boardNode('chat-panel'),journalPanel=boardNode('journal-panel');
    const toggle=byId('page-boards').querySelector('.board-switch');
    if(!team){
      boardNode('title').textContent='No countries yet';
      for(const id of ['leader','archive','info','country'])boardNode(id).hidden=true;
      chatPanel.hidden=journalPanel.hidden=toggle.hidden=true;return;
    }
    toggle.hidden=false;boardNode('country').hidden=false;
    boards.country=team.id;
    if(!names.has(boards.other)||boards.other===team.id)boards.other=-1;
    const choices=s.teams.map(t=>[t.id,textName(t)+(t.alive===false?' · Eliminated':'')]);
    setOptions(boardNode('country'),choices,team.id);
    boardProfile(team);renderArchive();
    const chat=[],journal=[],counts=new Map();
    for(const entry of boards.entries){
      if(entry.kind==='journal'){
        if(entry.team===team.id)journal.push(entry);
      }else if(entry.team===team.id||entry.other===team.id){
        const partner=entry.team===team.id?entry.other:entry.team;
        counts.set(partner,(counts.get(partner)||0)+1);
        if(boards.other===-1||partner===boards.other)chat.push(entry);
      }
    }
    const partners=choices.filter(([id])=>id!==team.id)
      .map(([id,label])=>[id,label+' ('+fmt.format(counts.get(id)||0)+')']);
    setOptions(boardNode('other'),[[-1,'All countries'],...partners],boards.other);
    boardNode('swap').disabled=boards.other===-1;
    const angerButton=boardNode('anger');
    const keys=[angerKey(team.id,boards.other),angerKey(boards.other,team.id)];
    const hasIntel=boards.other!==-1&&keys.some(key=>intelViews().has(key));
    angerButton.hidden=boards.other===-1||!hasIntel&&!keys.some(key=>angerReport().rows.has(key));
    if(!angerButton.hidden){
      const other=boards.other;
      angerButton.textContent=(angerReport().current?'Anger':'Last reported anger')+' · '+
        textName(team)+' '+(angerReading(team.id,other).level??'—')+' / '+textName(names.get(other))+' '+
        (angerReading(other,team.id).level??'—')+(hasIntel?' · Compare both sides →':' · See causes →');
      angerButton.onclick=()=>{openView('diplomacy',true);openNetworkPair(team.id,other);};
    }
    const mobile=boardSmall.matches;
    for(const key of ['journal','chat']){
      boardNode('show-'+key).setAttribute('aria-pressed',String(boards.pane===key));
      boardNode(key+'-panel').hidden=mobile&&boards.pane!==key;
    }
    renderFeed('journal',journal,'No journal entries recorded for this country.');
    renderFeed('chat',chat,boards.other===-1?'No exchanges reported for this country.':
      'No messages recorded between '+textName(team)+' and '+textName(names.get(boards.other))+'.');
  }
  function chooseBoard(country,other=-1){
    if(!displayed?.names.has(country))return;
    if(boards.country!==country)boards.journal={limit:20};
    boards.chat={limit:30};
    boards.country=country;boards.other=other;
    if(currentView!=='boards'){
      boards.pane='chat';
      openView('boards',true);
    }else renderBoards();
  }
  boardNode('country').addEventListener('change',e=>chooseBoard(Number(e.target.value)));
  boardNode('other').addEventListener('change',e=>chooseBoard(boards.country,Number(e.target.value)));
  boardNode('swap').addEventListener('click',()=>chooseBoard(boards.other,boards.country));
  byId('country-boards').addEventListener('click',()=>chooseBoard(selectedId));
  byId('relation-boards').addEventListener('click',()=>chooseBoard(relationA,relationB));
  boardNode('fetch').addEventListener('click',loadEarlierBoards);
  for(const key of ['chat','journal']){
    boardNode('show-'+key).addEventListener('click',()=>{boards.pane=key;renderBoards();});
    boardNode(key+'-latest').addEventListener('click',()=>{
      const feed=boardNode(key);feed.scrollTop=key==='chat'?feed.scrollHeight:0;
    });
    boardNode(key+'-more').addEventListener('click',()=>{
      boards[key].limit+=30;boards[key].earlier=true;renderBoards();
    });
  }
  boardSmall.addEventListener('change',()=>{if(currentView==='boards')renderBoards();});

  function renderData(s,{detail,error}) {
    const focusKey=document.activeElement?.dataset.focusKey;
    const top=window.scrollY;
    const names=new Map(s.teams.map(t=>[t.id,t]));
    const profiles=new Map(asList(detail?.profiles).filter(p=>p && names.has(p.team)).map(p=>[p.team,p]));
    displayed={s,detail,names,profiles,plots:chartData(detail,names)};
    byId('map-name').textContent=typeof s.map.name==='string' && s.map.name ? s.map.name : 'Live game';
    byId('dimensions').textContent=fmt.format(nonnegative(s.map.width))+' × '+fmt.format(nonnegative(s.map.height))+' tiles';
    byId('generation').textContent=gameDate(s.generation);
    byId('generation').title=gameDate(s.generation,true);
    byId('survivors').textContent=fmt.format(s.teams.filter(t=>t.alive!==false).length);
    const wars=Math.max(s.wars.length,nonnegative(s.warCount));
    byId('war-count').textContent=fmt.format(wars);
    const allianceCount=Math.max(s.alliances.length,nonnegative(s.allianceCount));
    byId('alliance-count').textContent=fmt.format(allianceCount);
    const note=byId('detail-note');
    note.textContent=error || (s.detailLimited?'Some details were shortened to fit this update. All countries are included in the standings.':'');
    note.hidden=!note.textContent;
    drawTerrain(byId('board').querySelector('.atlas'));
    renderTeams(s.teams);renderFronts();
    renderProfile(selectedId);updateBoards();
    const conflicts=asList(detail?.conflicts).filter(c=>c && names.has(c.a) && names.has(c.b));
    renderPairs('wars',s.wars,names,'vs','No active wars.',indexedDetails(conflicts.filter(c=>c.kind==='war')),wars-s.wars.length);
    renderPairs('alliances',s.alliances,names,'and','No active alliances.',indexedDetails(detail?.treaties),allianceCount-s.alliances.length);
    for (const [id,kind,joiner] of [['preparations','preparation','against'],['ceasefires','ceasefire','and']]) {
      const items=conflicts.filter(c=>c.kind===kind);
      byId(id+'-section').hidden=!items.length;
      renderPairs(id,items.map(c=>[c.a,c.b]),names,joiner,'',indexedDetails(items));
    }
    const changes=cleanFacts(detail?.since?.facts);
    byId('changes').hidden=!changes.length;
    if (changes.length) {
      byId('changes-title').textContent='Since '+boardGen(detail.since.generation);
      addFacts(byId('change-facts'),changes);
    }
    const world=cleanFacts(detail?.world);
    byId('world-state').hidden=!world.length;addFacts(byId('world-facts'),world);
    news=collectNews(s,detail);renderNews();
    if(currentView==='trends')renderTrends();
    if(currentView==='diplomacy'){renderNetwork();renderRelations();}
    if (focusKey) {
      const restored=[...byId('page-'+currentView).querySelectorAll('[data-focus-key]')].find(n=>n.dataset.focusKey===focusKey);
      (restored||byId('tab-'+currentView)).focus({preventScroll:true});
    }
    if (top>0 && window.scrollY!==top) window.scrollTo(0,top);
  }
  function updateAge() {
    if (!latest || !session || document.hidden) return;
    const age = Math.max(0, Date.now() - latest.timestamp);
    let mode = latest.status, label = {live:'Live', paused:'Paused', finished:'Finished'}[mode];
    if (session.rateUntil > Date.now()) { mode = 'offline'; label = 'Update limit reached'; }
    else if (session.failures || navigator.onLine === false) { mode = 'offline'; label = 'Reconnecting'; }
    else if (age > maxQuietMs && mode !== 'finished') { mode = 'stale'; label = 'No recent update'; }
    const seconds = Math.floor(age / 1000);
    const elapsed = seconds < 3 ? 'just now' : seconds < 60 ? seconds + 's ago' :
      seconds < 3600 ? Math.floor(seconds / 60) + 'm ago' :
      seconds < 86400 ? Math.floor(seconds / 3600) + 'h ago' : Math.floor(seconds / 86400) + 'd ago';
    const stamp = byId('updated');
    const constrained = session.rateUntil > Date.now() || !session.room&&session.readAfter - session.lastRead > pollMs + 12000;
    const next = Math.max(session.rateUntil,session.readAfter);
    stamp.textContent = 'Updated ' + elapsed + (constrained && next > Date.now() ?
      ' · Next check at '+new Date(next).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '');
    stamp.title = new Date(latest.timestamp).toLocaleString() +
      (constrained && !session.room ? ' · Checks are spaced out to share GitHub’s request allowance on this network.' : '');
    if (constrained && session.rateUntil <= Date.now() && !session.failures && navigator.onLine !== false)
      label+=' · Slower checks';
    const badge = byId('status');
    if (badge.textContent !== label) badge.textContent = label;
    badge.dataset.state = mode;
  }
  function schedule(s, delay) {
    clearTimeout(s.timer);
    if (s !== session || s.terminal || document.hidden) return;
    s.timer = setTimeout(() => refresh(s), Math.max(delay, s.rateUntil - Date.now(), 0));
  }
  function end(s, title, detail) {
    if (s !== session) return;
    s.terminal = true; clearTimeout(s.timer);
    resetBoard(); notice(title,detail);
  }
  // Anonymous reads share one GitHub allowance across devices on the same public IP.
  // Use the remaining budget only when the server supplies a usable reset window.
  function readWindow(s, response, now) {
    const remainingHeader=response.headers.get('x-ratelimit-remaining');
    const remaining=Number(remainingHeader);
    const reset=Number(response.headers.get('x-ratelimit-reset'))*1000;
    const valid=remainingHeader !== null && Number.isSafeInteger(remaining) && remaining>=0 &&
      Number.isSafeInteger(reset) && reset>now && reset<=now+3600000+pollMs;
    let delay=pollMs,limitUntil=0;
    if (valid) {
      const previous=s.quota;
      let demand=1;
      if (previous?.reset===reset && previous.remaining>=remaining &&
          now-previous.at <= Math.max(2*pollMs,2*previous.delay)) {
        // A drop larger than one includes requests made elsewhere on this network.
        const spent=Math.max(1,previous.remaining-remaining);
        demand=Math.max(1,0.4*previous.demand+0.6*spent);
      }
      delay=Math.max(pollMs,Math.min(reset-now,(reset-now)*demand/(remaining+1)));
      if (!remaining) limitUntil=reset+1500+Math.random()*2500;
      s.quota={remaining,reset,demand,at:now,delay};
    } else s.quota=null;
    // Spread devices over different phases, including after a shared reset.
    const readAfter=Math.max(now+delay+Math.random()*1600,limitUntil);
    return {readAfter,limitUntil};
  }
  function retryAt(s,response) {
    const retry=response.headers.get('retry-after');
    const reset=Number(response.headers.get('x-ratelimit-reset'))*1000;
    const now=Date.now();
    const after=retry ? (/^\d+$/.test(retry) ? now+Number(retry)*1000 : Date.parse(retry)) : 0;
    const blockedUntil=response.headers.get('x-ratelimit-remaining')==='0' && Number.isFinite(reset) ? reset : 0;
    const interval=s.room?roomPollMs:pollMs;
    const fallback=Math.min(30*interval, interval * 2**Math.min(s.limitHits++,5));
    return Math.max(now+(after || blockedUntil ? interval : fallback), Number.isFinite(after)?after:0, blockedUntil)+
      1500+Math.random()*3500;
  }
  function limited(s, until) {
    if (session !== s || s.terminal) return;
    s.rateUntil = Math.max(s.rateUntil, until);
    if (latest) updateAge();
    else notice(s.room?'Waiting for the scoreboard':'Waiting for GitHub',
      (s.room?'Updates are temporarily limited.':'GitHub has temporarily limited updates.')+' The next check is at ' +
      new Date(s.rateUntil).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) + '.');
    schedule(s, s.rateUntil - Date.now());
  }
  // The encrypted report and board pages use one read-only operation.
  // Neither the fragment key nor the archive key is sent to the server.
  async function readRoom(s,page,signal) {
    const response=await fetch(roomRead,{
      method:'POST',headers:{apikey:publishable,'Content-Type':'application/json'},
      body:JSON.stringify({room_id:s.room,page_id:page,known_version:page?'':s.version}),
      signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
    });
    if (s!==session || s.terminal) throw Error('Session changed');
    if (response.status===429) limited(s,retryAt(s,response));
    if (!response.ok) throw Error('Live service unavailable');
    const report=await response.json();
    if (report===null) return null;
    if (typeof report?.version!=='string' || !/^[0-9]{1,24}$/.test(report.version) ||
        (typeof report.body!=='string' && (page || report.version!==s.version || !s.body)))
      throw Error('Incomplete report');
    return report;
  }
  // Archive identifiers come from the authenticated scoreboard. Neither
  // the archive key nor the spectator key leaves the tab.
  window.territoryLoadBoardArchive = async archive => {
    const s=session, page=archive?.pages?.[0];
    const current=()=>s&&s===session&&!s.terminal&&displayed?.s?.boardArchive?.key===archive.key&&
      displayed.s.boardArchive.pages.some(p=>p.id===page.id&&p.token===page.token);
    if(archive?.v!==1||!page||!Number.isSafeInteger(page.id)||page.id<1||
       typeof page.token!=='string'||!page.token||typeof archive.key!=='string'||archive.key.length!==43||
       !current()||s.rateUntil>Date.now())throw Error('Archive unavailable');
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),14000);
    let reader;
    try {
      const marker='territory-boards-v1.';
      let body;
      if(s.room){
        const report=await readRoom(s,page.id,abort.signal);
        body=report?.body;
      }else{
        const endpoint=s.endpoint.slice(0,s.endpoint.lastIndexOf('/'))+'/comments/'+page.id;
        const r=await fetch(endpoint,{method:'GET',headers:{Accept:'application/vnd.github+json'},
          signal:abort.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
        if(!current())throw Error('Session changed');
        if(r.status===403||r.status===429){
          const until=retryAt(s,r);limited(s,until);s.channel?.postMessage({type:'limit',until});
        }
        if(!r.ok)throw Error('History temporarily unavailable');
        const now=Date.now(),quota=readWindow(s,r,now);
        s.rateUntil=Math.max(s.rateUntil,quota.limitUntil||0);
        s.readAfter=Math.max(s.readAfter,quota.readAfter||0);
        const comment=await r.json();
        if(comment?.id!==page.id||typeof comment.issue_url!=='string'||
           comment.issue_url.toLowerCase()!==s.endpoint.toLowerCase())throw Error('Wrong archive page');
        body=comment.body;
      }
      if(!current()||typeof body!=='string'||body.length>65536||!body.startsWith(marker))throw Error('Wrong archive page');
      const bytes=unpack(body.slice(marker.length));
      const key=await crypto.subtle.importKey('raw',unpack(archive.key),{name:'AES-GCM'},false,['decrypt']);
      const zip=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),tagLength:128},key,bytes.subarray(12));
      reader=new Blob([zip]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
      const chunks=[];let size=0;
      for(;;){
        const {done,value}=await reader.read();if(done)break;
        size+=value.length;if(size>4194304)throw Error('Archive page too large');
        chunks.push(value);
      }
      const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await new Blob(chunks).arrayBuffer()));
      const entries=data.entries;
      if(!current()||data.v!==1||data.issue!==s.issue||data.token!==page.token||!Array.isArray(entries)||
          entries.length!==page.count||entries[0]?.gen!==page.to||entries.at(-1)?.gen!==page.from||
          !entries.every((e,i)=>e&&Number.isSafeInteger(e.gen)&&e.gen>=0&&e.gen<=(i?entries[i-1].gen:displayed.s.generation)&&
            displayed.names.has(e.team)&&e.team!==e.other&&(displayed.names.has(e.other)||e.kind==='journal'&&e.other===-1)&&
            ['journal','message','outcome'].includes(e.kind)&&[e.title,e.text,e.source].every(v=>typeof v==='string'&&v.length<=1024)))
        throw Error('Invalid diplomatic records');
      return {entries,next:archive.pages.length>1?{...archive,pages:archive.pages.slice(1)}:null};
    }finally{
      clearTimeout(timer);
      if(reader)await reader.cancel().catch(()=>{});
    }
  };

  async function showIssue(s, packet) {
    if (s !== session || s.terminal || s.lastRead > packet.fetchedAt) return;
    const body = packet.body;
    if (typeof body !== 'string' || body.length > 65536 || !body.startsWith(prefix)) throw new Error('Invalid envelope');
    const bytes = unpack(body.slice(prefix.length));
    if (bytes.length < 29) throw new Error('Invalid packet size');
    const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),tagLength:128},
      s.key, bytes.subarray(12));
    const envelope = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain));
    if (s !== session || s.terminal || s.lastRead > packet.fetchedAt) return;
    if (envelope?.version !== 1) throw new Error('Unknown envelope version');
    if (envelope.status === 'ended') {
      end(s,'Sharing has ended','The host stopped sharing this game.'); return;
    }
    const timestamp = Date.parse(envelope.updatedAt);
    const snapshot = unpackTeams(envelope.snapshot);
    if (envelope.status !== 'live' || !Number.isFinite(timestamp) || !validSnapshot(snapshot))
      throw new Error('Invalid scoreboard');
    if (s.body !== body) {
      const extra=await decodeDetail(snapshot);
      if (s !== session || s.terminal || s.lastRead > packet.fetchedAt) return;
      renderData(snapshot,extra);
    }
    s.body = body; s.lastRead = packet.fetchedAt; s.failures = 0; s.limitHits = 0;
    s.readAfter = Math.max(packet.fetchedAt+(s.room?roomPollMs:pollMs), packet.readAfter || 0);
    s.rateUntil = Math.max(s.rateUntil,packet.limitUntil || 0);
    latest = {timestamp,status:snapshot.status};
    byId('notice').hidden = true; byId('board').hidden = false; updateAge();
    schedule(s,s.readAfter - Date.now());
  }
  function invalidLink(s) {
    end(s,'Link unavailable','This link is incomplete, has expired, or no longer opens a shared scoreboard. Ask the host for the current link.');
  }
  async function getIssue(s) {
    if (s !== session || s.terminal || document.hidden) return;
    const abort = new AbortController(); s.abort = abort;
    const timeout = setTimeout(() => abort.abort(), 14000);
    try {
      if (s.room) {
        const report=await readRoom(s,0,abort.signal);
        if(s!==session || s.terminal)return;
        if(!report){invalidLink(s);return;}
        const fetchedAt=Date.now();
        if(report.version===s.version && s.body) {
          // Keep the host's timestamp and the user's reading position on a
          // version-only response. Do not decode or redraw the same report.
          s.lastRead=fetchedAt;s.readAfter=fetchedAt+roomPollMs;s.failures=0;s.limitHits=0;
          updateAge();schedule(s,roomPollMs);
          return;
        }
        try { await showIssue(s,{fetchedAt,body:report.body}); }
        catch { invalidLink(s);return; }
        if(s===session&&!s.terminal)s.version=report.version;
        return;
      }
      // Only the repository and issue number go to GitHub. The fragment key stays in this tab.
      const response = await fetch(s.endpoint,{method:'GET',headers:{Accept:'application/vnd.github+json'},
        signal:abort.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
      if (s !== session || s.terminal) return;
      if (response.status === 403 || response.status === 429) {
        const until = retryAt(s,response); limited(s,until);
        s.channel?.postMessage({type:'limit',until}); return;
      }
      if (response.status === 404 || response.status === 410) { invalidLink(s); return; }
      if (!response.ok) throw new Error('GitHub unavailable');
      const issue = await response.json();
      if (s !== session || s.terminal) return;
      if (!issue || issue.pull_request || issue.number !== s.issue) { invalidLink(s); return; }
      const fetchedAt=Date.now();
      const packet = {type:'issue',fetchedAt,body:issue.body,...readWindow(s,response,fetchedAt)};
      try { await showIssue(s,packet); }
      catch { invalidLink(s); return; }
      if (s === session) s.channel?.postMessage(packet);
    } finally {
      clearTimeout(timeout);
      if (s.abort === abort) s.abort = null;
    }
  }
  async function refresh(s) {
    if (!s || s !== session || s.terminal || s.running || !s.key || document.hidden) return;
    const next = Math.max(s.rateUntil,s.readAfter);
    if (next > Date.now()) { schedule(s,next-Date.now()+(s.room?0:Math.random()*3500)); return; }
    s.running = true; clearTimeout(s.timer);
    try {
      if (s.channel && navigator.locks) {
        await navigator.locks.request(s.channel.name,{ifAvailable:true},async lock => {
          // Other tabs share just the encrypted issue body. Each tab authenticates it itself.
          if (!lock) { schedule(s,1800+Math.random()*1800); return; }
          if (Math.max(s.readAfter,s.rateUntil)>Date.now()) { schedule(s,s.readAfter-Date.now()); return; }
          await getIssue(s);
        });
      } else await getIssue(s);
    } catch {
      if (s !== session || s.terminal || s.rateUntil>Date.now()) return;
      s.failures++;
      if (!latest) notice('Waiting for the scoreboard',(s.room?'The live service':'GitHub')+' is unavailable. This page will try again automatically.',true);
      else updateAge();
      const delay=s.room?Math.min(300000,roomPollMs*2**Math.min(5,s.failures-1)):pollMs*2**Math.min(2,s.failures-1);
      schedule(s,delay + Math.random()*4000);
    } finally {s.running = false;}
  }
  function relay(s, msg) {
    if (s !== session || s.terminal || !msg) return;
    const now = Date.now();
    if (msg.type === 'ask') {
      if (s.body && Math.max(s.readAfter,s.rateUntil)>now)
        s.channel.postMessage({type:'issue',body:s.body,fetchedAt:s.lastRead,readAfter:s.readAfter,limitUntil:s.rateUntil});
      else if (s.rateUntil > now) s.channel.postMessage({type:'limit',until:s.rateUntil});
    } else if (msg.type === 'limit' && Number.isFinite(msg.until) && msg.until > now && msg.until <= now+86400000) {
      limited(s,msg.until);
    } else if (msg.type === 'issue' && Number.isFinite(msg.fetchedAt) && msg.fetchedAt > s.lastRead &&
               msg.fetchedAt <= now+3000 && now-msg.fetchedAt < 86400000 &&
               (!msg.readAfter || (Number.isFinite(msg.readAfter) && msg.readAfter<=now+86400000)) &&
               (!msg.limitUntil || (Number.isFinite(msg.limitUntil) && msg.limitUntil<=now+86400000)) &&
               Math.max(msg.fetchedAt+pollMs,msg.readAfter||0,msg.limitUntil||0)>now) {
      showIssue(s,msg).catch(() => { /* Unauthenticated peer results may never end a watch. */ });
    }
  }
  function leave() {
    if (!session) return;
    session.terminal = true; clearTimeout(session.timer); session.abort?.abort(); session.channel?.close();
    session = null;
  }
  async function reset() {
    leave(); resetBoard();
    drawTerrain(byId('notice').querySelector('.atlas'));
    const sample=location.hash==='#sample'&&typeof window.territorySample==='function';
    byId('welcome-actions').hidden=!!location.hash&&!!readFragment();
    byId('leave-sample').hidden=!sample;
    byId('atlas-kicker').textContent=sample?'Fictional sample':'World overview';
    if(sample){
      const data=window.territorySample();
      byId('board').hidden=false;byId('notice').hidden=true;
      byId('status').textContent='Preview';byId('status').dataset.state='paused';
      byId('updated').textContent='Sample game';
      renderData(data,{detail:data.detail});
      return;
    }
    const link = readFragment();
    if (!link) {
      if (location.hash) notice('Link unavailable','Open the complete spectator link shared by the host.');
      else notice('Live game stats','Open the spectator link shared from the Mac app to watch a game.');
      return;
    }
    if (!window.crypto?.subtle) { notice('Secure connection needed','Open the HTTPS spectator link in an up-to-date browser.'); return; }
    const s = {endpoint:link.endpoint,room:link.room,version:'',issue:link.room?1:Number(link.endpoint.split('/').pop()),terminal:false,running:false,body:null,
      abort:null,timer:0,channel:null,key:null,failures:0,rateUntil:0,limitHits:0,lastRead:0,readAfter:0,quota:null};
    session = s;
    notice('Connecting to the game','Fetching the latest standings…');
    try {
      const raw = unpack(link.key);
      s.key = await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
      if (s !== session) return;
      if (!s.room && typeof BroadcastChannel === 'function') {
        try {
          const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
          if (s !== session) return;
          const tag = Array.from(digest.subarray(0,12),v=>v.toString(16).padStart(2,'0')).join('');
          s.channel = new BroadcastChannel('territory:watch:'+s.endpoint+':'+tag);
          s.channel.onmessage = e => relay(s,e.data);
          s.channel.postMessage({type:'ask'});
        } catch { /* A privacy-restricted browser can poll independently. */ }
      }
      raw.fill(0);
      if (s === session) schedule(s,(s.channel?175:0)+Math.random()*550);
    } catch { if(s===session)invalidLink(s); }
  }
  for (const [index,tab] of tabs.entries()) {
    tab.addEventListener('click',()=>openView(tab.id.slice(4)));
    tab.addEventListener('keydown',event=>{
      const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();openView(tabs[next].id.slice(4),true);
    });
  }
  byId('board').addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.dataset.team !== undefined && displayed) {
      renderProfile(Number(button.dataset.team));openView('countries',true);
    } else if (button.dataset.view) openView(button.dataset.view,true);
  });
  setOptions(byId('trend-metric'),trendMeasures.map(([label],i)=>[i+1,label]),1);
  for(const id of ['trend-metric','trend-period'])byId(id).addEventListener('change',renderTrends);
  byId('trend-choices').addEventListener('change',e=>{
    const input=e.target.closest('input[type=checkbox]');if(!input||!displayed)return;
    trendIds??=new Set();const id=Number(input.value);if(input.checked)trendIds.add(id);else trendIds.delete(id);renderTrends();
  });
  byId('relation-country').addEventListener('change',e=>{relationA=Number(e.target.value);relationB=null;renderRelations();});
  byId('anger-country').addEventListener('change',e=>{angerFocus=e.target.value===''?null:Number(e.target.value);angerLimit=3;renderAngerRanking();});
  byId('network-country')?.addEventListener('change',e=>focusNetwork(e.target.value===''?null:Number(e.target.value)));
  byId('network-filters')?.addEventListener('change',renderNetwork);
  byId('network-contacts')?.addEventListener('click',e=>{
    const button=e.target.closest('button[data-contact]');
    if(button&&networkFocus!==null)openNetworkPair(networkFocus,Number(button.dataset.contact));
  });
  byId('relation-other').addEventListener('change',e=>{relationB=Number(e.target.value);renderRelations();});
  byId('trend-table-section').addEventListener('toggle',()=>{if(currentView==='trends')renderTrends();});
  byId('relation-table-section').addEventListener('toggle',()=>{if(currentView==='diplomacy')renderRelations();});
  const refreshCharts=()=>{if(currentView==='trends')renderTrends();if(currentView==='diplomacy')renderRelations();};
  matchMedia('(max-width: 38rem)').addEventListener('change',refreshCharts);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',refreshCharts);
  byId('country-choice').addEventListener('change',event=>renderProfile(Number(event.target.value)));
  byId('find-country').addEventListener('input',updateStandings);
  byId('rank-by').addEventListener('change',updateStandings);
  byId('event-filter').addEventListener('change',renderNews);
  byId('retry').addEventListener('click', () => refresh(session));
  byId('join-game').addEventListener('submit',event=>{
    event.preventDefault();
    const input=byId('game-link'),error=byId('link-error'),value=input.value.trim();
    const fragment=value.indexOf('#')<0?'':value.slice(value.indexOf('#'));
    if(!readFragment(fragment)){
      error.textContent='Paste the full link from Share Stats, including the part after #.';
      error.hidden=false;input.focus();return;
    }
    error.hidden=true;input.value='';location.hash=fragment;
  });
  window.addEventListener('hashchange', reset);
  window.addEventListener('online', () => refresh(session));
  window.addEventListener('offline', updateAge);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session) clearTimeout(session.timer);
    else { updateAge(); refresh(session); }
  });
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', e => { if(e.persisted)reset(); });
  setInterval(updateAge, 1000);
  reset();
})();

(() => {
  'use strict';
  const pollMs = 120000;
  const maxQuietMs = pollMs * 2 + 30000;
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
    latest = null;
    byId('board').hidden = true;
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
  function readFragment() {
    const params = new URLSearchParams(location.hash.slice(1));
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
    const rows = document.createDocumentFragment();
    const distribution = document.createDocumentFragment();
    teams.forEach((team, index) => {
      const row = element('tr');
      const head = element('th'); head.scope = 'row';
      const teamCell = element('div', undefined, 'team-cell');
      const rank = element('span', String(index + 1), 'rank');
      const name = element('span', textName(team), 'team-name');
      if (team.alive === false) name.append(element('span', 'Eliminated', 'eliminated'));
      teamCell.append(rank, teamDot(team), name); head.append(teamCell);
      row.append(head, element('td', fmt.format(nonnegative(team.tiles))), element('td', 'T' + nonnegative(team.tech)),
        element('td', forceCount(team.tanks), 'force'), element('td', forceCount(team.missiles), 'force'),
        element('td', forceCount(team.nukes), 'force'));
      const detail = element('tr', undefined, 'mobile-force');
      const detailCell = element('td', [shortForce(team.tanks, 'tank'), shortForce(team.missiles, 'missile'),
        shortForce(team.nukes, 'nuke')].filter(Boolean).join(' · '));
      detailCell.colSpan = 3; detail.append(detailCell);
      rows.append(row, detail);
      if (nonnegative(team.tiles) > 0) {
        const segment = element('span');
        segment.style.flexGrow = String(nonnegative(team.tiles));
        segment.style.backgroundColor = ink(team.color);
        distribution.append(segment);
      }
    });
    if (!teams.length) {
      const row = element('tr'), cell = element('td', 'No teams yet.', 'empty'); cell.colSpan = 6;
      row.append(cell); rows.append(row);
    }
    byId('teams').replaceChildren(rows);
    byId('distribution').replaceChildren(distribution);
  }
  function renderPairs(id, pairs, names, joiner, emptyLabel, more = 0) {
    const list = document.createDocumentFragment(); let added = 0;
    for (const pair of pairs) {
      if (!Array.isArray(pair) || pair.length !== 2 || !names.has(pair[0]) || !names.has(pair[1])) continue;
      const row = element('li', undefined, 'pair');
      for (let i = 0; i < pair.length; i++) {
        const team = names.get(pair[i]), span = element('span', undefined, 'pair-name');
        if (i) row.append(element('span', joiner, 'join'));
        span.append(teamDot(team), document.createTextNode(textName(team))); row.append(span);
      }
      list.append(row); added++;
    }
    if (!added && !more) list.append(element('li', emptyLabel, 'empty'));
    if (more > 0) list.append(element('li', fmt.format(more) + ' more active ' + (more === 1 ? 'war' : 'wars'), 'empty'));
    byId(id).replaceChildren(list);
  }
  function renderData(s) {
    byId('map-name').textContent = typeof s.map.name === 'string' && s.map.name ? s.map.name : 'Live game';
    byId('dimensions').textContent = fmt.format(nonnegative(s.map.width)) + ' × ' +
      fmt.format(nonnegative(s.map.height)) + ' tiles';
    byId('generation').textContent = fmt.format(s.generation);
    byId('survivors').textContent = fmt.format(s.teams.filter(t => t.alive !== false).length);
    const wars = Math.max(s.wars.length, nonnegative(s.warCount));
    byId('war-count').textContent = fmt.format(wars);
    byId('alliance-count').textContent = fmt.format(s.alliances.length);
    renderTeams(s.teams);
    const names = new Map(s.teams.map(t => [t.id,t]));
    renderPairs('wars', s.wars, names, 'vs', 'No active wars.', wars - s.wars.length);
    renderPairs('alliances', s.alliances, names, 'and', 'No active alliances.');
    const entries = document.createDocumentFragment();
    for (const event of s.events) {
      if (!event || typeof event.text !== 'string' || !event.text.trim()) continue;
      const row = element('li');
      row.append(element('span', 'Gen ' + fmt.format(nonnegative(event.gen)), 'event-gen'), element('p', event.text));
      entries.append(row);
    }
    if (!entries.childNodes.length) entries.append(element('li', 'No recent events.', 'empty'));
    byId('event-list').replaceChildren(entries);
  }
  function updateAge() {
    if (!latest || !session || document.hidden) return;
    const age = Math.max(0, Date.now() - latest.timestamp);
    let mode = latest.status, label = {live:'Live', paused:'Paused', finished:'Finished'}[mode];
    if (session.rateUntil > Date.now()) { mode = 'offline'; label = 'Update limit reached'; }
    else if (session.failures || navigator.onLine === false) { mode = 'offline'; label = 'Reconnecting'; }
    else if (age > maxQuietMs && mode !== 'finished') { mode = 'stale'; label = 'No recent update'; }
    const badge = byId('status');
    if (badge.textContent !== label) badge.textContent = label;
    badge.dataset.state = mode;
    const seconds = Math.floor(age / 1000);
    const elapsed = seconds < 3 ? 'just now' : seconds < 60 ? seconds + 's ago' :
      seconds < 3600 ? Math.floor(seconds / 60) + 'm ago' :
      seconds < 86400 ? Math.floor(seconds / 3600) + 'h ago' : Math.floor(seconds / 86400) + 'd ago';
    const stamp = byId('updated');
    stamp.textContent = 'Updated ' + elapsed;
    stamp.title = new Date(latest.timestamp).toLocaleString();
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
  function retryAt(response) {
    const retry = response.headers.get('retry-after');
    const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000;
    const time = Date.now();
    let after = 0;
    if (retry) after = /^\d+$/.test(retry) ? time + Number(retry) * 1000 : Date.parse(retry);
    return Math.max(time + pollMs, Number.isFinite(after) ? after : 0, Number.isFinite(reset) ? reset : 0) + 1500;
  }
  function limited(s, until) {
    if (session !== s || s.terminal) return;
    s.rateUntil = Math.max(s.rateUntil, until);
    if (latest) updateAge();
    else notice('Waiting for GitHub', 'GitHub has temporarily limited updates. The next check is at ' +
      new Date(s.rateUntil).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) + '.');
    schedule(s, s.rateUntil - Date.now());
  }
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
    if (s.body !== body) renderData(snapshot);
    s.body = body; s.lastRead = packet.fetchedAt; s.failures = 0; s.rateUntil = 0;
    latest = {timestamp,status:snapshot.status};
    byId('notice').hidden = true; byId('board').hidden = false; updateAge();
    schedule(s,s.lastRead + pollMs - Date.now() + Math.random()*4000);
  }
  function invalidLink(s) {
    end(s,'Link unavailable','This link is incomplete, has expired, or no longer opens a shared scoreboard. Ask the host for the current link.');
  }
  async function getIssue(s) {
    if (s !== session || s.terminal || document.hidden) return;
    const abort = new AbortController(); s.abort = abort;
    const timeout = setTimeout(() => abort.abort(), 14000);
    try {
      // Only the repository and issue number go to GitHub. The fragment key stays in this tab.
      const response = await fetch(s.endpoint,{method:'GET',headers:{Accept:'application/vnd.github+json'},
        signal:abort.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
      if (s !== session || s.terminal) return;
      if (response.status === 403 || response.status === 429) {
        const until = retryAt(response); limited(s,until);
        s.channel?.postMessage({type:'limit',until}); return;
      }
      if (response.status === 404 || response.status === 410) { invalidLink(s); return; }
      if (!response.ok) throw new Error('GitHub unavailable');
      const issue = await response.json();
      if (s !== session || s.terminal) return;
      if (!issue || issue.pull_request || issue.number !== s.issue) { invalidLink(s); return; }
      const packet = {type:'issue',fetchedAt:Date.now(),body:issue.body};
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
    const next = Math.max(s.rateUntil,s.lastRead + pollMs);
    if (next > Date.now()) { schedule(s,next-Date.now()+Math.random()*3500); return; }
    s.running = true; clearTimeout(s.timer);
    try {
      if (s.channel && navigator.locks) {
        await navigator.locks.request(s.channel.name,{ifAvailable:true},async lock => {
          // Other tabs share just the encrypted issue body. Each tab authenticates it itself.
          if (!lock) { schedule(s,1800+Math.random()*1800); return; }
          if (s.lastRead + pollMs > Date.now()) { schedule(s,pollMs); return; }
          await getIssue(s);
        });
      } else await getIssue(s);
    } catch {
      if (s !== session || s.terminal) return;
      s.failures++;
      if (!latest) notice('Waiting for the scoreboard','GitHub is unavailable. This page will try again automatically.',true);
      else updateAge();
      schedule(s,Math.min(300000,pollMs * Math.pow(2,Math.min(2,s.failures-1))) + Math.random()*4000);
    } finally {s.running = false;}
  }
  function relay(s, msg) {
    if (s !== session || s.terminal || !msg) return;
    const now = Date.now();
    if (msg.type === 'ask') {
      if (s.rateUntil > now) s.channel.postMessage({type:'limit',until:s.rateUntil});
      else if (s.body && now-s.lastRead < pollMs)
        s.channel.postMessage({type:'issue',body:s.body,fetchedAt:s.lastRead});
    } else if (msg.type === 'limit' && Number.isFinite(msg.until) && msg.until > now && msg.until <= now+86400000) {
      limited(s,msg.until);
    } else if (msg.type === 'issue' && Number.isFinite(msg.fetchedAt) && msg.fetchedAt > s.lastRead &&
               msg.fetchedAt <= now+3000 && now - msg.fetchedAt < pollMs) {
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
    const link = readFragment();
    if (!link) {
      if (location.hash) notice('Link unavailable','Open the complete spectator link shared by the host.');
      else notice('Live game stats','Open the spectator link shared from the Mac app to watch a game.');
      return;
    }
    if (!window.crypto?.subtle) { notice('Secure connection needed','Open the HTTPS spectator link in an up-to-date browser.'); return; }
    const s = {endpoint:link.endpoint,issue:Number(link.endpoint.split('/').pop()),terminal:false,running:false,body:null,
      abort:null,timer:0,channel:null,key:null,failures:0,rateUntil:0,lastRead:0};
    session = s;
    notice('Connecting to the game','Fetching the latest standings…');
    try {
      const raw = unpack(link.key);
      s.key = await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
      if (s !== session) return;
      if (typeof BroadcastChannel === 'function') {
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
      if (s === session) schedule(s,s.channel?175:0);
    } catch { if(s===session)invalidLink(s); }
  }
  document.querySelectorAll('[data-jump]').forEach(button => button.addEventListener('click', () => {
    const target = byId(button.dataset.jump); target.focus({preventScroll:true}); target.scrollIntoView({block:'start'});
  }));
  byId('retry').addEventListener('click', () => refresh(session));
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

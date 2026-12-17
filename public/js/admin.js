/* Pinoy Super Liga: admin page code.
   Loaded only by admin.html, after js/app.js (it uses the data and helpers defined there). */
/* ---------- admin ---------- */
function opt(list,sel,blank){return (blank!=null?`<option value="">${esc(blank)}</option>`:'')+list.map(x=>`<option value="${esc(x.id)}" ${x.id===sel?'selected':''}>${esc(x.name)}</option>`).join('')}
const tlabel=t=>({id:t.id,name:t.name+(divName(t.seasonId,t.divisionId)?' · '+divName(t.seasonId,t.divisionId):'')});
const boOpts=sel=>[3,5].map(n=>`<option value="${n}" ${n===sel?'selected':''}>Best of ${n}</option>`).join('');
function setInputs(n,sets){let h='';for(let i=0;i<n;i++){const s=sets[i]||{h:'',a:''};h+=`<label>Set ${i+1}<span class="si"><input type="number" min="0" inputmode="numeric" aria-label="Set ${i+1} home points" data-s="${i}" data-x="h" value="${esc(s.h)}"><b>–</b><input type="number" min="0" inputmode="numeric" aria-label="Set ${i+1} away points" data-s="${i}" data-x="a" value="${esc(s.a)}"></span></label>`}return h}
function matchEditor(m,tl){const n=mbo(m),sets=getSets(m),w=winsOf(sets),hn=team(m.homeId)?.name,an=team(m.awayId)?.name;
  return `<details class="med" data-id="${esc(m.id)}" ${S.openM.has(m.id)?'open':''}><summary><span class="when">${esc(fdate(m.date))} ${esc(ftime(m.time))}${m.bracket?`<br>#${esc(m.bracket.no)} ${esc(m.round||'')}`:m.round?'<br>'+esc(m.round):''}</span><b>${esc(hn||'TBD')} vs ${esc(an||'TBD')}</b><span>${m.status==='final'?`<b>${esc(m.homeSets)} – ${esc(m.awaySets)}</b>`:'<span class="mute">No score</span>'}</span><span class="pill">${m.status==='final'?'Final':m.status==='skip'?'Not needed':'Scheduled'}</span></summary>
  <div class="ed"><div class="grid"><label>Date<input type="date" data-k="date" value="${esc(m.date)}"></label><label>Time<input type="time" data-k="time" value="${esc(m.time)}"></label><label>Court<input data-k="court" value="${esc(m.court)}"></label><label>Location<input data-k="location" value="${esc(m.location)}" placeholder="Gym name or address"></label><label>Round or week<input data-k="round" value="${esc(m.round)}"></label>
  <label>Home<select data-k="homeId">${opt(tl,m.homeId,'TBD')}</select></label><label>Away<select data-k="awayId">${opt(tl,m.awayId,'TBD')}</select></label><label>Format<select data-k="bestOf">${fmtOpts(fmtVal(m))}</select></label><label>Status<select data-k="status"><option value="scheduled">Scheduled</option><option value="final" ${m.status==='final'?'selected':''}>Final</option>${m.bracket?.reset?`<option value="skip" ${m.status==='skip'?'selected':''}>Not needed</option>`:''}</select></label></div>
  <div><b style="font-size:14px">Points per set (home – away)</b><div class="sets" style="margin-top:6px">${setInputs(n,sets)}</div></div>
  <p style="margin:0">Sets won: <b class="sw">${w.h} – ${w.a}</b> <span class="mute swn"></span></p>
  <div class="row-actions"><button class="sm" type="button" data-a="saveMatch">Save</button><button class="danger sm" type="button" data-a="delMatch" data-confirm>Delete match</button></div></div></details>`}

function renderAdmin(){
  if(!S.admin||!q('#adminView'))return;
  const ss=sortedSeasons();if(!S.aSid||!season(S.aSid))S.aSid=cur()?.id||ss[0]?.id||null;const sid=S.aSid,ds=divsOf(sid);
  put($('#aSeason'),ss.length?ss.map(s=>`<option value="${esc(s.id)}" ${s.id===sid?'selected':''}>${esc(s.name)}${s.status==='active'?' (current)':s.status==='archived'?' (past)':''}</option>`).join(''):'<option value="">Create a season first</option>');
  $$('.seasonSel').forEach(el=>put(el,opt(ss,el.value||sid,'No season')));
  const albs=[...S.albums].sort((a,b)=>(b.at||'').localeCompare(a.at||''));
  $$('.albumSel').forEach(el=>put(el,opt(albs,el.value,el.dataset.blank)+(el.dataset.none?'<option value="__none">Not in an album</option>':'')));
  const ts=teamsOf(sid),tl=ts.map(tlabel);
  $$('.divSel').forEach(el=>put(el,opt(ds,el.value,el.dataset.all||(el.id==='plDiv'?(ds.length?'No division':'All teams'):'No division'))));
  $$('.teamSel').forEach(el=>put(el,opt(tl,el.value,el.name==='teamId'?'Any team':'Choose team')));
  $$('.boSel').forEach(el=>{if(!el.dataset.sid||el.dataset.sid!==sid){el.innerHTML=boOpts(bo(sid));el.dataset.sid=sid}});
  $$('.locIn').forEach(el=>{if(!el.dataset.init&&S.settings.venue){el.value=S.settings.venue;el.dataset.init='1'}});
  $$('.atabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===S.tab));$$('[data-p]').forEach(p=>p.classList.toggle('hide',p.dataset.p!==S.tab));

  put($('#aSeasonList'),ss.length?`<table class="stack"><thead><tr><th>Name</th><th>Type</th><th>Dates</th><th>Divisions</th><th>Format</th><th>Status</th><th>Registration</th><th>Actions</th></tr></thead><tbody>${ss.map(s=>`<tr data-id="${esc(s.id)}"><td><input data-k="sname" value="${esc(s.name)}" aria-label="Season name" style="min-width:150px"></td><td>${s.type==='tournament'?'Tournament':'Season'}</td><td><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><input type="date" data-k="sstart" value="${esc(s.start)}" aria-label="Start date" style="width:160px"><span>to</span><input type="date" data-k="send" value="${esc(s.end)}" aria-label="End date" style="width:160px"></div></td><td>${esc(divsOf(s.id).map(d=>d.name).join(', '))||'<span class="mute">None</span>'}</td><td><select data-a="bo" aria-label="Match format">${boOpts(bo(s.id))}</select></td><td><span class="pill">${s.status==='active'?'Current':s.status==='archived'?'Past (in folder)':'Draft'}</span></td><td>${s.regOpen?'Open':'Closed'}</td>
  <td class="row-actions"><button class="sm" data-a="saveSeason">Save</button>${s.status!=='active'?'<button class="sm" data-a="activate">Make current</button>':''}${s.status!=='archived'?'<button class="ghost sm" data-a="archive">Move to past</button>':''}<button class="ghost sm" data-a="reg">${s.regOpen?'Close':'Open'} registration</button><button class="danger sm" data-a="delSeason" data-confirm>Delete</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No seasons yet. Create your first one above.</div>');

  put($('#aDivList'),!sid?'<span class="mute" style="background:none">Choose or create a season.</span>':ds.length?ds.map(d=>`<span data-id="${esc(d.id)}">${esc(d.name)} <small class="mute">${teamsOf(sid,d.id).length} teams</small><button class="ghost sm" type="button" data-a="renDiv">Rename</button><button class="danger sm" type="button" data-a="delDiv" data-confirm>Remove</button></span>`).join(''):'<span class="mute" style="background:none;padding:0">No divisions. All teams play in one group.</span>');
  if(!ts.some(t=>t.id===S.rTeam))S.rTeam=ts[0]?.id||'';
  put($('#rTeam'),ts.length?opt(tl,S.rTeam):'<option value="">No teams yet</option>');
  renderRosterEditor();
  put($('#aTeamList'),!sid?'<div class="empty">Choose or create a season.</div>':ts.length?`<table class="stack"><thead><tr><th>Name</th><th>Division</th><th>Colour</th><th>Logo</th><th>Team code</th><th>Max</th><th>Roster</th><th></th></tr></thead><tbody>${ts.map(t=>`<tr data-id="${esc(t.id)}"><td><input data-k="name" value="${esc(t.name)}"></td><td><select data-k="divisionId">${opt(ds,t.divisionId||'','No division')}</select></td><td><input type="color" data-k="color" value="${color(t.color)}" style="padding:2px;width:60px"></td><td><div class="lgcell">${t.logoId&&blob(t.logoId)?`<img src="${blob(t.logoId)}" alt="${esc(t.name)} logo">`:'<span class="mute">None</span>'}<label class="btn sm ghost upl">${t.logoId?'Change':'Upload'}<input type="file" accept="image/png,image/webp,image/svg+xml,image/jpeg,image/gif" data-a="logo" hidden></label>${t.logoId?'<button class="ghost sm" type="button" data-a="rmLogo">Remove</button>':''}</div></td><td>${codeCell(t)}</td><td><input type="number" data-k="max" value="${esc(t.max||'')}" style="width:80px"></td><td>${t.captain?`<span class="pill">Captain ${esc(t.captain)}</span> `:''}${rosterOf(t).length} players</td><td class="row-actions"><button class="ghost sm" data-a="editRoster">Edit roster</button><button class="sm" data-a="saveTeam">Save</button><button class="danger sm" data-a="delTeam" data-confirm>Delete</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No teams in this season yet.</div>');

  const mf=$('#mFilter').value,show=$('#mShow').value,ms=matchesOf(sid,mf).filter(m=>!show||(show==='final'?m.status==='final':m.status!=='final'&&m.status!=='skip'));
  const mg={};ms.forEach(m=>(mg[m.date||'']??=[]).push(m));
  put($('#aMatchList'),ms.length?Object.entries(mg).map(([d,l])=>`<h4 style="margin:16px 0 8px;color:var(--mute)">${d?esc(fdate(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'})):'No date'}</h4>${l.map(m=>matchEditor(m,tl)).join('')}`).join(''):'<div class="empty">No matches yet. Add one or generate a round robin.</div>');

  const bl=bracketsOf(sid,null);
  put($('#aBrackets'),bl.length?bl.map(b=>`<div class="box" data-bid="${esc(b)}">${bracketBlock(b)}<div class="row-actions" style="align-items:end"><label style="min-width:220px">Bracket name<input data-k="bname" value="${esc(S.matches.find(m=>m.bracket?.bid===b)?.bracket?.name||'')}" maxlength="60"></label><button class="ghost sm" type="button" data-a="renBr">Rename</button>${S.matches.some(m=>m.bracket?.bid===b&&m.bracket.side==='L')?`<label style="min-width:200px">Losers bracket format<select data-k="lbf">${fmtOpts(fmtVal(S.matches.find(m=>m.bracket?.bid===b&&m.bracket.side==='L')))}</select></label><button class="ghost sm" type="button" data-a="lbApply">Apply</button>`:''}<button class="ghost sm" type="button" data-a="adv">Refresh bracket</button><button class="danger sm" type="button" data-a="delBr" data-confirm>Delete bracket</button></div><p class="mute" style="margin:8px 0 0;font-size:14px">Click any match in the bracket to fix its teams, score, time or place. Winners and losers move on by themselves.</p></div>`).join(''):'');
  const pd=$('#plDiv');if(ds.length&&!pd.value&&document.activeElement!==pd){pd.value=ds[0].id;renderSeeds()}
  if(!q('#plSeeds [data-seed]'))renderSeeds();

  renderAdminRegs();if(!$('#navList').contains(document.activeElement))renderNavEditor();
  if(!$('#newsDate').value)$('#newsDate').value=today();
  put($('#aNewsList'),newsSorted().length?newsSorted().map(n=>`<details class="med" data-id="${esc(n.id)}" ${S.openM.has('n'+n.id)?'open':''}><summary><span class="when">${esc(fdate(n.date))}</span><b>${esc(n.title)}</b><span>${newsImgs(n).length?`<span class="pill">${newsImgs(n).length} photo${newsImgs(n).length===1?'':'s'}</span>`:''}</span><span></span></summary><div class="ed"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))"><label style="grid-column:1/-1">Headline<input data-k="title" value="${esc(n.title)}" maxlength="140"></label><label>Date<input type="date" data-k="date" value="${esc(n.date)}"></label><div class="nphotos" style="grid-column:1/-1">${newsImgs(n).map(id=>`<span class="nph"><img src="${blob(id)}" alt=""><button class="ghost sm" type="button" data-a="nRmImg" data-img="${esc(id)}">Remove</button></span>`).join('')||'<span class="mute">No photos</span>'}<label class="btn sm ghost upl">Add photos<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" data-a="nImg" hidden></label></div><label style="grid-column:1/-1">Story<textarea data-k="body" rows="7">${esc(n.body)}</textarea></label></div><div class="row-actions"><button class="sm" type="button" data-a="nSave">Save</button><button class="danger sm" type="button" data-a="nDel" data-confirm>Delete</button></div></div></details>`).join(''):'<div class="empty">No news yet. Post your first story above.</div>');
  const pf=$('#phFilter').value,ps=[...S.photos].filter(p=>!pf||(pf==='__none'?!album(p.albumId):p.albumId===pf)).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
  put($('#aAlbumList'),albs.length?`<table class="stack"><thead><tr><th>Name</th><th>Season</th><th>Description</th><th>Photos</th><th></th></tr></thead><tbody>${albs.map(a=>`<tr data-id="${esc(a.id)}"><td><input data-k="name" value="${esc(a.name)}"></td><td><select data-k="seasonId">${opt(ss,a.seasonId,'No season')}</select></td><td><input data-k="desc" value="${esc(a.desc)}"></td><td>${photosOf(a.id).length}</td><td class="row-actions"><button class="sm" data-a="saveAlb">Save</button><button class="danger sm" data-a="delAlb" data-confirm>Delete album</button></td></tr>`).join('')}</tbody></table><p class="mute" style="margin:8px 0 0;font-size:14px">Deleting an album keeps its photos; they move to "Not in an album".</p>`:'<div class="empty">No albums yet.</div>');
  put($('#aPhotoList'),!assets?'<p class="mute">Photo uploads need Editor access to this site.</p>':ps.length?`<div class="agal">${ps.map(p=>`<div data-id="${esc(p.id)}"><img src="${blob(p.assetId)}" alt="${esc(p.caption||'Photo')}"><p>${esc(p.caption||'No caption')}</p><label>Album<select data-a="moveP">${opt(albs,p.albumId||'','No album')}</select></label><div class="row-actions">${p.albumId&&album(p.albumId)?`<button class="ghost sm" data-a="coverP">${album(p.albumId).coverId===p.id?'Cover photo':'Make cover'}</button>`:''}<button class="danger sm" data-a="delPhoto" data-confirm>Delete</button></div></div>`).join('')}</div>`:'<div class="empty">No photos here yet.</div>');
  queueLines();renderHeroAdmin();renderBrandAdmin();setTimeout(toneAll,0);
  if(!$('#rulesBox').contains(document.activeElement)&&!S.ruDirty){$('#ruTitle').value=S.settings.rules?.title||'';$('#ruBody').value=S.settings.rules?.body||''}
  {const ps=partnersSorted();put($('#aPartnerList'),ps.length?`<table class="stack"><thead><tr><th>Logo</th><th>Name</th><th>Website</th><th>Order</th><th></th></tr></thead><tbody>${ps.map((p,i)=>`<tr data-id="${esc(p.id)}"><td><span class="plprev">${blob(p.assetId)?`<img src="${blob(p.assetId)}" alt="">`:''}</span></td><td><input data-k="name" value="${esc(p.name)}" maxlength="60"></td><td><input data-k="url" value="${esc(p.url||'')}" placeholder="https://"></td><td class="row-actions"><button class="ghost sm" type="button" data-a="pUp" ${i?'':'disabled'} aria-label="Move up">&#8593;</button><button class="ghost sm" type="button" data-a="pDown" ${i<ps.length-1?'':'disabled'} aria-label="Move down">&#8595;</button></td><td class="row-actions"><button class="sm" type="button" data-a="pSave">Save</button><button class="danger sm" type="button" data-a="pDel" data-confirm>Delete</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No partners yet. Add your first one above.</div>')}
  const f=$('#fSet'),st=S.settings;if(!f.contains(document.activeElement)){['name','email','tagline','venue'].forEach(k=>f[k].value=st[k]||'');SOCIAL.forEach(([k])=>f['soc_'+k].value=st.social?.[k]||'')}
}
const POS=['Any','Setter','Outside hitter','Middle blocker','Opposite','Libero'];
function renderRosterEditor(){const t=team(S.rTeam);$('#fPlayer').hidden=!t;
  if(!t){put($('#rList'),'<div class="empty">Add a team first.</div>');return}
  const rows=[...baseOf(t).map(p=>({...p,src:'base'})),...(t.players||[]).filter(p=>p.reg).map(p=>({...p,src:'reg'})),...rosterOf(t).filter(p=>p.joined).map(p=>({...p,src:'join'}))];
  put($('#rList'),rows.length?`<table class="stack"><thead><tr><th>No.</th><th>Name</th><th>Position</th><th>Added by</th><th></th></tr></thead><tbody>${rows.map(p=>`<tr data-pid="${esc(p.id)}" data-src="${p.src}"><td><input data-k="num" value="${esc(p.num)}" inputmode="numeric" maxlength="3" style="width:70px" aria-label="Number"></td><td>${p.src==='base'?`<input data-k="name" value="${esc(p.name)}" aria-label="Name">`:`<b>${esc(p.name)}</b>`}</td><td>${p.src==='base'?`<select data-k="position" aria-label="Position">${POS.map(x=>`<option ${x===p.position?'selected':''}>${x}</option>`).join('')}</select>`:esc(p.position)}</td><td class="mute">${p.src==='base'?'Admin or team captain':p.src==='join'?'Joined with team code':'Player registration'}</td><td class="row-actions"><button class="sm" type="button" data-a="pSave">Save</button><button class="danger sm" type="button" data-a="pDel" data-confirm>Remove</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No players on this team yet. Add the first one below.</div>')}
function renderNavEditor(){if(!S.navDraft||!S.navDirty)S.navDraft=navItems();const d=S.navDraft;
  $('#navList').innerHTML=`<table class="stack"><thead><tr><th>Show</th><th>Menu label</th><th>Page</th><th>Order</th></tr></thead><tbody>${d.map((n,i)=>`<tr data-i="${i}"><td><label class="chk" style="font-weight:600"><input type="checkbox" data-n="on" ${n.on?'checked':''} ${n.id==='home'?'disabled':''} aria-label="Show ${esc(n.label)}"> ${n.on?'On':'Off'}</label></td><td><input data-n="label" value="${esc(n.label)}" maxlength="30" aria-label="Label for ${esc(NAVDEF.find(x=>x[0]===n.id)[1])}"></td><td class="mute">${esc(NAVDEF.find(x=>x[0]===n.id)[1])}</td><td class="row-actions"><button class="ghost sm" type="button" data-n="up" ${i?'':'disabled'} aria-label="Move up">&#8593;</button><button class="ghost sm" type="button" data-n="down" ${i<d.length-1?'':'disabled'} aria-label="Move down">&#8595;</button></td></tr>`).join('')}</tbody></table>`}
function renderSeeds(){const sid=S.aSid,f=$('#fPlay');if(!sid){$('#plSeeds').innerHTML='';return}const did=f.divisionId.value,g=multi(sid)?(did||'__none'):'',pool=standings(sid,g).map(r=>r.t);
  const n=Math.max(2,Math.min(+f.count.value||2,pool.length||2));$('#plSeeds').innerHTML=pool.length<2?'<p class="mute">This division needs at least two teams.</p>':Array.from({length:n},(_,i)=>`<label>Seed ${i+1}<select data-seed="${i}">${opt(pool,pool[i]?.id||'')}</select></label>`).join('')}
function regRows(){const sid=S.aSid,q=($('#rSearch').value||'').toLowerCase(),fl=$('#rFilter').value,dv=$('#rDiv').value;
  return S.regs.filter(r=>r.entries&&r.entries[sid]).map(r=>{const e=r.entries[sid],d=decision(r.id+'__'+sid),j=(S.joins||[]).find(x=>x.id===r.id)?.seasons?.[sid];return{r,e,j,status:d?.status||(j?'joined':'pending'),teamId:d?.teamId??j?.teamId??e.teamId??''}})
  .filter(x=>(!fl||x.status===fl)&&(!dv||regDiv(x,sid)===dv)&&(!q||(x.r.name+' '+x.r.email).toLowerCase().includes(q))).sort((a,b)=>(a.e.at||'').localeCompare(b.e.at||''))}
function renderAdminRegs(){
  const sid=S.aSid,all=S.regs.filter(r=>r.entries&&r.entries[sid]),cnt=k=>all.filter(r=>statusOf(r.id+'__'+sid)===k).length,tr=S.regs.filter(r=>r.teamEntries&&r.teamEntries[sid]);
  $('#aRegStats').innerHTML=[['Players',all.length],['Free agents',(S.freeagents||[]).filter(x=>x.seasons?.[sid]&&!x.seasons[sid].signedTeamId).length],['Joined with code',all.filter(r=>!decision(r.id+'__'+sid)&&(S.joins||[]).find(x=>x.id===r.id)?.seasons?.[sid]).length],['Pending players',all.filter(r=>!decision(r.id+'__'+sid)&&!(S.joins||[]).find(x=>x.id===r.id)?.seasons?.[sid]).length],['Approved players',cnt('approved')],['Waitlist',cnt('waitlist')],['Team registrations',tr.length],['Teams pending',tr.filter(r=>statusOf(r.id+'__'+sid+'__team')==='pending').length]].map(([l,v])=>`<div><span class="mute">${l}</span><b>${v}</b></div>`).join('');
  const ds=divsOf(sid);
  put($('#aTeamRegList'),tr.length?`<table class="stack"><thead><tr><th>Team</th><th>Captain</th><th>Division</th><th>Roster</th><th>Signed up</th><th>Status</th><th>Actions</th></tr></thead><tbody>${tr.map(r=>{const e=r.teamEntries[sid],s=statusOf(r.id+'__'+sid+'__team');return `<tr data-id="${esc(r.id)}"><td><span class="dot" style="background:${color(e.color)}"></span> <b>${esc(e.teamName)}</b>${e.notes?`<br><span class="mute" style="font-size:14px">${esc(e.notes)}</span>`:''}</td><td>${esc(e.captain)}<br>${esc(e.email)}<br>${esc(e.phone)}</td><td>${ds.length?`<select data-k="div">${opt(ds,e.divisionId||'','No division')}</select>`:'<span class="mute">None</span>'}</td><td><details><summary>${(e.roster||[]).length} players</summary>${(e.roster||[]).map(p=>esc(p.name)+(p.position?` <span class="mute">${esc(p.position)}</span>`:'')).join('<br>')}</details></td><td>${esc(e.at?new Date(e.at).toLocaleDateString():'')}</td><td><b class="s-${esc(s)}">${esc(s)}</b></td><td class="row-actions">${s!=='approved'?'<button class="sm" data-a="tApprove">Approve and add team</button>':''}<button class="ghost sm" data-a="tSt" data-s="waitlist">Waitlist</button><button class="ghost sm" data-a="tSt" data-s="declined">Decline</button><button class="danger sm" data-a="tDel" data-confirm>Delete</button></td></tr>`}).join('')}</tbody></table>`:'<div class="empty">No team registrations for this season.</div>');
  const fas=(S.freeagents||[]).map(x=>({id:x.id,e:x.seasons?.[sid]})).filter(x=>x.e).sort((a,b)=>(a.e.at||'').localeCompare(b.e.at||'')),ftl=teamsOf(sid).map(tlabel);
  put($('#aFAList'),fas.length?`<table class="stack"><thead><tr><th>Player</th><th>Contact</th><th>Position · skill</th><th>Division</th><th>About</th><th>Listed</th><th>Status</th><th>Actions</th></tr></thead><tbody>${fas.map(x=>{const p=S.regs.find(r=>r.id===x.id)?.faEntries?.[sid]||{},signed=x.e.signedTeamId&&team(x.e.signedTeamId);return `<tr data-id="${esc(x.id)}"><td><b>${esc(x.e.name)}</b>${p.notes?`<br><span class="mute" style="font-size:14px">${esc(p.notes)}</span>`:''}</td><td>${esc(p.email||x.e.email||'')}<br>${esc(p.phone||'')}</td><td>${esc(x.e.position)} · ${esc(x.e.skill)}<br><span class="mute">${esc(x.e.years||'')}</span></td><td>${esc(divName(sid,x.e.divisionId))}</td><td style="max-width:260px">${esc(x.e.about||'')}</td><td>${esc(x.e.at?new Date(x.e.at).toLocaleDateString():'')}</td><td>${signed?`<b class="s-approved">On ${esc(team(x.e.signedTeamId).name)}</b>`:'<b class="s-waitlist">Listed</b>'}</td><td class="row-actions">${signed?'<button class="ghost sm" data-a="faBack">Put back on list</button>':`<select data-k="fat" aria-label="Team">${opt(ftl.filter(t=>!x.e.divisionId||team(t.id)?.divisionId===x.e.divisionId||!multi(sid)),'','Choose a team')}</select><button class="sm" data-a="faAdd">Add to team</button>`}<button class="danger sm" data-a="faDel" data-confirm>Remove from list</button></td></tr>`}).join('')}</tbody></table>`:'<div class="empty">No free agents for this season yet.</div>');
  const cts=teamsOf(sid);put($('#aCodeList'),cts.length?`<table class="stack"><thead><tr><th>Team</th><th>Division</th><th>Code</th><th>On roster</th><th>Joined with code</th></tr></thead><tbody>${cts.map(t=>`<tr><td><span class="tnm">${tname(t.id)}</span></td><td>${esc(divName(sid,t.divisionId))}</td><td>${codeCell(t)}</td><td>${rosterOf(t).length}</td><td>${rosterOf(t).filter(p=>p.joined).length}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No teams in this season yet.</div>');
  const rows=regRows(),tl=teamsOf(sid).map(tlabel);
  put($('#aRegList'),rows.length?`<table class="stack"><thead><tr><th>Player</th><th>Contact</th><th>Position · skill</th><th>Division</th><th>Signed up</th><th>Status</th><th>Team</th><th>Code used</th><th>Actions</th></tr></thead><tbody>${rows.map(x=>`<tr data-id="${esc(x.r.id)}"><td><b>${esc(x.r.name)}</b>${x.r.manual?' <span class="pill">added by admin</span>':''}${x.e.notes?`<br><span class="mute" style="font-size:14px">${esc(x.e.notes)}</span>`:''}</td><td>${esc(x.r.email)}<br>${esc(x.r.phone)}</td><td>${esc(x.r.position)} · ${esc(x.r.skill)}</td><td>${esc(divName(sid,regDiv(x,sid)))}</td><td>${esc(x.e.at?new Date(x.e.at).toLocaleDateString():'')}</td><td><b class="s-${esc(x.status==='joined'?'approved':x.status)}">${esc(x.status==='joined'?'on roster (code)':x.status)}</b></td><td><select data-k="team">${opt(tl,x.teamId,'Any team')}</select>${x.e.teamId&&x.e.teamId!==x.teamId?`<br><span class="mute" style="font-size:13px">Asked for ${esc(team(x.e.teamId)?.name||'')}</span>`:''}</td><td>${x.e.code?`<code>${esc(x.e.code)}</code>${codeOf(x.j?.teamId||x.e.teamId)?(codeOf(x.j?.teamId||x.e.teamId)===x.e.code?' <span class="mute">matches</span>':' <span class="mute">older code</span>'):''}`:'<span class="mute">None</span>'}</td><td class="row-actions"><button class="sm" data-a="st" data-s="approved">${x.status==='joined'?'Keep on team':'Approve'}</button>${x.status==='joined'||x.status==='approved'?'<button class="danger sm" data-a="st" data-s="removed" data-confirm>Remove from team</button>':''}<button class="ghost sm" data-a="st" data-s="waitlist">Waitlist</button><button class="ghost sm" data-a="st" data-s="declined">Decline</button><button class="danger sm" data-a="delReg" data-confirm>Delete</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No player registrations match.</div>');
}
/* ---------- admin password ----------
   Locks the admin screens. Saving changes still needs Editor access to the site,
   so the password is a second lock, not the only one. Only a salted PBKDF2 hash is stored,
   in a part of the database only Editors can read. */
function checkUnlock(){if(S.admin)S.unlocked=true}
function remember(){S.unlocked=true}
function renderGate(){const b=$('#gateBody'),m=$('#gateMsg');m.textContent='';m.className='gmsg';
  if(!db){b.innerHTML='<h2>Connecting…</h2><p>Reaching the league server.</p>';return}
  S.gateMode='enter';if(q('#gPw'))return;b.innerHTML=`<h2>Admin login</h2><p class="mute">Enter the league's admin password.</p><label>Password<input type="password" id="gPw" autocomplete="current-password" required></label><button type="submit">Open admin</button>`;setTimeout(()=>q('#gPw')?.focus(),0)}
$('#gateForm').addEventListener('submit',async e=>{e.preventDefault();const m=$('#gateMsg'),pw=q('#gPw')?.value||'';m.className='gmsg';m.textContent='';if(!pw)return;
  m.textContent='Checking…';const btn=e.target.querySelector('button[type=submit]');if(btn)btn.disabled=true;
  try{await PSL.login(pw);m.textContent='Opening admin…';location.reload()}
  catch(err){m.className='gmsg bad';m.textContent=err?.message&&err.code!=='server_error'?err.message:'Could not sign in, please try again.';q('#gPw')?.select()}
  finally{if(btn)btn.disabled=false}});
/* settings are saved part by part, so two admins saving different settings never wipe each other's changes */
async function saveSettings(patch){const ref=db.doc('settings/league');let exists=true;try{exists=(await ref.get()).exists}catch{}
  if(exists)await ref.update(patch);else await ref.set({...S.settings,...patch});S.settings={...S.settings,...patch}}

/* unsaved admin edits: marked, warned about before leaving, and kept while the page stays open */
const adminDirty=()=>!!($$('#adminView [data-edited]').length||S.ruDirty||S.navDirty||S.heroDirty||$$('#adminView form[data-dirty="1"]').length);
document.addEventListener('input',e=>{const f=e.target.closest?.('#adminView form');if(f&&!e.target.closest('[data-a]'))f.dataset.dirty='1'});
document.addEventListener('submit',e=>{const f=e.target;if(f.closest?.('#adminView'))setTimeout(()=>{if(!f.querySelector('.aMsg')?.style.color)delete f.dataset.dirty},1500)},true);
addEventListener('beforeunload',e=>{if(S.admin&&S.unlocked&&adminDirty()){e.preventDefault();e.returnValue=''}});
addEventListener('hashchange',()=>{if(S.admin&&S.unlocked&&location.hash!=='#admin'&&adminDirty()){note("You have changes in Admin that aren't saved yet. Go back to Admin and click Save, or they'll be lost when you close this page.");setTimeout(()=>{if($('#note').textContent.startsWith('You have changes'))note('')},9000)}});

/* full backup: every collection the admin can read, as one JSON file */
async function backupNow(){const m=$('#bkMsg');m.style.color='';const dl=await claude.use('downloads');if(!dl){m.style.color='var(--bad)';m.textContent='Downloading files is not available in this view. Open the site in a browser on a computer.';return}
  m.textContent='Collecting everything…';const cols=['seasons','teams','matches','decisions','regs','joins','freeagents','teamcodes','news','photos','albums','partners'],out={site:'league backup',made:new Date().toISOString(),settings:S.settings,collections:{}};
  try{for(const c of cols){const s=await db.collection(c).get();out.collections[c]=s.docs.map(d=>({id:d.id,...d.data()}))}
    const n=Object.values(out.collections).reduce((a,b)=>a+b.length,0);m.textContent='Choose where to save it…';
    await dl.save({filename:`League backup ${today()}.json`,data:JSON.stringify(out,null,1)});m.textContent=`Backup saved: ${n} records plus all settings. Photos and logos stay stored on the server (in its data folder).`}
  catch(err){m.style.color='var(--bad)';m.textContent=err?.code==='declined'?'Backup cancelled.':'Could not make the backup, please try again.'}}

/* ---------- admin events ---------- */
$('#aTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.tab=b.dataset.t;renderAdmin();if(S.tab==='play')renderSeeds()});
$('#aSeason').addEventListener('change',e=>{S.aSid=e.target.value;$$('.divSel').forEach(s=>s.value='');renderAdmin();renderSeeds()});
$('#rSearch').addEventListener('input',renderAdminRegs);$('#rFilter').addEventListener('change',renderAdminRegs);$('#rDiv').addEventListener('change',renderAdminRegs);
$('#mFilter').addEventListener('change',renderAdmin);$('#mShow').addEventListener('change',renderAdmin);$('#phFilter').addEventListener('change',renderAdmin);
$('#plDiv').addEventListener('change',renderSeeds);
const lbToggle=()=>$('#lbWrap').classList.toggle('hide',$('#fPlay').type.value!=='double');$('#fPlay').type.addEventListener('change',lbToggle);$('#plCount').addEventListener('change',renderSeeds);

$('#fSeason').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,c=cur(),id=gid();
  const copy=c&&f.copyTeams.checked,divisions=f.divisions.value.split(',').map(s=>s.trim()).filter(Boolean).map(n=>({id:'d'+gid(),name:n})),map={};
  if(copy)divsOf(c.id).forEach(d=>{const ex=divisions.find(x=>x.name.toLowerCase()===d.name.toLowerCase());if(ex)map[d.id]=ex.id;else{const nd={id:'d'+gid(),name:d.name};divisions.push(nd);map[d.id]=nd.id}});
  const ok=await w(async()=>{
    if(c&&f.archive.checked)await db.doc('seasons/'+c.id).update({status:'archived',regOpen:false});
    await db.doc('seasons/'+id).set({name:f.name.value.trim(),type:f.type.value,bestOf:+f.bestOf.value,start:f.start.value,end:f.end.value,divisions,status:'active',regOpen:f.regOpen.checked,createdAt:new Date().toISOString()});
    for(const s of S.seasons.filter(s=>s.status==='active'&&s.id!==id&&(!c||s.id!==c.id||!f.archive.checked)))await db.doc('seasons/'+s.id).update({status:'draft'});
    if(copy)for(const t of teamsOf(c.id))await db.doc('teams/'+gid()).set({seasonId:id,name:t.name,divisionId:map[t.divisionId]||'',color:t.color||'',logoId:t.logoId||'',max:t.max||'',players:[]});
  },f);if(ok){S.aSid=id;f.reset();msg(f,'Created. It is now the current season on the public pages.')}});
$('#aSeasonList').addEventListener('change',async e=>{if(e.target.dataset.a!=='bo')return;const id=e.target.closest('tr').dataset.id;await w(()=>db.doc('seasons/'+id).update({bestOf:+e.target.value}))});
$('#aSeasonList').addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const id=b.closest('tr').dataset.id,s=season(id);
  if(b.dataset.a==='activate')await w(async()=>{for(const o of S.seasons.filter(o=>o.status==='active'&&o.id!==id))await db.doc('seasons/'+o.id).update({status:'archived',regOpen:false});await db.doc('seasons/'+id).update({status:'active'})});
  if(b.dataset.a==='archive')await w(()=>db.doc('seasons/'+id).update({status:'archived',regOpen:false}));
  if(b.dataset.a==='saveSeason'){const tr=b.closest('tr'),v=k=>tr.querySelector(`[data-k=${k}]`).value,n=v('sname').trim();if(!n){note('A season needs a name.');return}if(v('sstart')&&v('send')&&v('send')<v('sstart')){note('The end date is before the start date.');return}if(await w(()=>db.doc('seasons/'+id).update({name:n,start:v('sstart'),end:v('send')})))b.textContent='Saved';return}
  if(b.dataset.a==='reg')await w(()=>db.doc('seasons/'+id).update({regOpen:!s.regOpen}));
  if(b.dataset.a==='delSeason')await w(async()=>{for(const m of matchesOf(id))await db.doc('matches/'+m.id).delete();for(const t of teamsOf(id))await db.doc('teams/'+t.id).delete();for(const d of S.decisions.filter(d=>d.seasonId===id))await db.doc('decisions/'+d.id).delete();await db.doc('seasons/'+id).delete()});
});

$('#fDiv').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,sid=S.aSid;if(!sid){msg(f,'Create a season first.',true);return}const n=f.name.value.trim();if(!n)return;
  if(await w(()=>db.doc('seasons/'+sid).update({divisions:[...divsOf(sid),{id:'d'+gid(),name:n}]}),f)){f.name.value='';msg(f,'Division added.')}});
$('#aDivList').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const sp=b.closest('[data-id]'),did=sp.dataset.id,sid=S.aSid;
  if(b.dataset.a==='renDiv'){const d0=divsOf(sid).find(d=>d.id===did);sp.innerHTML=`<input value="${esc(d0.name)}" style="width:160px;min-height:36px"><button class="sm" type="button" data-a="okDiv">Save</button>`;sp.querySelector('input').focus()}
  if(b.dataset.a==='okDiv'){const n=sp.querySelector('input').value.trim();if(n)await w(()=>db.doc('seasons/'+sid).update({divisions:divsOf(sid).map(d=>d.id===did?{...d,name:n}:d)}));renderAdmin()}
  if(b.dataset.a==='delDiv')await w(async()=>{for(const t of teamsOf(sid,did))await db.doc('teams/'+t.id).update({divisionId:''});await db.doc('seasons/'+sid).update({divisions:divsOf(sid).filter(d=>d.id!==did)})})});

$('#fTeam').addEventListener('submit',async e=>{e.preventDefault();const f=e.target;if(!S.aSid){msg(f,'Create a season first.',true);return}
  const ntid=gid();if(await w(async()=>{await db.doc('teams/'+ntid).set({seasonId:S.aSid,name:f.name.value.trim(),divisionId:f.divisionId.value,color:f.color.value,max:+f.max.value||'',players:[]});S.teams.push({id:ntid,seasonId:S.aSid,name:f.name.value.trim()});await setTeamCode(ntid)},f)){msg(f,`Team added. Its team code is ${codeOf(ntid)}.`);f.name.value=''}});
$('#aTeamList').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const tr=b.closest('tr'),id=tr.dataset.id,v=k=>tr.querySelector(`[data-k=${k}]`).value;
  if(b.dataset.a==='saveTeam'){if(await w(()=>db.doc('teams/'+id).update({name:v('name').trim(),divisionId:v('divisionId'),color:v('color'),max:+v('max')||''})))b.textContent='Saved'}
  if(b.dataset.a==='delTeam')await w(()=>db.doc('teams/'+id).delete())});
$('#rebuild').addEventListener('click',async e=>{const b=e.target;b.disabled=true;await w(async()=>{for(const t of teamsOf(S.aSid))await syncTeam(t.id,S.aSid)});b.disabled=false;b.textContent='Rosters rebuilt'});

$('#fMatch').addEventListener('submit',async e=>{e.preventDefault();const f=e.target;if(!S.aSid){msg(f,'Create a season first.',true);return}
  if(f.homeId.value&&f.homeId.value===f.awayId.value){msg(f,'Pick two different teams.',true);return}
  if(await w(()=>db.doc('matches/'+gid()).set({seasonId:S.aSid,divisionId:team(f.homeId.value)?.divisionId||'',date:f.date.value,time:f.time.value,court:f.court.value.trim(),location:f.location.value.trim(),round:f.round.value.trim(),homeId:f.homeId.value,awayId:f.awayId.value,bestOf:+f.bestOf.value,status:'scheduled'}),f))msg(f,'Match added.')});
$('#fGen').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,sid=S.aSid,pick=f.divisionId.value;
  const gs=(pick?[{id:pick}]:groups(sid)).map(g=>{const l=teamsIn(sid,g.id).map(t=>t.id);if(l.length%2)l.push(null);return{id:g.id,l}}).filter(g=>g.l.filter(Boolean).length>=2);
  if(!gs.length){msg(f,'Add at least two teams to a division first.',true);return}
  const courts=Math.max(1,+f.courts.value||1),slotM=Math.max(15,+f.slot.value||60),[h0,m0]=f.time.value.split(':').map(Number),start=pdate(f.start.value),rounds=Math.max(...gs.map(g=>g.l.length-1)),loc=f.location.value.trim(),b5=+f.bestOf.value;let made=0;
  msg(f,'Generating…');
  const ok=await w(async()=>{for(let r=0;r<rounds;r++){const d=new Date(start);d.setDate(d.getDate()+7*r);let j=0;
    for(const g of gs){const l=g.l,n=l.length;if(r>=n-1)continue;
      for(let i=0;i<n/2;i++){const a=l[i],b=l[n-1-i];if(!a||!b)continue;
        await db.doc('matches/'+gid()).set({seasonId:sid,divisionId:team(a)?.divisionId||'',date:ymd(d),time:hm(h0*60+m0+Math.floor(j/courts)*slotM),court:String(j%courts+1),location:loc,bestOf:b5,round:(season(sid)?.type==='tournament'?'Round ':'Week ')+(r+1),homeId:r%2?b:a,awayId:r%2?a:b,status:'scheduled'});j++;made++}
      l.splice(1,0,l.pop())}}},f);
  if(ok)msg(f,`Added ${made} matches over ${rounds} weeks.`)});

/* match editor */
$('#aMatchList').addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('details.med'))return;d.open?S.openM.add(d.dataset.id):S.openM.delete(d.dataset.id)},true);
function readSets(ed){const n=parseFmt(ed.querySelector('[data-k=bestOf]').value).bestOf,out=[];for(let i=0;i<n;i++){const h=ed.querySelector(`[data-s="${i}"][data-x=h]`)?.value??'',a=ed.querySelector(`[data-s="${i}"][data-x=a]`)?.value??'';out.push({h:h===''?'':+h,a:a===''?'':+a})}while(out.length&&out.at(-1).h===''&&out.at(-1).a==='')out.pop();return out}
function refreshWins(ed){const fm=parseFmt(ed.querySelector('[data-k=bestOf]').value),n=fm.bestOf,w=winsOf(readSets(ed)),need=Math.ceil(n/2);ed.querySelector('.sw').textContent=w.h+' – '+w.a;
  const st=ed.querySelector('[data-k=status]'),done=w.h>=need||w.a>=need;ed.querySelector('.swn').textContent=done?`Match decided: ${w.h>w.a?'home':'away'} team wins.`:(n===1?`One set to ${fm.setTo}, win by 2.`:`First to ${need} sets wins.`);if(done&&st.value==='scheduled')st.value='final'}
$('#aMatchList').addEventListener('input',e=>{const ed=e.target.closest('.ed');if(ed&&e.target.dataset.s!=null)refreshWins(ed)});
$('#aMatchList').addEventListener('change',e=>{if(e.target.dataset.k!=='bestOf')return;const ed=e.target.closest('.ed'),sets=readSets(ed);ed.querySelector('.sets').innerHTML=setInputs(parseFmt(e.target.value).bestOf,sets);refreshWins(ed)});
$('#aMatchList').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const det=b.closest('details'),id=det.dataset.id,m=S.matches.find(x=>x.id===id),v=k=>det.querySelector(`[data-k=${k}]`).value;
  if(b.dataset.a==='saveMatch'){const sets=readSets(det),wn=winsOf(sets),st=v('status');
    if(st==='final'&&wn.h===wn.a&&sets.length){note('A final score needs a winner. Check the set points.');return}
    const d={date:v('date'),time:v('time'),court:v('court').trim(),location:v('location').trim(),round:v('round').trim(),homeId:v('homeId'),awayId:v('awayId'),...parseFmt(v('bestOf')),sets,setScores:sets.map(s=>s.h+'-'+s.a).join(', '),homeSets:sets.length?wn.h:'',awaySets:sets.length?wn.a:'',status:st};
    if(!m.bracket)d.divisionId=team(d.homeId)?.divisionId||'';else for(const k of['home','away'])if(m[k+'From']&&d[k+'Id']!==(m[k+'Id']||''))d[k+'Lock']=true;
    if(await w(async()=>{await db.doc('matches/'+id).update(d);Object.assign(m,d);if(m.bracket)await advance(m.bracket.bid)})){note('');b.textContent='Saved';S.openM.delete(id);det.open=false}}
  if(b.dataset.a==='delMatch')await w(()=>db.doc('matches/'+id).delete())});

/* playoffs */
$('#fPlay').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,sid=S.aSid;if(!sid){msg(f,'Create a season first.',true);return}
  const seeds=$$('#plSeeds [data-seed]').map(s=>s.value).filter(Boolean);if(seeds.length<2){msg(f,'Pick at least two teams.',true);return}
  if(new Set(seeds).size!==seeds.length){msg(f,'Each team can only take one seed.',true);return}
  const did=f.divisionId.value,name=(divName(sid,did)?divName(sid,did)+' ':'')+'Playoffs';
  const ms=buildBracket({sid,div:did,type:f.type.value,seeds,bestOf:+f.bestOf.value,name});if(f.type.value==='double'&&f.lbFormat.value){const lf=parseFmt(f.lbFormat.value);ms.forEach(m=>{if(m.bracket.side==='L'){m.bestOf=lf.bestOf;m.setTo=lf.setTo}})}const courts=Math.max(1,+f.courts.value||1),slotM=Math.max(15,+f.slot.value||60),[h0,m0]=f.time.value.split(':').map(Number);
  let t=h0*60+m0,last=0,j=0;ms.forEach(m=>{if(m._st!==last){if(j)t+=Math.ceil(j/courts)*slotM;j=0;last=m._st}m.time=hm(t+Math.floor(j/courts)*slotM);m.court=String(j%courts+1);m.date=f.date.value;m.location=f.location.value.trim();j++});
  msg(f,'Creating bracket…');
  const ok=await w(async()=>{for(const m of ms){const{id,_st,...data}=m;await db.doc('matches/'+id).set(data)}},f);
  if(ok)msg(f,`Bracket created with ${ms.length} matches. Scores go in Schedule and scores.`)});
$('#aBrackets').addEventListener('click',async e=>{const box=e.target.closest('.bm[data-mid]');if(box&&!e.target.closest('a')){openBm(box.dataset.mid);return}const b=e.target.closest('[data-a]');if(!b)return;const bid=b.closest('[data-bid]').dataset.bid;
  if(b.dataset.a==='lbApply'){const lf=parseFmt(b.closest('[data-bid]').querySelector('[data-k=lbf]').value),todo=S.matches.filter(m=>m.bracket?.bid===bid&&m.bracket.side==='L'&&m.status!=='final');
    if(await w(async()=>{for(const m of todo)await db.doc('matches/'+m.id).update({bestOf:lf.bestOf,setTo:lf.setTo})})){note(`Losers bracket set to ${lf.bestOf===1?'1 set to '+lf.setTo:'best of '+lf.bestOf} for ${todo.length} match${todo.length===1?'':'es'} not played yet.`);setTimeout(()=>note(''),4000)}return}
  if(b.dataset.a==='renBr'){const n=b.closest('[data-bid]').querySelector('[data-k=bname]').value.trim();if(!n)return;await w(async()=>{for(const m of S.matches.filter(m=>m.bracket?.bid===bid))await db.doc('matches/'+m.id).update({bracket:{...m.bracket,name:n}})});b.textContent='Renamed';return}
  if(b.dataset.a==='adv'){await w(()=>advance(bid));b.textContent='Up to date'}
  if(b.dataset.a==='delBr')await w(async()=>{for(const m of S.matches.filter(m=>m.bracket?.bid===bid))await db.doc('matches/'+m.id).delete()})});

/* registrations */
$('#fReg').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,sid=S.aSid;if(!sid){msg(f,'Create a season first.',true);return}const id='m'+gid(),now=new Date().toISOString(),did=team(f.teamId.value)?.divisionId||f.divisionId.value;
  const ok=await w(async()=>{await db.doc('regs/'+id).set({name:f.name.value.trim(),email:f.email.value.trim(),phone:f.phone.value.trim(),position:f.position.value,skill:f.skill.value,manual:true,updatedAt:now,entries:{[sid]:{teamId:f.teamId.value,divisionId:did,notes:'',at:now}}});
    S.regs.push({id,name:f.name.value.trim(),position:f.position.value,entries:{[sid]:{teamId:f.teamId.value,divisionId:did}}});
    if(f.status.value!=='pending'){const dd={regId:id,seasonId:sid,status:f.status.value,teamId:f.teamId.value,at:now};await db.doc('decisions/'+id+'__'+sid).set(dd);setLocalDecision(id+'__'+sid,dd);await syncTeam(f.teamId.value,sid)}},f);
  if(ok){msg(f,'Registration added.');f.name.value='';f.email.value='';f.phone.value=''}});
$('#aRegList').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const tr=b.closest('tr'),rid=tr.dataset.id,sid=S.aSid,did=rid+'__'+sid,old=decision(did);
  if(b.dataset.a==='st'){const tid=tr.querySelector('[data-k=team]').value,st=b.dataset.s;
    if(st==='approved'&&!tid){note('Choose a team before approving.');return}
    if(st==='removed'&&!await w(()=>clearJoin(rid,sid)))return;
    const dd={regId:rid,seasonId:sid,status:st,teamId:tid,at:new Date().toISOString()};
    await w(async()=>{await db.doc('decisions/'+did).set(dd);setLocalDecision(did,dd);await syncTeam(tid,sid);if(old?.teamId&&old.teamId!==tid)await syncTeam(old.teamId,sid)});note('');renderAdminRegs()}
  if(b.dataset.a==='delReg'){const r=S.regs.find(x=>x.id===rid);await w(async()=>{if(r.manual)await db.doc('regs/'+rid).delete();else{const c=JSON.parse(JSON.stringify(r));delete c.id;delete c.entries[sid];await db.doc('regs/'+rid).set(c)}
    await db.doc('decisions/'+did).delete();S.decisions=S.decisions.filter(d=>d.id!==did);if(old?.teamId)await syncTeam(old.teamId,sid)})}});
$('#aTeamRegList').addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const tr=b.closest('tr'),rid=tr.dataset.id,sid=S.aSid,did=rid+'__'+sid+'__team',old=decision(did),r=S.regs.find(x=>x.id===rid),te=r.teamEntries[sid],now=new Date().toISOString();
  if(b.dataset.a==='tApprove'){const div=tr.querySelector('[data-k=div]')?.value??te.divisionId??'',base=(te.roster||[]).map(p=>({id:'p'+gid(),num:'',name:p.name,position:p.position||''}));
    await w(async()=>{let tid=old?.teamId&&team(old.teamId)?old.teamId:'';
      if(tid)await db.doc('teams/'+tid).update({name:te.teamName,divisionId:div,color:te.color||'',captain:te.captain||'',basePlayers:base});
      else{tid=gid();await db.doc('teams/'+tid).set({seasonId:sid,name:te.teamName,divisionId:div,color:te.color||'',max:'',captain:te.captain||'',captainRegId:rid,basePlayers:base,players:base});S.teams.push({id:tid,seasonId:sid,basePlayers:base,players:base});await setTeamCode(tid)}
      const dd={regId:rid,seasonId:sid,kind:'team',status:'approved',teamId:tid,at:now};await db.doc('decisions/'+did).set(dd);setLocalDecision(did,dd);await syncTeam(tid,sid)});note('Team approved and added to the Teams page.');setTimeout(()=>note(''),3000)}
  if(b.dataset.a==='tSt'){const dd={regId:rid,seasonId:sid,kind:'team',status:b.dataset.s,teamId:old?.teamId||'',at:now};await w(async()=>{await db.doc('decisions/'+did).set(dd);setLocalDecision(did,dd)});
    if(old?.status==='approved'&&old.teamId&&team(old.teamId))note('The team is still on the Teams page. Delete it in Divisions and teams if it should go.');renderAdminRegs()}
  if(b.dataset.a==='tDel')await w(async()=>{const c=JSON.parse(JSON.stringify(r));delete c.id;delete c.teamEntries[sid];await db.doc('regs/'+rid).set(c);await db.doc('decisions/'+did).delete();S.decisions=S.decisions.filter(d=>d.id!==did)})});
$('#rCopy').addEventListener('click',async e=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',sid=S.aSid;const rows=[['Name','Email','Phone','Position','Skill','Division','Status','Team','Signed up','Notes'],...regRows().map(x=>[x.r.name,x.r.email,x.r.phone,x.r.position,x.r.skill,divName(sid,regDiv(x,sid)),x.status,team(x.teamId)?.name||'Any',x.e.at||'',x.e.notes||''])];
  try{await navigator.clipboard.writeText(rows.map(r=>r.map(q).join(',')).join('\n'));e.target.textContent='Copied'}catch{e.target.textContent='Copy blocked'}setTimeout(()=>e.target.textContent='Copy as CSV',2000)});

/* gallery */
$('#fAlbum').addEventListener('submit',async e=>{e.preventDefault();const f=e.target;if(await w(()=>db.doc('albums/'+gid()).set({name:f.name.value.trim(),seasonId:f.seasonId.value,desc:f.desc.value.trim(),coverId:'',at:new Date().toISOString()}),f)){msg(f,'Album created. Add photos to it below.');f.name.value='';f.desc.value=''}});
$('#fPhoto').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,files=[...f.files.files];if(!assets){msg(f,'Uploads need Editor access.',true);return}if(!files.length)return;let n=0;const aid=f.albumId.value,sid=album(aid)?.seasonId||S.aSid||'';
  for(const file of files){msg(f,`Uploading ${n+1} of ${files.length}…`);try{const a=await assets.upload(file);await db.doc('photos/'+gid()).set({assetId:a.id,caption:f.caption.value.trim(),albumId:aid,seasonId:sid,at:new Date().toISOString()});n++}catch(err){msg(f,err?.code==='unsupported_type'?err.message:'Upload failed for '+file.name,true);return}}
  msg(f,`${n} photo${n===1?'':'s'} added.`);f.files.value='';f.caption.value=''});
$('#aAlbumList').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const tr=b.closest('tr'),id=tr.dataset.id,v=k=>tr.querySelector(`[data-k=${k}]`).value;
  if(b.dataset.a==='saveAlb'){if(await w(async()=>{await db.doc('albums/'+id).update({name:v('name').trim(),seasonId:v('seasonId'),desc:v('desc').trim()});for(const p of photosOf(id))if(p.seasonId!==v('seasonId'))await db.doc('photos/'+p.id).update({seasonId:v('seasonId')})}))b.textContent='Saved'}
  if(b.dataset.a==='delAlb')await w(async()=>{for(const p of photosOf(id))await db.doc('photos/'+p.id).update({albumId:''});await db.doc('albums/'+id).delete()})});
$('#aPhotoList').addEventListener('change',async e=>{if(e.target.dataset.a!=='moveP')return;const id=e.target.closest('[data-id]').dataset.id,aid=e.target.value;await w(()=>db.doc('photos/'+id).update({albumId:aid,seasonId:album(aid)?.seasonId||S.photos.find(p=>p.id===id)?.seasonId||''}))});
$('#aPhotoList').addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const id=b.closest('[data-id]').dataset.id,p=S.photos.find(x=>x.id===id);
  if(b.dataset.a==='coverP')await w(()=>db.doc('albums/'+p.albumId).update({coverId:id}));
  if(b.dataset.a==='delPhoto')await w(async()=>{await db.doc('photos/'+id).delete();try{await assets.delete(p.assetId)}catch{}})});
$('#fSet').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,d={},social={};['name','email','tagline','venue'].forEach(k=>d[k]=f[k].value.trim());
  for(const[k,l]of SOCIAL){const v=f['soc_'+k].value.trim();if(v&&!safeUrl(v)){msg(f,`The ${l} link must start with https://`,true);f['soc_'+k].focus();return}social[k]=v}d.social=social;
  if(await w(()=>saveSettings(d),f))msg(f,'Saved.')});

/* team logos */
$('#aTeamList').addEventListener('change',async e=>{if(e.target.dataset.a!=='logo')return;const file=e.target.files[0],tr=e.target.closest('tr'),id=tr.dataset.id,t=team(id);if(!file)return;
  if(!assets){note('Uploading a logo needs Editor access to this site.');return}
  note('Uploading logo…');try{const a=await assets.upload(file);const old=t.logoId;await db.doc('teams/'+id).update({logoId:a.id});note('Logo added to '+t.name+'.');setTimeout(()=>note(''),2500);if(old){try{await assets.delete(old)}catch{}}}
  catch(err){note(err?.code==='unsupported_type'?err.message:'Could not upload the logo, please try again.')}});
$('#aTeamList').addEventListener('click',async e=>{const b=e.target.closest('[data-a=rmLogo]');if(!b)return;const id=b.closest('tr').dataset.id,t=team(id),old=t.logoId;
  if(await w(()=>db.doc('teams/'+id).update({logoId:''}))&&old){try{await assets.delete(old)}catch{}}});

/* text beside the logo admin */
function renderBrandAdmin(){if($('#brandBox').contains(document.activeElement))return;const b=S.settings.brand||{},mode=b.mode==='custom'?'custom':'season';
  $$('#brandBox [name=bmode]').forEach(r=>r.checked=r.value===mode);const auto=brandText({mode:'season'});$('#bPrevS').textContent=`(now: ${auto.l1}${auto.l2?' · '+auto.l2:''})`;
  $('#bL1').value=b.line1||'';$('#bL2').value=b.line2||'';$('#bCustom').classList.toggle('hide',mode!=='custom')}
$('#brandBox').addEventListener('change',e=>{if(e.target.name==='bmode')$('#bCustom').classList.toggle('hide',e.target.value!=='custom')});
$('#bSave').addEventListener('click',async()=>{const m=$('#bMsg'),mode=q('#brandBox [name=bmode]:checked')?.value||'season',brand={mode,line1:$('#bL1').value.trim(),line2:$('#bL2').value.trim()};
  if(mode==='custom'&&!brand.line1){m.style.color='var(--bad)';m.textContent='Add the first line, or choose the season name and dates.';return}
  try{await saveSettings({brand});S.settings={...S.settings,brand};m.style.color='';m.textContent='Saved.';renderPublic()}catch{m.style.color='var(--bad)';m.textContent='Could not save, please try again.'}});

/* admin password settings */
$('#pwSave').addEventListener('click',async()=>{const m=$('#pwMsg'),o=$('#pwOld').value,n=$('#pwNew').value;m.style.color='var(--bad)';
  if(n.length<8){m.textContent='Use at least 8 characters for the new password.';return}if(n!==$('#pwNew2').value){m.textContent="The new passwords don't match.";return}
  m.style.color='';m.textContent='Saving…';
  try{await PSL.changePassword(o,n);['#pwOld','#pwNew','#pwNew2'].forEach(s=>$(s).value='');m.textContent='Password changed. Other admins are signed out and will need the new one.'}
  catch(err){m.style.color='var(--bad)';m.textContent=err?.code==='wrong_password'?'The current password is not right.':'Could not change the password, please try again.'}});
$('#pwLock').addEventListener('click',async()=>{if(adminDirty()&&!confirm("You have changes that aren't saved. Sign out anyway?"))return;S.unlocked=false;await PSL.logout();location.reload()});

/* rules admin */
const RULES_TPL=`# 1. Purpose
These rules keep every game fair, safe and fun for all players, teams and volunteers.

# 2. Eligibility and registration
- Every player must be registered before playing in any game.
- A player may only be on one team's roster per division each season.
- Registration closes on the date announced by the league.

# 3. Fees and deposits
- Registration fee: ____
- Deposit to secure a spot: ____
- Refund policy: ____

# 4. Rosters
- Minimum players per team: ____
- Maximum players per team: ____
- Roster changes must be approved by a league admin.

# 5. Match format
- Regular-season matches are best of 3 sets to 25 points, win by 2; a deciding set goes to 15.
- Playoff format is announced before the playoffs begin.
- Each team gets ____ timeouts per set.

# 6. Game day
- Teams must be ready to play at the scheduled start time.
- A team that is not ready ____ minutes after the start time forfeits the match.
- Captains report final scores to the league admin.

# 7. Conduct
- Respect referees, opponents, teammates and the venue.
- Unsportsmanlike behaviour may lead to a warning, suspension or removal from the league.
- No alcohol or illegal substances at any venue.

# 8. Disputes
- Only team captains may raise a dispute, first with the referee and then with the league admin.
- The league's decision is final.

# 9. Changes to these rules
The league may update these rules. The latest version is always on this page.`;
$('#rulesBox').addEventListener('input',()=>{S.ruDirty=true});
$('#ruTpl').addEventListener('click',e=>{const t=$('#ruBody');if(t.value.trim()&&!e.target.dataset.armed){e.target.dataset.armed='1';e.target.textContent='This replaces the text below. Click again';setTimeout(()=>{delete e.target.dataset.armed;e.target.textContent='Fill in a starter template'},4000);return}
  t.value=RULES_TPL;S.ruDirty=true;delete e.target.dataset.armed;e.target.textContent='Fill in a starter template';$('#ruMsg').style.color='';$('#ruMsg').textContent='Template added. Fill in the blanks (____) and edit anything, then click Save rules.';t.focus()});
$('#ruSave').addEventListener('click',async()=>{const m=$('#ruMsg'),rules={title:$('#ruTitle').value.trim(),body:$('#ruBody').value.replace(/\s+$/,''),updated:today()};
  try{await saveSettings({rules});S.settings={...S.settings,rules};S.ruDirty=false;m.style.color='';m.textContent='Rules saved. They are live on the rules page.';renderPublic()}catch{m.style.color='var(--bad)';m.textContent='Could not save, please try again.'}});

$('#bkBtn').addEventListener('click',backupNow);

/* banner photo admin */
function renderHeroAdmin(){if(!S.heroDraft)S.heroDraft=heroCfg(S.settings.hero);const c=S.heroDraft,src=blob(c.imageId);
  $('#hPrev').innerHTML=src?`<img src="${src}" alt="Banner photo">`:'<span class="mute">No photo</span>';$('#hRemove').hidden=!src;
  if(document.activeElement!==$('#hDark'))$('#hDark').value=c.dark;$('#hDarkV').textContent=c.dark+'%';$('#hPos').value=c.pos;$('#hLogo').checked=c.logo}
const heroEdit=()=>{S.heroDirty=true;renderHeroAdmin();applyHero(S.heroDraft)};
$('#hDark').addEventListener('input',e=>{S.heroDraft.dark=+e.target.value;heroEdit()});
$('#hPos').addEventListener('change',e=>{S.heroDraft.pos=e.target.value;heroEdit()});
$('#hLogo').addEventListener('change',e=>{S.heroDraft.logo=e.target.checked;heroEdit()});
$('#hRemove').addEventListener('click',()=>{S.heroDraft.imageId='';heroEdit();$('#hMsg').textContent='Click Save banner to keep this.'});
$('#hFile').addEventListener('change',async e=>{const file=e.target.files[0],m=$('#hMsg');if(!file)return;if(!assets){m.textContent='Uploading needs Editor access to this site.';return}
  m.style.color='';m.textContent='Uploading…';try{const a=await assets.upload(file);S.heroDraft.imageId=a.id;heroEdit();m.textContent='Uploaded. Adjust it, then click Save banner.'}catch(err){m.style.color='var(--bad)';m.textContent=err?.code==='unsupported_type'?err.message:'Could not upload, please try again.'}e.target.value=''});
$('#hSave').addEventListener('click',async()=>{const m=$('#hMsg'),hero={...S.heroDraft},old=heroCfg(S.settings.hero).imageId;
  try{await saveSettings({hero});S.settings={...S.settings,hero};S.heroDirty=false;m.style.color='';m.textContent='Banner saved.';
    if(old&&old!==hero.imageId&&!S.photos.some(p=>p.assetId===old)){try{await assets.delete(old)}catch{}}}catch{m.style.color='var(--bad)';m.textContent='Could not save, please try again.'}});

/* news admin */
$('#fNews').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,title=f.title.value.trim();if(!title){msg(f,'Add a headline.',true);return}const files=[...f.img.files];
  msg(f,files.length?`Uploading ${files.length} photo${files.length===1?'':'s'}…`:'Posting…');const ok=await w(async()=>{const images=[];if(files.length&&!assets)throw{code:'invalid_argument'};for(const file of files)images.push((await assets.upload(file)).id);
    await db.doc('news/'+gid()).set({title,body:f.body.value.trim(),date:f.date.value||today(),images,imageId:images[0]||'',at:new Date().toISOString()})},f);
  if(ok){msg(f,'Posted. It is on the home page now.');f.title.value='';f.body.value='';f.img.value=''}});
$('#aNewsList').addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('details.med'))return;d.open?S.openM.add('n'+d.dataset.id):S.openM.delete('n'+d.dataset.id)},true);
$('#aNewsList').addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const det=b.closest('details'),id=det.dataset.id,n=S.news.find(x=>x.id===id),v=k=>det.querySelector(`[data-k=${k}]`).value;
  if(b.dataset.a==='nSave'){if(await w(()=>db.doc('news/'+id).update({title:v('title').trim()||n.title,date:v('date')||n.date,body:v('body').trim()}))){b.textContent='Saved';S.openM.delete('n'+id)}}
  if(b.dataset.a==='nRmImg'){const rm=b.dataset.img,images=newsImgs(n).filter(x=>x!==rm);if(await w(()=>db.doc('news/'+id).update({images,imageId:images[0]||''}))){try{await assets.delete(rm)}catch{}}}
  if(b.dataset.a==='nDel'){const olds=newsImgs(n);if(await w(()=>db.doc('news/'+id).delete())){for(const o of olds){try{await assets.delete(o)}catch{}}}}});
$('#aNewsList').addEventListener('change',async e=>{if(e.target.dataset.a!=='nImg')return;const files=[...e.target.files],id=e.target.closest('details').dataset.id,n=S.news.find(x=>x.id===id);if(!files.length)return;
  if(!assets){note('Adding photos needs Editor access to this site.');return}note(`Uploading ${files.length} photo${files.length===1?'':'s'}…`);
  try{const images=[...newsImgs(n)];for(const f of files)images.push((await assets.upload(f)).id);await db.doc('news/'+id).update({images,imageId:images[0]||''});note('');S.openM.add('n'+id)}catch(err){note(err?.code==='unsupported_type'?err.message:'Could not upload the photos, please try again.')}e.target.value=''});

/* bracket match editor */
function openBm(id){const m=S.matches.find(x=>x.id===id);if(!m)return;S.bmId=id;const tl=teamsOf(m.seasonId).map(tlabel),n=mbo(m);
  const slotSel=k=>{const f=m[k+'From'],src=f&&S.matches.find(x=>x.id===f.m),auto=f?`${f.r==='W'?'Winner':'Loser'} of #${src?.bracket?.no||'?'}`:'';
    return `<select data-k="${k}Id">${f?`<option value="__auto" ${m[k+'Lock']?'':'selected'}>Follow the bracket: ${esc(auto)}${!m[k+'Lock']&&team(m[k+'Id'])?' ('+esc(team(m[k+'Id']).name)+')':''}</option>`:''}<option value="" ${!f&&!m[k+'Id']?'selected':''}>To be decided</option>${tl.map(t=>`<option value="${esc(t.id)}" ${(m[k+'Lock']||!f)&&m[k+'Id']===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>`};
  $('#bmTitle').textContent=`Match #${m.bracket?.no||''} · ${m.round||'Playoffs'}`;
  const sets=getSets(m),wn=winsOf(sets);
  $('#bmEd').innerHTML=`<div class="grid"><label>Home${slotSel('home')}</label><label>Away${slotSel('away')}</label></div>
  <p class="mute" style="margin:-4px 0 0;font-size:14px">Pick a team only to fix a mistake. "Follow the bracket" fills the slot from the earlier match.</p>
  <div class="grid"><label>Date<input type="date" data-k="date" value="${esc(m.date)}"></label><label>Time<input type="time" data-k="time" value="${esc(m.time)}"></label><label>Court<input data-k="court" value="${esc(m.court)}"></label><label>Location<input data-k="location" value="${esc(m.location)}"></label><label>Round name<input data-k="round" value="${esc(m.round)}"></label><label>Format<select data-k="bestOf">${fmtOpts(fmtVal(m))}</select></label><label>Status<select data-k="status"><option value="scheduled">Scheduled</option><option value="final" ${m.status==='final'?'selected':''}>Final</option>${m.bracket?.reset?`<option value="skip" ${m.status==='skip'?'selected':''}>Not needed</option>`:''}</select></label></div>
  <div><b style="font-size:14px">Points per set (home – away)</b><div class="sets" style="margin-top:6px">${setInputs(n,sets)}</div></div>
  <p style="margin:0">Sets won: <b class="sw">${wn.h} – ${wn.a}</b> <span class="mute swn"></span></p>
  <p class="bmwarn" id="bmWarn" role="status"></p>
  <div class="row-actions"><button type="button" data-a="bmSave">Save changes</button><button class="ghost" type="button" data-a="bmClear">Clear result</button><button class="ghost" type="button" data-a="bmClose">Cancel</button></div>`;
  $('#bmEdit').classList.remove('hide');$('#bmEd select').focus()}
const closeBm=()=>{$('#bmEdit').classList.add('hide');S.bmId=null};
function laterFinals(m){const out=[],seen=new Set(),walk=id=>S.matches.filter(x=>x.bracket?.bid===m.bracket.bid&&(x.homeFrom?.m===id||x.awayFrom?.m===id||x.bracket.gf===id)).forEach(x=>{if(seen.has(x.id))return;seen.add(x.id);if(x.status==='final')out.push(x);walk(x.id)});walk(m.id);return out.sort((a,b)=>a.bracket.no-b.bracket.no)}
$('#bmEd').addEventListener('input',e=>{if(e.target.dataset.s!=null)refreshWins($('#bmEd'))});
$('#bmEd').addEventListener('change',e=>{if(e.target.dataset.k!=='bestOf')return;const ed=$('#bmEd'),sets=readSets(ed);ed.querySelector('.sets').innerHTML=setInputs(parseFmt(e.target.value).bestOf,sets);refreshWins(ed)});
$('#bmEdit').addEventListener('click',async e=>{if(e.target.id==='bmEdit'){closeBm();return}const b=e.target.closest('button[data-a]');if(!b)return;const m=S.matches.find(x=>x.id===S.bmId);if(!m)return;const ed=$('#bmEd'),v=k=>ed.querySelector(`[data-k=${k}]`).value;
  if(b.dataset.a==='bmClose'){closeBm();return}
  let d;
  if(b.dataset.a==='bmClear')d={status:m.bracket?.reset?'scheduled':'scheduled',sets:[],setScores:'',homeSets:'',awaySets:''};
  else{const sets=readSets(ed),wn=winsOf(sets),st=v('status');if(st==='final'&&(!sets.length||wn.h===wn.a)){$('#bmWarn').textContent='A final score needs a winner. Check the set points.';return}
    d={date:v('date'),time:v('time'),court:v('court').trim(),location:v('location').trim(),round:v('round').trim(),...parseFmt(v('bestOf')),sets,setScores:sets.map(s=>s.h+'-'+s.a).join(', '),homeSets:sets.length?wn.h:'',awaySets:sets.length?wn.a:'',status:st};
    for(const k of['home','away']){const sel=v(k+'Id');if(sel==='__auto'){d[k+'Lock']=false}else{d[k+'Id']=sel;if(m[k+'From'])d[k+'Lock']=true}}
    if(d.homeId&&d.homeId===d.awayId&&d.homeId!==''){$('#bmWarn').textContent='Pick two different teams.';return}}
  const before=winner(m),later=laterFinals(m);b.disabled=true;
  const ok=await w(async()=>{await db.doc('matches/'+m.id).update(d);Object.assign(m,d);await advance(m.bracket.bid)});b.disabled=false;
  if(ok){const changed=winner(m)!==before&&later.length;closeBm();note(changed?`Saved. The winner changed, so check the results already entered for match ${later.map(x=>'#'+x.bracket.no).join(', ')}: their teams have been updated.`:'Bracket updated.');setTimeout(()=>note(''),changed?9000:2500);renderAll()}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&S.bmId)closeBm()});

/* excel import */
let XLSXlib=null;
function loadXLSX(){return XLSXlib?Promise.resolve(XLSXlib):new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=()=>{XLSXlib=window.XLSX;XLSXlib?ok(XLSXlib):no()};s.onerror=no;document.head.appendChild(s)})}
const normKey=k=>String(k).toLowerCase().replace(/[^a-z0-9]/g,'');
const COLS={date:['date','day','gamedate','matchdate'],time:['time','start','starttime','gametime'],home:['home','hometeam','team1','teama','host'],away:['away','awayteam','team2','teamb','visitor','visitors','guest'],court:['court','courtno','courtnumber'],location:['location','venue','gym','place','site'],round:['round','week','stage','matchday'],division:['division','div','league','group','pool'],format:['format','bestof','sets'],setScores:['setscores','score','scores','result','setpoints'],homeSets:['homesets','homescore','sets1','team1sets'],awaySets:['awaysets','awayscore','sets2','team2sets']};
function xlDate(v){if(v===''||v==null)return'';if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
  const s=String(v).trim();let m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);if(m)return m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
  m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);if(m){let a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;const[mo,da]=a>12?[b,a]:[a,b];if(mo>12||da>31)return'';return y+'-'+pad(mo)+'-'+pad(da)}
  const t=Date.parse(s);if(!isNaN(t)){const d=new Date(t);return ymd(d)}return''}
function xlTime(v){if(v===''||v==null)return'';if(typeof v==='number'){const mins=Math.round((v%1)*1440);return hm(mins)}
  const m=String(v).trim().match(/(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i);if(!m)return'';let hh=+m[1];const mm=+(m[2]||0),ap=(m[3]||'').toLowerCase();if(ap.startsWith('p')&&hh<12)hh+=12;if(ap.startsWith('a')&&hh===12)hh=0;return hh<24&&mm<60?hm(hh*60+mm):''}
function parseRows(rows){const sid=S.aSid,ts=teamsOf(sid),byN=Object.fromEntries(ts.map(t=>[t.name.trim().toLowerCase(),t])),ds=divsOf(sid);
  return rows.map((raw,i)=>{const r={};for(const[k,v]of Object.entries(raw)){const nk=normKey(k);for(const[f,al]of Object.entries(COLS))if(al.includes(nk)&&!(f in r))r[f]=v}
    const o={line:i+2,date:xlDate(r.date),time:xlTime(r.time)||xlTime(r.date)||'',home:String(r.home??'').trim(),away:String(r.away??'').trim(),court:String(r.court??'').trim(),location:String(r.location??'').trim(),round:String(r.round??'').trim(),divName:String(r.division??'').trim(),problems:[]};
    if(o.time==='00:00'&&r.time==null)o.time='';
    o.bestOf=String(r.format??'').match(/5/)?5:String(r.format??'').match(/3/)?3:bo(sid);
    o.div=ds.find(d=>d.name.toLowerCase()===o.divName.toLowerCase())?.id||'';
    const sets=String(r.setScores??'').split(/[,;]/).map(s=>s.trim()).filter(Boolean).map(s=>{const[x,y]=s.split(/[-:–]/).map(z=>z.trim());return{h:x===''||isNaN(+x)?'':+x,a:y===''||isNaN(+y)?'':+y}}).filter(s=>s.h!==''&&s.a!=='');
    if(sets.length){const wn=winsOf(sets);o.sets=sets;o.hs=wn.h;o.as=wn.a}else if(r.homeSets!==''&&r.homeSets!=null&&r.awaySets!==''&&r.awaySets!=null&&!isNaN(+r.homeSets)&&!isNaN(+r.awaySets)){o.sets=[];o.hs=+r.homeSets;o.as=+r.awaySets}
    if(!o.date)o.problems.push('date missing or not understood');if(!o.home)o.problems.push('home team missing');if(!o.away)o.problems.push('away team missing');
    if(o.home&&o.away&&o.home.toLowerCase()===o.away.toLowerCase())o.problems.push('a team cannot play itself');
    if(o.divName&&!o.div)o.problems.push(`no division called "${o.divName}"`);
    o.homeT=byN[o.home.toLowerCase()];o.awayT=byN[o.away.toLowerCase()];return o}).filter(o=>o.date||o.home||o.away)}
function renderImport(){const rows=S.imp||[],box=$('#impPrev'),addNew=$('#impNew').checked;if(!rows.length){box.innerHTML='';$('#impGo').hidden=true;return}
  const newT=new Set();rows.forEach(o=>{if(!o.homeT&&o.home)newT.add(o.home);if(!o.awayT&&o.away)newT.add(o.away)});
  const blocked=o=>o.problems.length||(!addNew&&(!o.homeT||!o.awayT)),good=rows.filter(o=>!blocked(o)).length;
  box.innerHTML=`<p style="margin:0 0 8px"><b>${good}</b> of ${rows.length} games ready to import${newT.size?` · ${addNew?'new teams to add':'teams not found'}: <span class="new">${[...newT].map(esc).join(', ')}</span>`:''}</p>
  <div class="scroll" style="max-height:360px;overflow-y:auto"><table class="imp"><thead><tr><th>Row</th><th>Date</th><th>Time</th><th>Home</th><th>Away</th><th>Court</th><th>Location</th><th>Round</th><th>Division</th><th>Score</th><th>Check</th></tr></thead><tbody>${rows.map(o=>`<tr><td>${o.line}</td><td>${esc(o.date?fdate(o.date):'')}</td><td>${esc(o.time?ftime(o.time):'')}</td><td>${esc(o.home)}${o.homeT||!o.home?'':' <span class="new">(new)</span>'}</td><td>${esc(o.away)}${o.awayT||!o.away?'':' <span class="new">(new)</span>'}</td><td>${esc(o.court)}</td><td>${esc(o.location||S.settings.venue||'')}</td><td>${esc(o.round)}</td><td>${esc(o.divName)}</td><td>${o.hs!=null?esc(o.hs+'–'+o.as):''}</td><td>${o.problems.length?`<span class="bad">${esc(o.problems.join('; '))}</span>`:blocked(o)?'<span class="bad">team not in this season</span>':'<span class="ok">Ready</span>'}</td></tr>`).join('')}</tbody></table></div>`;
  $('#impGo').hidden=!good;$('#impGo').textContent=`Import ${good} game${good===1?'':'s'}`}
$('#impFile').addEventListener('change',async e=>{const file=e.target.files[0],m=$('#impMsg');m.style.color='';S.imp=[];renderImport();if(!file)return;if(!S.aSid){m.textContent='Create a season first.';return}
  m.textContent='Reading the file…';try{const X=await loadXLSX(),wb=X.read(await file.arrayBuffer(),{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]],rows=X.utils.sheet_to_json(ws,{defval:'',raw:true});
    S.imp=parseRows(rows.slice(0,1000));m.textContent=S.imp.length?`Read ${S.imp.length} rows from "${wb.SheetNames[0]}". Check them below, then import.`:'No games found. Make sure the first row has headings like Date, Home and Away.';renderImport()}
  catch(err){console.error(err);m.style.color='var(--bad)';m.textContent='That file could not be read. Save it as .xlsx or .csv and try again.'}});
$('#impNew').addEventListener('change',renderImport);
$('#impGo').addEventListener('click',async()=>{const sid=S.aSid,addNew=$('#impNew').checked,m=$('#impMsg'),rows=(S.imp||[]).filter(o=>!o.problems.length&&(addNew||(o.homeT&&o.awayT)));if(!rows.length)return;
  $('#impGo').disabled=true;m.style.color='';let made=0;const pal=['#e0b028','#ffffff','#b08d2c','#8c8c8c','#f5d061','#c0c0c0'],created={};
  const ok=await w(async()=>{const get=async(name,div)=>{const key=name.toLowerCase(),ex=teamsOf(sid).find(t=>t.name.trim().toLowerCase()===key)||created[key];if(ex)return ex.id;const id=gid();
      await db.doc('teams/'+id).set({seasonId:sid,name,divisionId:div,color:pal[Object.keys(created).length%pal.length],max:'',players:[]});created[key]={id};return id};
    for(const o of rows){m.textContent=`Importing ${made+1} of ${rows.length}…`;const hId=o.homeT?.id||await get(o.home,o.div),aId=o.awayT?.id||await get(o.away,o.div),fin=o.hs!=null&&o.hs!==o.as;
      await db.doc('matches/'+gid()).set({seasonId:sid,divisionId:o.div||team(hId)?.divisionId||'',date:o.date,time:o.time,court:o.court,location:o.location||S.settings.venue||'',round:o.round,homeId:hId,awayId:aId,bestOf:o.bestOf,
        sets:o.sets||[],setScores:(o.sets||[]).map(s=>s.h+'-'+s.a).join(', '),homeSets:o.hs??'',awaySets:o.as??'',status:fin?'final':'scheduled'});made++}});
  $('#impGo').disabled=false;if(ok){m.textContent=`Imported ${made} games${Object.keys(created).length?` and added ${Object.keys(created).length} new teams`:''}.`;S.imp=[];$('#impFile').value='';renderImport()}});
$('#impTpl').addEventListener('click',async e=>{const rows=[['Date','Time','Home','Away','Court','Location','Round','Division','Format','Set scores'],[ymd(new Date()),'6:30 PM','Team A','Team B','1',S.settings.venue||'Main gym','Week 1','','3',''],[ymd(new Date()),'7:30 PM','Team C','Team D','2',S.settings.venue||'Main gym','Week 1','','3','25-21, 22-25, 15-12']];
  try{await navigator.clipboard.writeText(rows.map(r=>r.join('\t')).join('\n'));e.target.textContent='Copied. Paste into Excel'}catch{e.target.textContent='Copy blocked'}setTimeout(()=>e.target.textContent='Copy example rows',2500)});

/* navigation editor */
$('#navList').addEventListener('input',e=>{const tr=e.target.closest('tr');if(!tr)return;S.navDirty=true;const n=S.navDraft[+tr.dataset.i];if(e.target.dataset.n==='label')n.label=e.target.value;if(e.target.dataset.n==='on'){n.on=e.target.checked;renderNavEditor()}});
$('#navList').addEventListener('click',e=>{const b=e.target.closest('button[data-n]');if(!b)return;const i=+b.closest('tr').dataset.i,j=b.dataset.n==='up'?i-1:i+1,d=S.navDraft;[d[i],d[j]]=[d[j],d[i]];S.navDirty=true;renderNavEditor();$(`#navList tr[data-i="${j}"] [data-n="${b.dataset.n}"]`)?.focus()});
$('#navSave').addEventListener('click',async()=>{const nav=S.navDraft.map(n=>({id:n.id,label:String(n.label).trim().slice(0,30),on:n.id==='home'||!!n.on})),m=$('#navMsg');
  try{await saveSettings({nav});S.settings={...S.settings,nav};S.navDirty=false;renderNav();renderNavEditor();m.style.color='';m.textContent='Navigation saved. The menu has been updated.'}catch{m.style.color='var(--bad)';m.textContent='Could not save, please try again.'}});
$('#navReset').addEventListener('click',()=>{S.navDraft=navItems([]);S.navDirty=true;renderNavEditor();$('#navMsg').textContent='Default menu restored. Click Save navigation to keep it.'});

/* team codes: admins make one per team; players need it to join that team's roster */
const CODECH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>CODECH[x%CODECH.length]).join('');
const codeOf=tid=>(S.teamcodes||[]).find(x=>x.id===tid)?.code||'';
async function setTeamCode(tid){const t=team(tid),code=genCode(),salt=newSalt(),iter=60000,hash=await hashPw(code,salt,iter);
  await db.doc('teamcodes/'+tid).set({code,seasonId:t?.seasonId||S.aSid,at:new Date().toISOString()});await db.doc('teams/'+tid).update({codeSalt:salt,codeHash:hash,codeIter:iter});
  const i=S.teamcodes.findIndex(x=>x.id===tid);if(i<0)S.teamcodes.push({id:tid,code});else S.teamcodes[i]={...S.teamcodes[i],code};if(t){t.codeSalt=salt;t.codeHash=hash;t.codeIter=iter}return code}
async function clearJoin(uid,sid){const j=(S.joins||[]).find(x=>x.id===uid);if(!j?.seasons?.[sid])return;const seasons={...j.seasons};delete seasons[sid];await db.doc('joins/'+uid).set({seasons});j.seasons=seasons}
const codeCell=t=>{const c=codeOf(t.id);return c?`<div class="codecell"><code>${esc(c)}</code><button class="ghost sm" type="button" data-a="cCopy" data-code="${esc(c)}">Copy</button><button class="ghost sm" type="button" data-a="cNew" data-tid="${esc(t.id)}" data-confirm>New code</button></div>`:`<button class="sm" type="button" data-a="cNew" data-tid="${esc(t.id)}">Make code</button>`};
document.addEventListener('click',async e=>{const b=e.target.closest('#adminView button[data-a=cCopy],#adminView button[data-a=cNew],#adminView button[data-a=cAll]');if(!b)return;
  if(b.dataset.a==='cCopy'){try{await navigator.clipboard.writeText(b.dataset.code);b.textContent='Copied'}catch{b.textContent='Copy blocked'}setTimeout(()=>b.textContent='Copy',1800);return}
  if(b.dataset.a==='cNew'){const had=!!codeOf(b.dataset.tid);if(await w(()=>setTeamCode(b.dataset.tid))){note(had?'New code made. The old code no longer works for new sign-ups.':'Code made.');setTimeout(()=>note(''),3000);renderAdmin()}return}
  if(b.dataset.a==='cAll'){const todo=teamsOf(S.aSid).filter(t=>!codeOf(t.id));b.disabled=true;if(await w(async()=>{for(const t of todo)await setTeamCode(t.id)})){note(`Made codes for ${todo.length} team${todo.length===1?'':'s'}.`);setTimeout(()=>note(''),3000)}b.disabled=false;renderAdmin()}});

/* download everything to Excel */
function exportRows(sid){const sn=season(sid)?.name||'',dv=id=>divName(sid,id),tn=id=>team(id)?.name||'',dt=s=>s?new Date(s).toLocaleDateString():'';
  const players=S.regs.filter(r=>r.entries?.[sid]).map(r=>{const e=r.entries[sid],d=decision(r.id+'__'+sid),j=(S.joins||[]).find(x=>x.id===r.id)?.seasons?.[sid],tid=d?.teamId??j?.teamId??e.teamId??'',st=d?.status||(j?'on roster (code)':'pending');
    return{Season:sn,Name:r.name||'',Email:r.email||'',Phone:r.phone||'',Position:r.position||'',Skill:r.skill||'',Division:dv(team(tid)?.divisionId||e.divisionId),Status:st,Team:tn(tid)||(tid?'':'Any team'),'Code used':e.code||'','Signed up':dt(e.at),Notes:e.notes||'','Added by admin':r.manual?'Yes':''}});
  const teamRegs=S.regs.filter(r=>r.teamEntries?.[sid]).map(r=>{const e=r.teamEntries[sid];return{Season:sn,Team:e.teamName||'',Captain:e.captain||'',Email:e.email||'',Phone:e.phone||'',Division:dv(e.divisionId),Players:(e.roster||[]).length,Roster:(e.roster||[]).map(p=>p.name+(p.position?' ('+p.position+')':'')).join('; '),Status:statusOf(r.id+'__'+sid+'__team'),'Signed up':dt(e.at),Notes:e.notes||''}});
  const fas=(S.freeagents||[]).filter(x=>x.seasons?.[sid]).map(x=>{const e=x.seasons[sid],p=S.regs.find(r=>r.id===x.id)?.faEntries?.[sid]||{};return{Season:sn,Name:e.name||'',Email:p.email||e.email||'',Phone:p.phone||'',Position:e.position||'',Skill:e.skill||'',Experience:e.years||'',Division:dv(e.divisionId),About:e.about||'','Email shown publicly':e.showEmail?'Yes':'No',Status:e.signedTeamId?'On '+tn(e.signedTeamId):'Listed',Listed:dt(e.at),Notes:p.notes||''}});
  const rosters=teamsOf(sid).flatMap(t=>rosterSort(rosterOf(t)).map(p=>({Season:sn,Division:dv(t.divisionId),Team:t.name,'No.':p.num||'',Player:p.name||'',Position:p.position||'','Added by':p.joined?'Joined with team code':p.reg?'Player registration':String(p.id||'').startsWith('fa')?'Free agent':'Admin or captain'})));
  const codes=teamsOf(sid).map(t=>({Season:sn,Team:t.name,Division:dv(t.divisionId),Code:codeOf(t.id),'Players on roster':rosterOf(t).length}));
  return{players,teamRegs,fas,rosters,codes}}
$('#dlBtn').addEventListener('click',async()=>{const m=$('#dlMsg'),b=$('#dlBtn');m.style.color='';
  const dl=await claude.use('downloads');if(!dl){m.style.color='var(--bad)';m.textContent='Downloading files is not available in this view. Open the site in a browser on a computer.';return}
  b.disabled=true;m.textContent='Building the workbook…';
  try{const X=await loadXLSX(),sids=$('#dlScope').value==='all'?sortedSeasons().map(s=>s.id):[S.aSid].filter(Boolean),all={players:[],teamRegs:[],fas:[],rosters:[],codes:[]};
    sids.forEach(sid=>{const r=exportRows(sid);for(const k in all)all[k].push(...r[k])});
    const wb=X.utils.book_new(),add=(rows,name,empty)=>{const ws=rows.length?X.utils.json_to_sheet(rows):X.utils.aoa_to_sheet([[empty]]);if(rows.length){const keys=Object.keys(rows[0]);ws['!cols']=keys.map(k=>({wch:Math.min(60,Math.max(k.length,...rows.map(r=>String(r[k]??'').length))+2)}));ws['!autofilter']={ref:ws['!ref']}}X.utils.book_append_sheet(wb,ws,name)};
    add(all.players,'Players','No player registrations');add(all.teamRegs,'Team registrations','No team registrations');add(all.fas,'Free agents','No free agents');add(all.rosters,'Rosters','No players on rosters');add(all.codes,'Team codes','No teams');
    const buf=X.write(wb,{type:'array',bookType:'xlsx'}),label=($('#dlScope').value==='all'?'All seasons':(season(S.aSid)?.name||'Season')).replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Registrations';
    m.textContent='Choose where to save it…';await dl.save({filename:`Registrations ${label} ${today()}.xlsx`,data:buf});
    m.textContent=`Downloaded: ${all.players.length} players, ${all.teamRegs.length} team registrations, ${all.fas.length} free agents, ${all.rosters.length} roster spots.`}
  catch(err){m.style.color='var(--bad)';m.textContent=err?.code==='declined'?'Download cancelled.':err?.code==='rate_limited'?'A download is already waiting for you to confirm.':err?.code==='host_unavailable'?'This app cannot save files. Open the site in a browser on a computer.':'Could not build the file. Please try again.'}
  b.disabled=false});

/* partners admin: logos get a plain white background removed, then show in white */
async function prepLogo(file){if(file.type==='image/svg+xml')return file;
  const bmp=await createImageBitmap(file),sc=Math.min(1,800/Math.max(bmp.width,bmp.height)),w=Math.max(1,Math.round(bmp.width*sc)),hh=Math.max(1,Math.round(bmp.height*sc));
  const cv=document.createElement('canvas');cv.width=w;cv.height=hh;const cx=cv.getContext('2d');cx.drawImage(bmp,0,0,w,hh);const im=cx.getImageData(0,0,w,hh),d=im.data;
  const light=p=>d[p*4+3]>0&&d[p*4]>230&&d[p*4+1]>230&&d[p*4+2]>230,seen=new Uint8Array(w*hh),q=[],push=(x,y)=>{const p=y*w+x;if(seen[p])return;seen[p]=1;if(light(p))q.push(p)};
  for(let x=0;x<w;x++){push(x,0);push(x,hh-1)}for(let y=0;y<hh;y++){push(0,y);push(w-1,y)}
  while(q.length){const p=q.pop();d[p*4+3]=0;const x=p%w,y=(p-x)/w;if(x>0)push(x-1,y);if(x<w-1)push(x+1,y);if(y>0)push(x,y-1);if(y<hh-1)push(x,y+1)}
  cx.putImageData(im,0,0);return await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('png')),'image/png'))}
$('#fPartner').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,file=f.logo.files[0],name=f.name.value.trim(),url=f.url.value.trim();
  if(!name||!file){msg(f,'Add a name and a logo.',true);return}if(url&&!safeUrl(url)){msg(f,'The website must start with https://',true);return}if(!assets){msg(f,'Uploading needs Editor access to this site.',true);return}
  msg(f,'Uploading…');const ok=await w(async()=>{const a=await assets.upload(await prepLogo(file));const order=Math.max(0,...(S.partners||[]).map(p=>p.order??0))+1;await db.doc('partners/'+gid()).set({name,url,assetId:a.id,order,at:new Date().toISOString()})},f);
  if(ok){msg(f,'Partner added. Their logo now shows in the footer and beside the schedule.');f.reset()}});
$('#aPartnerList').addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const tr=b.closest('tr'),id=tr.dataset.id,ps=partnersSorted(),i=ps.findIndex(p=>p.id===id),p=ps[i];if(!p)return;
  if(b.dataset.a==='pSave'){const name=tr.querySelector('[data-k=name]').value.trim()||p.name,url=tr.querySelector('[data-k=url]').value.trim();if(url&&!safeUrl(url)){note('The website must start with https://');return}if(await w(()=>db.doc('partners/'+id).update({name,url})))b.textContent='Saved'}
  if(b.dataset.a==='pUp'||b.dataset.a==='pDown'){const j=b.dataset.a==='pUp'?i-1:i+1,o=ps[j];if(!o)return;const arr=[...ps];[arr[i],arr[j]]=[arr[j],arr[i]];await w(async()=>{for(let k=0;k<arr.length;k++)if((arr[k].order??-1)!==k)await db.doc('partners/'+arr[k].id).update({order:k})})}
  if(b.dataset.a==='pDel'){if(await w(()=>db.doc('partners/'+id).delete())){try{await assets.delete(p.assetId)}catch{}}}});

/* free agents admin */
async function setFA(uid,sid,patch){const fa=(S.freeagents||[]).find(x=>x.id===uid);if(!fa)return;const seasons={...fa.seasons};if(patch===null)delete seasons[sid];else seasons[sid]={...seasons[sid],...patch};await db.doc('freeagents/'+uid).set({seasons});fa.seasons=seasons}
$('#aFAList').addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const tr=b.closest('tr'),uid=tr.dataset.id,sid=S.aSid,fa=(S.freeagents||[]).find(x=>x.id===uid),x=fa?.seasons?.[sid];if(!x)return;
  if(b.dataset.a==='faAdd'){const tid=tr.querySelector('[data-k=fat]').value,t=team(tid);if(!t){note('Choose a team first.');return}
    if(await w(async()=>{const base=baseOf(t).filter(p=>p.id!=='fa'+uid);await saveBase(t,[...base,{id:'fa'+uid,num:'',name:x.name,position:x.position||''}]);await setFA(uid,sid,{signedTeamId:tid})})){note(`${x.name} added to ${t.name}.`);setTimeout(()=>note(''),3000)}}
  if(b.dataset.a==='faBack'){const t=team(x.signedTeamId);await w(async()=>{if(t)await saveBase(t,baseOf(t).filter(p=>p.id!=='fa'+uid));await setFA(uid,sid,{signedTeamId:''})})}
  if(b.dataset.a==='faDel')await w(()=>setFA(uid,sid,null));
  renderAll()});

/* roster editor */
$('#rTeam').addEventListener('change',e=>{S.rTeam=e.target.value;renderRosterEditor()});
$('#aTeamList').addEventListener('click',e=>{const b=e.target.closest('[data-a=editRoster]');if(!b)return;S.rTeam=b.closest('tr').dataset.id;$('#rTeam').value=S.rTeam;renderRosterEditor();$('#rosterBox').scrollIntoView({behavior:'smooth',block:'start'})});
async function saveBase(t,base){base=base.map(p=>({id:/^b\d+$/.test(p.id)?'p'+gid():p.id,num:p.num,name:p.name,position:p.position}));await db.doc('teams/'+t.id).update({basePlayers:base});t.basePlayers=base;await syncTeam(t.id,t.seasonId)}
$('#fPlayer').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,t=team(S.rTeam);if(!t)return;const name=f.name.value.trim();if(!name){msg(f,"Add the player's name.",true);return}
  if(await w(()=>saveBase(t,[...baseOf(t),{id:'p'+gid(),num:f.num.value.trim(),name,position:f.position.value}]),f)){msg(f,name+' added to '+t.name+'.');f.name.value='';f.num.value='';f.name.focus();renderRosterEditor()}});
$('#rList').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const tr=b.closest('tr'),pid=tr.dataset.pid,src=tr.dataset.src,t=team(S.rTeam),num=tr.querySelector('[data-k=num]').value.trim();
  if(src==='base'){const base=baseOf(t);
    if(b.dataset.a==='pSave'){const p=base.find(x=>x.id===pid);p.num=num;p.name=tr.querySelector('[data-k=name]').value.trim()||p.name;p.position=tr.querySelector('[data-k=position]').value;if(await w(()=>saveBase(t,base)))b.textContent='Saved'}
    if(b.dataset.a==='pDel')await w(()=>saveBase(t,base.filter(x=>x.id!==pid)))}
  else if(src==='join'){const did=pid+'__'+t.seasonId,now=new Date().toISOString();
    const dd=b.dataset.a==='pSave'?{regId:pid,seasonId:t.seasonId,status:'approved',teamId:t.id,num,at:now}:{regId:pid,seasonId:t.seasonId,status:'removed',teamId:'',at:now};
    if(!S.regs.some(r=>r.id===pid&&r.entries?.[t.seasonId])&&b.dataset.a==='pSave'){note("This player's sign-up details are missing, so the number can't be saved. They are still on the roster.");return}
    if(await w(async()=>{await db.doc('decisions/'+did).set(dd);setLocalDecision(did,dd);if(b.dataset.a==='pDel')await clearJoin(pid,t.seasonId);await syncTeam(t.id,t.seasonId)})&&b.dataset.a==='pSave')b.textContent='Saved'}
  else{const did=pid+'__'+t.seasonId,d=decision(did);if(!d){note("This player's registration could not be found. Try Rebuild rosters.");return}
    const upd=b.dataset.a==='pSave'?{num}:{status:'removed'};
    if(await w(async()=>{await db.doc('decisions/'+did).update(upd);setLocalDecision(did,{...d,...upd});await syncTeam(t.id,t.seasonId)})&&b.dataset.a==='pSave')b.textContent='Saved'}
  setTimeout(renderRosterEditor,0)});

/* after any admin row action has read its inputs, let that list redraw again */
document.addEventListener('click',e=>{const b=e.target.closest('#adminView button[data-a]');if(!b)return;const r=b.closest('[data-edited]');if(r)clearEdit(r)});


/* admin code is ready: draw the admin page */
renderAll();route();


/* ---------- ADDED: add and edit free agents and team registrations ----------
   Adds the "Add a free agent" and "Add a team registration" forms, and an Edit button
   on every free agent and team registration row. Nothing above is changed. */
{
  const SKILLS=['Beginner','Intermediate','Advanced'];
  const optsOf=(list,sel)=>{const l=sel&&!list.includes(sel)?[sel,...list]:list;return l.map(x=>`<option ${x===sel?'selected':''}>${esc(x)}</option>`).join('')};
  const okEmail=v=>!v||/^\S+@\S+\.\S+$/.test(v);
  const rosterText=r=>(r||[]).map(p=>p.name+(p.position?', '+p.position:'')).join('\n');
  // read a regs record fresh from the server, so nothing in it is lost when we save
  async function freshReg(id){try{const s=await db.doc('regs/'+id).get();return s.exists?s.data():null}catch{return null}}
  S.xEdit=null; // which row has its editor open: {kind:'fa'|'tr', id}

  /* ---- add a free agent ---- */
  q('#fFAAdd')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,sid=S.aSid;if(!sid){msg(f,'Create a season first.',true);return}
    const name=f.name.value.trim(),email=f.email.value.trim(),phone=f.phone.value.trim();
    if(!name){msg(f,"Add the player's name.",true);return}if(!okEmail(email)){msg(f,'That email address does not look right.',true);return}
    if(f.showEmail.checked&&!email){msg(f,'Add an email to show it publicly, or untick that box.',true);return}
    const id='m'+gid(),now=new Date().toISOString();
    const pub={name,position:f.position.value,skill:f.skill.value,divisionId:multi(sid)?f.divisionId.value:'',years:f.years.value.trim(),about:f.about.value.trim().slice(0,400),showEmail:f.showEmail.checked,email:f.showEmail.checked?email:'',at:now,signedTeamId:''};
    const ok=await w(async()=>{
      await db.doc('regs/'+id).set({name,email,phone,manual:true,updatedAt:now,faEntries:{[sid]:{email,phone,notes:f.notes.value.trim(),at:now}}});
      await db.doc('freeagents/'+id).set({seasons:{[sid]:pub}});
      S.freeagents.push({id,seasons:{[sid]:pub}});S.regs.push({id,name,email,phone,manual:true,faEntries:{[sid]:{email,phone,notes:f.notes.value.trim(),at:now}}});
    },f);
    if(ok){msg(f,name+' added. They are on the public Free agents page now.');['name','email','phone','years','about','notes'].forEach(k=>f[k].value='');f.showEmail.checked=false;delete f.dataset.dirty;renderAll()}});

  /* ---- add a team registration ---- */
  q('#fTRAdd')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,sid=S.aSid;if(!sid){msg(f,'Create a season first.',true);return}
    const teamName=f.teamName.value.trim().slice(0,60),captain=f.captain.value.trim(),email=f.email.value.trim(),phone=f.phone.value.trim();
    if(!teamName||!captain){msg(f,'Add the team name and captain.',true);return}if(!okEmail(email)){msg(f,'That email address does not look right.',true);return}
    const id='m'+gid(),now=new Date().toISOString(),div=multi(sid)?f.divisionId.value:'';
    const te={teamName,divisionId:div,color:f.color.value,captain,email,phone,roster:parseRoster(f.roster.value),notes:f.notes.value.trim(),at:now};
    const approve=f.approve.checked;
    const ok=await w(async()=>{
      await db.doc('regs/'+id).set({name:captain,email,phone,manual:true,updatedAt:now,teamEntries:{[sid]:te}});
      S.regs.push({id,name:captain,email,phone,manual:true,teamEntries:{[sid]:te}});
      if(approve){ // same steps as the "Approve and add team" button
        const base=te.roster.map(p=>({id:'p'+gid(),num:'',name:p.name,position:p.position||''})),tid=gid();
        await db.doc('teams/'+tid).set({seasonId:sid,name:teamName,divisionId:div,color:te.color,max:'',captain,captainRegId:id,basePlayers:base,players:base});
        S.teams.push({id:tid,seasonId:sid,name:teamName,basePlayers:base,players:base});await setTeamCode(tid);
        const did=id+'__'+sid+'__team',dd={regId:id,seasonId:sid,kind:'team',status:'approved',teamId:tid,at:now};
        await db.doc('decisions/'+did).set(dd);setLocalDecision(did,dd);await syncTeam(tid,sid)}
    },f);
    if(ok){msg(f,approve?teamName+' added and approved. It is on the Teams page now.':teamName+' added. Approve it in the list above when ready.');['teamName','captain','email','phone','roster','notes'].forEach(k=>f[k].value='');f.approve.checked=false;delete f.dataset.dirty;renderAll()}});

  /* ---- editors ---- */
  function faEditor(id){const sid=S.aSid,x=(S.freeagents||[]).find(a=>a.id===id)?.seasons?.[sid];if(!x)return'';const p=S.regs.find(r=>r.id===id)?.faEntries?.[sid]||{},ds=divsOf(sid);
    return `<tr class="xed" data-xfor="${esc(id)}"><td colspan="8"><h4 style="margin:4px 0 10px">Edit ${esc(x.name)}</h4><div class="grid">
      <label>Full name<input data-x="name" value="${esc(x.name)}" maxlength="60"></label><label>Email<input data-x="email" type="email" value="${esc(p.email||x.email||'')}"></label><label>Phone<input data-x="phone" value="${esc(p.phone||'')}"></label>
      <label>Position<select data-x="position">${optsOf(POS,x.position||'Any')}</select></label><label>Skill<select data-x="skill">${optsOf(SKILLS,x.skill||'')}</select></label><label>Years playing<input data-x="years" value="${esc(x.years||'')}" maxlength="20"></label>
      ${ds.length?`<label>Division<select data-x="divisionId">${opt(ds,x.divisionId||'','No division')}</select></label>`:''}
      <label style="grid-column:1/-1">About (shown publicly)<input data-x="about" value="${esc(x.about||'')}" maxlength="400"></label>
      <label style="grid-column:1/-1">Private notes (admins only)<input data-x="notes" value="${esc(p.notes||'')}"></label>
      <label class="chk" style="align-self:center"><input type="checkbox" data-x="showEmail" ${x.showEmail?'checked':''}> Show email on the public page</label></div>
      <div class="row-actions" style="margin-top:12px"><button class="sm" type="button" data-xa="save">Save changes</button><button class="ghost sm" type="button" data-xa="cancel">Cancel</button><span class="mute xmsg" role="status"></span></div></td></tr>`}
  function trEditor(id){const sid=S.aSid,e=S.regs.find(r=>r.id===id)?.teamEntries?.[sid];if(!e)return'';
    return `<tr class="xed" data-xfor="${esc(id)}"><td colspan="7"><h4 style="margin:4px 0 10px">Edit ${esc(e.teamName)}</h4><div class="grid">
      <label>Team name<input data-x="teamName" value="${esc(e.teamName)}" maxlength="60"></label><label>Captain<input data-x="captain" value="${esc(e.captain||'')}" maxlength="60"></label><label>Email<input data-x="email" type="email" value="${esc(e.email||'')}"></label><label>Phone<input data-x="phone" value="${esc(e.phone||'')}"></label>
      <label>Colour<input type="color" data-x="color" value="${color(e.color)}" style="padding:4px"></label>
      <label style="grid-column:1/-1">Roster, one player per line (Name, Position)<textarea data-x="roster" rows="5">${esc(rosterText(e.roster))}</textarea></label>
      <label style="grid-column:1/-1">Notes<input data-x="notes" value="${esc(e.notes||'')}"></label></div>
      <p class="mute" style="margin:8px 0 0;font-size:14px">Change the division with the Division box in the row above.${statusOf(id+'__'+sid+'__team')==='approved'?' This team is already approved: saving also updates its name, colour and captain on the Teams page. Change its players with Edit roster in Divisions and teams.':''}</p>
      <div class="row-actions" style="margin-top:12px"><button class="sm" type="button" data-xa="save">Save changes</button><button class="ghost sm" type="button" data-xa="cancel">Cancel</button><span class="mute xmsg" role="status"></span></div></td></tr>`}

  /* put an Edit button on each row, and re-open an editor after the list is redrawn */
  function enhance(listId,kind){const box=q(listId);if(!box)return;
    box.querySelectorAll(':scope tbody > tr[data-id]').forEach(tr=>{
      const acts=tr.querySelector('.row-actions');if(acts&&!acts.querySelector('[data-xa=edit]'))acts.insertAdjacentHTML('afterbegin','<button class="ghost sm" type="button" data-xa="edit">Edit</button>');
      const open=S.xEdit&&S.xEdit.kind===kind&&S.xEdit.id===tr.dataset.id,next=tr.nextElementSibling,has=next?.classList.contains('xed');
      if(open&&!has)tr.insertAdjacentHTML('afterend',kind==='fa'?faEditor(tr.dataset.id):trEditor(tr.dataset.id));
      if(!open&&has&&!next.dataset.edited)next.remove();
      if(acts){const b=acts.querySelector('[data-xa=edit]'),t=open?'Close':'Edit';if(b&&b.textContent!==t)b.textContent=t}})}
  const run=()=>{enhance('#aFAList','fa');enhance('#aTeamRegList','tr')};
  [['#aFAList','fa'],['#aTeamRegList','tr']].forEach(([sel,kind])=>{const box=q(sel);if(!box)return;
    new MutationObserver(()=>enhance(sel,kind)).observe(box,{childList:true,subtree:true});
    box.addEventListener('click',async e=>{const b=e.target.closest('button[data-xa]');if(!b)return;e.stopPropagation();
      if(b.dataset.xa==='edit'){const id=b.closest('tr').dataset.id,open=S.xEdit&&S.xEdit.kind===kind&&S.xEdit.id===id;
        const ex=box.querySelector('tr.xed');if(ex){ex.removeAttribute('data-edited');ex.remove()}
        S.xEdit=open?null:{kind,id};enhance(sel,kind);if(!open)box.querySelector('tr.xed input')?.focus();return}
      const row=b.closest('tr.xed'),id=row.dataset.xfor,val=k=>{const el=row.querySelector(`[data-x=${k}]`);return el?(el.type==='checkbox'?el.checked:el.value.trim()):undefined},m=row.querySelector('.xmsg');
      if(b.dataset.xa==='cancel'){S.xEdit=null;row.removeAttribute('data-edited');row.remove();run();renderAll();return}
      // save
      const sid=S.aSid,now=new Date().toISOString();m.style.color='';
      if(!okEmail(val('email'))){m.style.color='var(--bad)';m.textContent='That email address does not look right.';return}
      b.disabled=true;m.textContent='Saving…';let ok;
      if(kind==='fa'){const name=val('name');if(!name){m.style.color='var(--bad)';m.textContent='A name is needed.';b.disabled=false;return}
        if(val('showEmail')&&!val('email')){m.style.color='var(--bad)';m.textContent='Add an email to show it publicly.';b.disabled=false;return}
        ok=await w(async()=>{
          await setFA(id,sid,{name,position:val('position'),skill:val('skill'),years:val('years'),about:val('about').slice(0,400),showEmail:val('showEmail'),email:val('showEmail')?val('email'):'',...(val('divisionId')!==undefined?{divisionId:val('divisionId')}:{})});
          const r=await freshReg(id)||{name,manual:true};const fe={...(r.faEntries||{})};fe[sid]={...(fe[sid]||{at:now}),email:val('email'),phone:val('phone'),notes:val('notes')};
          r.faEntries=fe;r.updatedAt=now;await db.doc('regs/'+id).set(r);
          const lr=S.regs.find(x=>x.id===id);if(lr)lr.faEntries=fe;else S.regs.push({id,...r})})}
      else{const teamName=val('teamName').slice(0,60),captain=val('captain');if(!teamName||!captain){m.style.color='var(--bad)';m.textContent='Team name and captain are needed.';b.disabled=false;return}
        const div=box.querySelector(`tr[data-id="${CSS.escape(id)}"] [data-k=div]`)?.value;
        ok=await w(async()=>{const r=await freshReg(id);if(!r?.teamEntries?.[sid])throw new Error('missing');
          const old=r.teamEntries[sid];r.teamEntries[sid]={...old,teamName,captain,email:val('email'),phone:val('phone'),color:val('color'),roster:parseRoster(val('roster')),notes:val('notes'),...(div!==undefined?{divisionId:div}:{})};
          r.updatedAt=now;await db.doc('regs/'+id).set(r);const lr=S.regs.find(x=>x.id===id);if(lr)lr.teamEntries=r.teamEntries;
          const d=decision(id+'__'+sid+'__team');if(d?.status==='approved'&&d.teamId&&team(d.teamId))await db.doc('teams/'+d.teamId).update({name:teamName,color:val('color'),captain})})}
      b.disabled=false;
      if(ok){S.xEdit=null;row.removeAttribute('data-edited');row.remove();note('Changes saved.');setTimeout(()=>note(''),2500);renderAll();run()}
      else{m.style.color='var(--bad)';m.textContent='Could not save, please try again.'}});
  });
  run();
}

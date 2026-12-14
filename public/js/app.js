/* Pinoy Super Liga site: all public page behaviour. Admin code is in js/admin.js. */
const NULLEL=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?function*(){}:k==='length'?0:NULLEL,set:()=>true,apply:()=>NULLEL,has:()=>false});
const $=s=>document.querySelector(s)||NULLEL,$$=s=>[...document.querySelectorAll(s)],q=s=>document.querySelector(s);
/* which file holds each page */
const PAGEFILE={home:'/',schedule:'/schedule',standings:'/standings',playoffs:'/playoffs',teams:'/teams',team:'/teams',freeagents:'/free-agents',fa:'/register',register:'/register',gallery:'/gallery',archive:'/past-seasons',rules:'/rules',admin:'/admin'};
const pageOf=hash=>hash.startsWith('team-')?'team':hash;
const here=p=>p==='admin'?!!document.getElementById('adminView'):p==='fa'?!!document.getElementById('p-register'):!!document.getElementById('p-'+p);
function hrefFor(hash){const p=pageOf(hash),file=PAGEFILE[p];if(!file||here(p))return'#'+hash;return file+(hash===p&&p!=='team'&&p!=='fa'?'':'#'+hash)}
function fixLinks(root=document){root.querySelectorAll?.('a[href^="#"]').forEach(a=>{const hs=a.getAttribute('href').slice(1);if(!hs)return;if(!a.dataset.p)a.dataset.p=pageOf(hs)==='team'?'teams':pageOf(hs)==='fa'?'register':pageOf(hs);const n=hrefFor(hs);if(n!==a.getAttribute('href'))a.setAttribute('href',n)})}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches?.('a[href^="#"]'))fixLinks(n.parentNode);else fixLinks(n)}}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',()=>fixLinks());
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const pdate=s=>{const[y,m,d]=String(s||'').split('-').map(Number);return y?new Date(y,m-1,d):null};
const fdate=(s,o={weekday:'short',month:'short',day:'numeric'})=>{const d=pdate(s);return d?d.toLocaleDateString(undefined,o):''};
const ftime=t=>{if(!t)return'';const[h,m]=t.split(':').map(Number);const d=new Date();d.setHours(h,m||0);return d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})};
const hm=mins=>pad(Math.floor(mins/60)%24)+':'+pad(mins%60);
const gid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const color=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#888888';
const blob=id=>/^[\w.~:@+-]+$/.test(id||'')?'/_blob/'+id:'';
const mapUrl=l=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(l);
const PAGES=['home','schedule','standings','playoffs','teams','team','freeagents','register','gallery','archive','rules'];

const S={partners:[],freeagents:[],joins:[],teamcodes:[],news:[],newsAll:false,seasons:[],teams:[],matches:[],photos:[],albums:[],decisions:[],regs:[],settings:{},me:null,uid:null,admin:false,schedF:'up',div:{sched:'',stand:'',teams:'',play:''},tab:'seasons',aSid:null,gal:'',album:'',lb:[],lbi:0,galList:[],homeList:[],regMode:'',openM:new Set()};
let db=null,user=null,assets=null;

const note=t=>{const n=$('#note');n.textContent=t;n.classList.toggle('hide',!t)};
/* unsaved edits in an admin row or match editor keep that list from being redrawn */
const markEdit=e=>{if(e.target.dataset.a)return;const r=e.target.closest('#adminView details.med,#adminView tbody tr,#adminView .agal>div');if(r)r.dataset.edited='1'};
document.addEventListener('input',markEdit);document.addEventListener('change',markEdit);
const clearEdit=el=>{el?.removeAttribute('data-edited');setTimeout(renderAll,0)};
function put(el,html){if(!el||el===NULLEL)return;const a=document.activeElement;if((a&&el.contains(a)&&a.matches('input,select,textarea'))||el.querySelector?.('[data-edited]')){el.dataset.dirty='1';return}const v=el.tagName==='SELECT'?el.value:null;el.innerHTML=html;if(v!=null&&[...el.options].some(o=>o.value===v))el.value=v;delete el.dataset.dirty}
document.addEventListener('focusout',()=>setTimeout(()=>{if($$('[data-dirty]').length)renderAll()},50));

/* ---------- data helpers ---------- */
const cur=()=>S.seasons.find(s=>s.status==='active')||null;
const season=id=>S.seasons.find(s=>s.id===id);
const divsOf=sid=>Array.isArray(season(sid)?.divisions)?season(sid).divisions:[];
const divName=(sid,did)=>divsOf(sid).find(d=>d.id===did)?.name||'';
const multi=sid=>divsOf(sid).length>0;
const team=id=>S.teams.find(t=>t.id===id);
const byName=(a,b)=>String(a.name).localeCompare(b.name);
const teamsOf=(sid,did)=>S.teams.filter(t=>t.seasonId===sid&&(did==null||(t.divisionId||'')===did)).sort(byName);
function groups(sid){const ds=divsOf(sid),loose=S.teams.some(t=>t.seasonId===sid&&!ds.some(d=>d.id===t.divisionId));
  const g=ds.map(d=>({id:d.id,name:d.name}));if(!g.length)return[{id:'',name:''}];if(loose)g.push({id:'__none',name:'No division'});return g}
const teamsIn=(sid,g)=>!multi(sid)?teamsOf(sid):g==='__none'?S.teams.filter(t=>t.seasonId===sid&&!divsOf(sid).some(d=>d.id===t.divisionId)).sort(byName):teamsOf(sid,g);
const mdiv=m=>m.divisionId||team(m.homeId)?.divisionId||team(m.awayId)?.divisionId||'';
const sortM=(a,b)=>((a.date||'')+(a.time||'')+String(a.bracket?.no||0).padStart(3,'0')).localeCompare((b.date||'')+(b.time||'')+String(b.bracket?.no||0).padStart(3,'0'));
const matchesOf=(sid,did)=>S.matches.filter(m=>m.seasonId===sid&&(!did||mdiv(m)===did)).sort(sortM);
const visible=m=>m.status!=='skip';
const decision=(id)=>S.decisions.find(d=>d.id===id);
const statusOf=id=>decision(id)?.status||'pending';
const sortedSeasons=()=>[...S.seasons].sort((a,b)=>(b.start||b.createdAt||'').localeCompare(a.start||a.createdAt||''));
const bo=sid=>+season(sid)?.bestOf===5?5:3;
const mbo=m=>[1,3,5].includes(+m.bestOf)?+m.bestOf:bo(m.seasonId);
const setTo=m=>+m.setTo===30?30:25;
const fmtVal=m=>mbo(m)===1?'1-'+setTo(m):String(mbo(m));
const fmtLabel=m=>mbo(m)===1?'1 set to '+setTo(m):'Best of '+mbo(m);
const parseFmt=v=>String(v).startsWith('1-')?{bestOf:1,setTo:+String(v).slice(2)===30?30:25}:{bestOf:+v===5?5:3,setTo:''};
const fmtOpts=sel=>[['3','Best of 3'],['5','Best of 5'],['1-25','1 set to 25'],['1-30','1 set to 30']].map(([v,l])=>`<option value="${v}" ${v===sel?'selected':''}>${l}</option>`).join('');
const album=id=>S.albums.find(a=>a.id===id);

/* sets are stored as [{h,a}]; older entries may only have a "25-20, 22-25" string */
function getSets(m){if(Array.isArray(m.sets))return m.sets.map(s=>({h:s?.h??'',a:s?.a??''}));return String(m.setScores||'').split(/[,;]/).map(s=>s.trim()).filter(Boolean).map(s=>{const[h,a]=s.split(/[-:–]/).map(x=>x.trim());return{h:h??'',a:a??''}})}
const setStr=m=>getSets(m).filter(s=>s.h!==''||s.a!=='').map(s=>s.h+'-'+s.a).join(', ');
const winsOf=sets=>{let h=0,a=0;sets.forEach(s=>{if(s.h===''||s.a==='')return;if(+s.h>+s.a)h++;else if(+s.a>+s.h)a++});return{h,a}};
const winner=m=>m.status==='final'&&+m.homeSets!==+m.awaySets?(+m.homeSets>+m.awaySets?m.homeId:m.awayId):'';
const loser=m=>m.status==='final'&&+m.homeSets!==+m.awaySets?(+m.homeSets>+m.awaySets?m.awayId:m.homeId):'';

function standings(sid,g){const rows=teamsIn(sid,g).map(t=>({t,gp:0,w:0,l:0,sw:0,sl:0,form:[]}));const by=Object.fromEntries(rows.map(r=>[r.t.id,r]));
  S.matches.filter(m=>m.seasonId===sid&&m.status==='final'&&!m.bracket).sort(sortM).forEach(m=>{const h=by[m.homeId],a=by[m.awayId];if(!h||!a)return;const hs=+m.homeSets||0,as=+m.awaySets||0;h.gp++;a.gp++;h.sw+=hs;h.sl+=as;a.sw+=as;a.sl+=hs;if(hs>as){h.w++;a.l++;h.form.push('W');a.form.push('L')}else if(as>hs){a.w++;h.l++;a.form.push('W');h.form.push('L')}});
  return rows.sort((x,y)=>y.w-x.w||(y.sw-y.sl)-(x.sw-x.sl)||y.sw-x.sw||String(x.t.name).localeCompare(y.t.name))}
function champion(sid,g){const ids=new Set(teamsIn(sid,g).map(t=>t.id));
  const bf=S.matches.filter(m=>m.seasonId===sid&&m.bracket?.final&&m.status==='final'&&ids.has(m.homeId)).sort((a,b)=>(a.bracket.no||0)-(b.bracket.no||0)).pop();
  if(bf)return team(winner(bf))?.name||'';
  const fin=matchesOf(sid).filter(m=>m.status==='final'&&ids.has(m.homeId)&&/final/i.test(m.round||'')&&!/semi|quarter/i.test(m.round||'')).pop();
  if(fin)return team(winner(fin))?.name||'';const st=standings(sid,g);return st[0]&&st[0].gp?st[0].t.name:''}

/* ---------- shared renderers ---------- */
const tmark=(t,cls='')=>t.logoId&&blob(t.logoId)?`<img class="tlogo ${cls}" src="${blob(t.logoId)}" alt="">`:`<span class="dot ${cls}" style="background:${color(t.color)}"></span>`;
const tname=id=>{const t=team(id);return t?`${tmark(t)}${esc(t.name)}`:''};
function slot(m,k){const id=m[k+'Id'];if(id&&team(id))return tname(id);const f=m[k+'From'];if(f){const src=S.matches.find(x=>x.id===f.m);return `<span class="ph-slot">${f.r==='W'?'Winner':'Loser'} of #${esc(src?.bracket?.no||'?')}</span>`}return '<span class="ph-slot">TBD</span>'}
const locLink=l=>l?`<a class="loc" href="${mapUrl(l)}" target="_blank" rel="noopener">${esc(l)}</a>`:'';
function matchRow(m,showDiv){const fin=m.status==='final',w=winner(m),dn=showDiv?divName(m.seasonId,mdiv(m)):'',sets=getSets(m).filter(s=>s.h!==''||s.a!=='');
  const row=k=>{const x=k==='home'?'h':'a',y=k==='home'?'a':'h',me=m[k+'Id'];return `<div class="mrow ${fin&&w?(w===me?'win':'lose'):''}"><span class="tn">${slot(m,k)}</span><span class="cells">${sets.map(s=>`<i class="${+s[x]>+s[y]?'won':''}">${esc(s[x])}</i>`).join('')}</span><b>${fin?esc(m[k+'Sets']):'–'}</b></div>`};
  return `<div class="mc"><div class="mh"><span>${esc(ftime(m.time))}${m.court?' · Court '+esc(m.court):''}${m.location?' · '+locLink(m.location):''}</span><span>${[m.round,dn].filter(Boolean).map(esc).join(' · ')}</span><span class="st ${fin?'f':''}">${fin?'Final':fmtLabel(m)}</span></div>${row('home')}${row('away')}</div>`}
function oldMatchRow(m,showDiv){const fin=m.status==='final',w=winner(m),dn=showDiv?divName(m.seasonId,mdiv(m)):'',ss=setStr(m);
  return `<div class="match"><div class="when">${esc(ftime(m.time))}${m.court?` · Court ${esc(m.court)}`:''}${m.location?`<br>${locLink(m.location)}`:''}${m.round?`<br>${esc(m.round)}`:''}${dn?`<br><span class="dv">${esc(dn)}</span>`:''}</div>
  <div class="t r ${w&&w===m.homeId?'win':''}">${slot(m,'home')}</div>
  <div class="sc">${fin?`${esc(m.homeSets)} – ${esc(m.awaySets)}${ss?`<small>${esc(ss)}</small>`:''}`:`<span class="mute" style="font-size:15px">vs</span><small>Best of ${mbo(m)}</small>`}</div>
  <div class="t ${w&&w===m.awayId?'win':''}">${slot(m,'away')}</div></div>`}
function dayGroups(list,showDiv){const g={};list.forEach(m=>(g[m.date||'']??=[]).push(m));return Object.entries(g).map(([d,ms])=>`<div class="day"><h3>${d?esc(fdate(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'})):'Date to be set'}</h3><div class="cards">${ms.map(m=>matchRow(m,showDiv)).join('')}</div></div>`).join('')}
function standTable(sid,g){const st=standings(sid,g);if(!st.length)return'<div class="empty">No teams yet.</div>';
  return `<div class="scroll"><table class="stand"><thead><tr><th>#</th><th>Team</th><th class="n">Played</th><th class="n">W</th><th class="n">L</th><th class="n">Sets</th><th class="n">Diff</th><th>Form</th></tr></thead><tbody>${st.map((r,i)=>`<tr class="${i===0&&r.gp?'top':''}"><td>${i+1}</td><td><a class="team" href="#team-${esc(r.t.id)}">${tname(r.t.id)}</a></td><td class="n">${r.gp}</td><td class="n"><b>${r.w}</b></td><td class="n">${r.l}</td><td class="n">${r.sw}–${r.sl}</td><td class="n">${r.sw-r.sl>0?'+':''}${r.sw-r.sl}</td><td style="white-space:nowrap">${r.form.slice(-5).map(f=>`<span class="fm ${f==='W'?'w':'l'}" title="${f==='W'?'Win':'Loss'}">${f}</span>`).join('')||'<span class="mute">–</span>'}</td></tr>`).join('')}</tbody></table></div>`}
function bracketsOf(sid,g){const seen=[];S.matches.forEach(m=>{if(m.seasonId!==sid||!m.bracket)return;const d=m.bracket.div||'';if(multi(sid)&&g!=null&&(g==='__none'?divsOf(sid).some(x=>x.id===d):d!==g))return;if(!seen.includes(m.bracket.bid))seen.push(m.bracket.bid)});return seen}
function bracketHTML(bid){const ms=S.matches.filter(m=>m.bracket?.bid===bid).sort((a,b)=>a.bracket.no-b.bracket.no);if(!ms.length)return'';const b=ms[0].bracket;
  const sides=[['W',b.type==='double'?'Winners bracket':''],['L','Losers bracket'],['GF','Championship']];
  const box=m=>{const w=winner(m),sc=setStr(m);return `<div class="bm ${m.status==='skip'?'skip':''}" data-mid="${esc(m.id)}"><div class="bh">#${esc(m.bracket.no)} · ${esc(fdate(m.date))} ${esc(ftime(m.time))}${m.court?' · Court '+esc(m.court):''}${m.location?'<br>'+locLink(m.location):''}${m.status==='skip'?'<br>Not needed':''}</div>
    <div class="bt ${w&&w===m.homeId?'w':''}"><span>${slot(m,'home')}</span><b>${m.status==='final'?esc(m.homeSets):''}</b></div><div class="bt ${w&&w===m.awayId?'w':''}"><span>${slot(m,'away')}</span><b>${m.status==='final'?esc(m.awaySets):''}</b></div>${sc?`<div class="bs">${esc(sc)}</div>`:''}</div>`};
  return sides.map(([sd,lab])=>{const sm=ms.filter(m=>m.bracket.side===sd);if(!sm.length)return'';const rs=[...new Set(sm.map(m=>m.bracket.r))].sort((a,b)=>a-b);
    return `${lab?`<div class="bside">${lab}</div>`:''}<div class="bracket">${rs.map(r=>{const rm=sm.filter(m=>m.bracket.r===r);return `<div class="bcol"><h4>${esc(rm[0].round||'Round '+r)}</h4><div class="bb">${rm.map(box).join('')}</div></div>`}).join('')}</div>`}).join('')}
const bracketBlock=bid=>{const m=S.matches.find(x=>x.bracket?.bid===bid);return `<div class="bwrap"><h3>${esc(m.bracket.name||'Playoffs')}</h3><p class="mute">${m.bracket.type==='double'?'Double elimination':'Single elimination'} · ${esc(fmtLabel(m).toLowerCase())}${(()=>{const l=S.matches.find(x=>x.bracket?.bid===bid&&x.bracket.side==='L');return l&&fmtVal(l)!==fmtVal(m)?' · losers bracket '+esc(fmtLabel(l).toLowerCase()):''})()}</p>${bracketHTML(bid)}</div>`};

/* one division switch for Home, Schedule, Standings, Playoffs and Teams */
const DIVPAGES=['home','schedule','standings','playoffs','teams','freeagents'];
function chips(){const c=cur(),gs=c&&multi(c.id)?groups(c.id):[];
  if(!gs.length)S.gdiv='';else if(!gs.some(g=>g.id===S.gdiv)){let saved='';try{saved=localStorage.getItem('league-division')||''}catch{}S.gdiv=(gs.find(g=>g.name===saved)||gs[0]).id}
  ['sched','stand','teams','play'].forEach(k=>S.div[k]=S.gdiv);
  put($('#divSeg'),gs.map(g=>`<button type="button" data-gd="${esc(g.id)}" aria-pressed="${g.id===S.gdiv}">${esc(g.name)}</button>`).join(''));
  $('#divBar').classList.toggle('hide',gs.length<2||!DIVPAGES.includes(S.page))}
function inDiv(m){const c=cur();if(!c||!multi(c.id)||!S.gdiv)return true;
  if(m.seasonId===c.id){const ids=new Set(teamsIn(c.id,S.gdiv).map(t=>t.id));return ids.has(m.homeId)||ids.has(m.awayId)||(!!m.bracket&&(m.bracket.div||'')===S.gdiv)}
  const gn=(groups(c.id).find(g=>g.id===S.gdiv)?.name||'').trim().toLowerCase();return !!gn&&divName(m.seasonId,mdiv(m)).trim().toLowerCase()===gn}
$('#divSeg').addEventListener('click',e=>{const b=e.target.closest('button[data-gd]');if(!b||b.dataset.gd===S.gdiv)return;S.gdiv=b.dataset.gd;try{localStorage.setItem('league-division',b.textContent)}catch{}renderPublic();$(`#divSeg button[data-gd="${CSS.escape(S.gdiv)}"]`)?.focus()});
const shownGroups=(sid,k)=>groups(sid).filter(g=>!S.div[k]||g.id===S.div[k]);
const divHead=(sid,g)=>multi(sid)?`<div class="divh"><h2>${esc(g.name)}</h2></div>`:'';

/* bracket connecting lines: each match joins the box its winner moves to */
function drawLines(){$$('.bracket').forEach(br=>{br.querySelector(':scope>svg.bl')?.remove();if(!br.offsetParent)return;
  const R=br.getBoundingClientRect(),sl=br.scrollLeft,boxes={};br.querySelectorAll('.bm[data-mid]').forEach(b=>boxes[b.dataset.mid]=b);let paths='';
  for(const[id,b]of Object.entries(boxes)){const m=S.matches.find(x=>x.id===id);if(!m)continue;const rows=b.querySelectorAll('.bt');
    ['home','away'].forEach((k,i)=>{const f=m[k+'From'];if(!f||f.r!=='W'||!boxes[f.m]||!rows[i])return;const s=boxes[f.m].getBoundingClientRect(),t=rows[i].getBoundingClientRect();
      const x1=s.right-R.left+sl,y1=s.top+s.height/2-R.top,x2=t.left-R.left+sl,y2=t.top+t.height/2-R.top,mx=x1+(x2-x1)/2,src=S.matches.find(x=>x.id===f.m);
      paths+=`<path class="${src&&winner(src)?'on':''}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}H${mx.toFixed(1)}V${y2.toFixed(1)}H${x2.toFixed(1)}"/>`})}
  if(!paths)return;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','bl');svg.setAttribute('width',br.scrollWidth);svg.setAttribute('height',br.scrollHeight);svg.setAttribute('aria-hidden','true');svg.innerHTML=paths;br.prepend(svg)})}
let linesQ=false;const queueLines=()=>{if(linesQ)return;linesQ=true;requestAnimationFrame(()=>{linesQ=false;drawLines()})};
let rsT;addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(drawLines,120)});
document.fonts?.ready?.then(queueLines);
document.addEventListener('toggle',e=>{if(e.target.matches?.('details.folder'))queueLines()},true);
document.addEventListener('click',e=>{if(e.target.closest('#aTabs'))queueLines()});

/* home banner photo */
const heroCfg=x=>({imageId:x?.imageId||'',dark:Number.isFinite(+x?.dark)&&x?.dark!==''&&x?.dark!=null?Math.min(90,Math.max(0,+x.dark)):60,pos:['top','35%','center','65%','bottom'].includes(x?.pos)?x.pos:'center',logo:x?.logo!==false});
function applyHero(x){const c=heroCfg(x),el=$('#hero'),src=blob(c.imageId);
  if(src){const d=c.dark/100;el.style.backgroundImage=`linear-gradient(90deg,rgba(0,0,0,${Math.min(.95,d+.2)}) 0%,rgba(0,0,0,${d}) 55%,rgba(0,0,0,${Math.max(0,d-.15)}) 100%),url("${src}")`;el.style.backgroundSize='cover';el.style.backgroundPosition='center '+c.pos}
  else{el.style.backgroundImage='';el.style.backgroundSize='';el.style.backgroundPosition=''}
  el.classList.toggle('hasphoto',!!src);$('#crest').classList.toggle('hide',!c.logo)}

/* text beside the logo: the current season's name and dates, or the admin's own words */
const seasonDates=s=>s?.start?fdate(s.start,{month:'short',day:'numeric'})+(s.end?' – '+fdate(s.end,{month:'short',day:'numeric',year:'numeric'}):', '+pdate(s.start).getFullYear()):'';
function brandText(src){const b=src||S.settings.brand||{},c=cur(),name=S.settings.name||'Volleyball League';
  if(b.mode==='custom')return{l1:String(b.line1||'').trim()||name,l2:String(b.line2||'').trim()};
  return{l1:c?.name||name,l2:c?seasonDates(c):''}}

/* ---------- schedule calendar ---------- */
const dirUrl=l=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(l);
const PIN='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>';
function renderSchedule(){const c=cur(),cal=$('#cal'),box=$('#dayBox');renderSchedNews();
  if(!c){$('#schedSub').textContent='';cal.innerHTML='';box.innerHTML='<div class="empty">The schedule appears here once a season is set up.</div>';return}
  const ms=matchesOf(c.id).filter(m=>visible(m)&&inDiv(m)&&m.date),by={};ms.forEach(m=>(by[m.date]??=[]).push(m));const days=Object.keys(by).sort(),t=today();
  $('#schedSub').textContent=`${c.name} · ${ms.length} matches on ${days.length} day${days.length===1?'':'s'}${multi(c.id)&&S.gdiv?' · '+divName(c.id,S.gdiv):''}`;
  if(S.calSeason!==c.id+'|'+S.gdiv){S.calSeason=c.id+'|'+S.gdiv;S.calAuto=true}
  if(S.calAuto||!S.calDay){S.calDay=by[t]?t:(days.find(d=>d>=t)||days[days.length-1]||t);S.calMonth=S.calDay.slice(0,7);S.calAuto=false}
  S.calDays=days;const base=pdate(S.calDay),strip=[];
  for(let k=-3;k<=3;k++){const d=new Date(base);d.setDate(base.getDate()+k);const ds=ymd(d),g=by[ds]||[],fin=g.filter(m=>m.status==='final').length,up=g.length-fin;
    strip.push(`<button type="button" class="wd${ds===S.calDay?' sel':''}${ds===t?' tdy':''}${g.length?' has':''}" data-day="${ds}" aria-pressed="${ds===S.calDay}" aria-label="${esc(d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))}${g.length?`, ${g.length} game${g.length===1?'':'s'}`:', no games'}"><span class="wdn">${esc(d.toLocaleDateString(undefined,{weekday:'short'}))}</span><span class="dn">${d.getDate()}</span><span class="wm">${esc(d.toLocaleDateString(undefined,{month:'short'}))}</span>${g.length?`<span class="mk">${fin?'<i class="r" title="Results"></i>':''}${up?'<i class="u" title="Upcoming"></i>':''}</span><span class="ct">${g.length} game${g.length===1?'':'s'}</span>`:'<span class="ct none">No games</span>'}</button>`)}
  const prevG=[...days].reverse().find(d=>d<S.calDay),nextG=days.find(d=>d>S.calDay);
  cal.innerHTML=`<div class="calh"><h2>${esc(base.toLocaleDateString(undefined,{month:'long',year:'numeric'}))}</h2><button type="button" class="ghost sm" data-cal="pg" ${prevG?'':'disabled'}>&#8249; Previous game day</button><button type="button" class="ghost sm" data-cal="ng" ${nextG?'':'disabled'}>Next game day &#8250;</button><button type="button" class="ghost sm" data-cal="today">Today</button></div>
    <div class="wk"><button type="button" class="wkarr" data-cal="prev" aria-label="Previous day">&#8249;</button><div class="wkd" id="wkd">${strip.join('')}</div><button type="button" class="wkarr" data-cal="next" aria-label="Next day">&#8250;</button></div>
    <p class="calk"><span><i class="r"></i> Results</span><span><i class="u"></i> Upcoming games</span><span>Use the arrows or swipe to move day by day.</span></p>`;
  const list=(by[S.calDay]||[]).slice().sort(sortM),dLong=fdate(S.calDay,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  if(!list.length){const nx=days.find(d=>d>S.calDay),pv=[...days].reverse().find(d=>d<S.calDay);
    box.innerHTML=`<div class="dayh"><h2>${esc(dLong)}</h2></div><div class="empty">No games on this day.${nx||pv?`<div class="row-actions" style="justify-content:center;margin-top:12px">${pv?`<button class="ghost sm" type="button" data-jump="${pv}">&#8249; ${esc(fdate(pv))}</button>`:''}${nx?`<button class="sm" type="button" data-jump="${nx}">Next game day: ${esc(fdate(nx))} &#8250;</button>`:''}</div>`:''}</div>`;return}
  const fin=list.filter(m=>m.status==='final').length,locs=[...new Set(list.map(m=>m.location).filter(Boolean))];
  box.innerHTML=`<div class="dayh"><h2>${esc(dLong)}</h2><p class="mute">${list.length} game${list.length===1?'':'s'}${fin?` · ${fin} result${fin===1?'':'s'}`:''}</p></div>
    <div class="cards one">${list.map(m=>schedCard(m,multi(c.id)&&!S.gdiv)).join('')}</div>`}
const partnersSorted=()=>[...(S.partners||[])].sort((a,b)=>(a.order??0)-(b.order??0)||(a.at||'').localeCompare(b.at||''));
const safeUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(String(u||'').trim())?String(u).trim():'';
const plogo=p=>{const src=blob(p.assetId);if(!src)return'';const img=`<img src="${src}" alt="${esc(p.name||'Partner')}" loading="lazy">`,u=safeUrl(p.url);return u?`<a class="pl" href="${esc(u)}" target="_blank" rel="noopener" title="${esc(p.name)}">${img}</a>`:`<span class="pl" title="${esc(p.name)}">${img}</span>`};
function renderPartners(){const ps=partnersSorted().filter(p=>blob(p.assetId)),html=ps.map(plogo).join('');
  $('#footPartners').classList.toggle('hide',!ps.length);$('#footLogos').innerHTML=html;$('#sideSpons').classList.toggle('hide',!ps.length);$('#sideLogos').innerHTML=html;toneAll()}
/* logo tone: dark logos are flipped to light so they read as white; light or coloured logos become light greys; details stay visible */
const toneCache={};
function logoTone(img){if(img.dataset.done)return;const k=img.getAttribute('src');if(toneCache[k]){img.src=toneCache[k];img.dataset.done='1';return}
  try{const sc=Math.min(1,400/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*sc)),hh=Math.max(1,Math.round(img.naturalHeight*sc));
    const cv=document.createElement('canvas');cv.width=w;cv.height=hh;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0,w,hh);const im=cx.getImageData(0,0,w,hh),d=im.data;
    let sum=0,wt=0;for(let q=0;q<d.length;q+=4){const a=d[q+3]/255;if(a<.1)continue;sum+=a*(0.2126*d[q]+0.7152*d[q+1]+0.0722*d[q+2])/255;wt+=a}
    const dark=wt&&sum/wt<0.45;
    for(let q=0;q<d.length;q+=4){if(!d[q+3])continue;const L=(0.2126*d[q]+0.7152*d[q+1]+0.0722*d[q+2])/255,v=dark?1-L:L,g=Math.round(255*(0.4+0.6*v));d[q]=d[q+1]=d[q+2]=g}
    cx.putImageData(im,0,0);const url=cv.toDataURL('image/png');toneCache[k]=url;img.dataset.done='1';img.src=url}catch{}}
function toneAll(){$$('.pl img,.plprev img').forEach(img=>{if(!img.dataset.done&&img.complete&&img.naturalWidth)logoTone(img)})}
document.addEventListener('load',e=>{if(e.target.matches?.('.pl img:not([data-done]),.plprev img:not([data-done])'))logoTone(e.target)},true);
/* a schedule game card with its own location and directions */
function schedCard(m,showDiv){const html=matchRow(m,showDiv),l=String(m.location||'').trim();
  const row=`<div class="gloc"><span class="vp">${PIN}</span><div class="gl"><small>Location</small><b>${l?esc(l):'To be announced'}</b></div>${l?`<div class="row-actions"><a class="btn sm" href="${dirUrl(l)}" target="_blank" rel="noopener">Directions</a><a class="btn sm ghostl" href="${mapUrl(l)}" target="_blank" rel="noopener">View map</a></div>`:''}</div>`;
  return html.replace(/<\/div>$/,row+'</div>')}
/* organization rules: admin writes them; # heading, ## subheading, - bullet, 1. numbered, blank line = new paragraph */
const rulesTitle=()=>String(S.settings.rules?.title||'').trim()||'Organization Rules and Regulations';
function rulesHTML(t){const out=[];let list=null,para=[];const flushP=()=>{if(para.length){out.push(`<p>${para.map(esc).join('<br>')}</p>`);para=[]}},flushL=()=>{if(list){out.push(`<${list.t}>${list.items.map(x=>`<li>${esc(x)}</li>`).join('')}</${list.t}>`);list=null}};
  for(const raw of String(t||'').split('\n')){const l=raw.trim();let m;
    if(!l){flushP();flushL();continue}
    if((m=l.match(/^##\s+(.*)/))){flushP();flushL();out.push(`<h3>${esc(m[1])}</h3>`);continue}
    if((m=l.match(/^#\s+(.*)/))){flushP();flushL();out.push(`<h2>${esc(m[1])}</h2>`);continue}
    if((m=l.match(/^[-*•]\s+(.*)/))){flushP();if(list?.t!=='ul'){flushL();list={t:'ul',items:[]}}list.items.push(m[1]);continue}
    if((m=l.match(/^\d+[.)]\s+(.*)/))){flushP();if(list?.t!=='ol'){flushL();list={t:'ol',items:[]}}list.items.push(m[1]);continue}
    flushL();para.push(l)}
  flushP();flushL();return out.join('')}
function renderRules(){const r=S.settings.rules||{};$('#rulesTitle').textContent=rulesTitle();$('#rulesSub').textContent=r.updated?'Last updated '+fdate(r.updated,{month:'long',day:'numeric',year:'numeric'}):'';
  $('#rulesBody').innerHTML=String(r.body||'').trim()?rulesHTML(r.body):'<p class="mute">The rules and regulations will be posted here soon.</p>'}
const SOCIAL=[["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["x", "X (Twitter)"]];
function renderSchedNews(){renderPartners();const n=newsSorted().slice(0,5);$('#schedNews').innerHTML=n.length?n.map(x=>`<button class="sn" data-news="${esc(x.id)}">${newsImgs(x).length?`<img src="${blob(newsImgs(x)[0])}" alt="" loading="lazy">`:''}<span><small>${esc(fdate(x.date,{month:'short',day:'numeric',year:'numeric'}))}</small><b>${esc(x.title)}</b><em>${esc(String(x.body||'').replace(/\s+/g,' ').slice(0,110))}${String(x.body||'').length>110?'…':''}</em></span></button>`).join(''):'<div class="empty">No news yet.</div>'}

/* ---------- public ---------- */
function renderPublic(){
  const st=S.settings,c=cur(),name=st.name||'Volleyball League';
  renderNav();chips();document.title=name;['#heroTitle','#footName'].forEach(s=>$(s).textContent=name);
  {const b=brandText();$('#brandL1').textContent=b.l1;$('#brandL2').textContent=b.l2;$('#brandL2').hidden=!b.l2;$('.brand').setAttribute('aria-label',name+' home')}
  $('#heroTag').textContent=st.tagline||'Weekly matches, friendly rivals and a season-ending tournament.';
  applyHero(S.heroDraft&&S.page==='admin'?S.heroDraft:st.hero);
  $('#footInfo').innerHTML=[st.venue?`<p><span>Venue</span>${esc(st.venue)}</p>`:'',st.email?`<p><span>Email</span>${esc(st.email)}</p>`:''].join('')||'<p class="mute">Contact details coming soon.</p>';
  $('#footTag').textContent=st.tagline||'';
  {const so=st.social||{},ls=SOCIAL.filter(([k])=>safeUrl(so[k]));$('#footSocial').innerHTML=ls.map(([k,l])=>`<a href="${esc(safeUrl(so[k]))}" target="_blank" rel="noopener">${esc(l==='X (Twitter)'?'X':l)}</a>`).join('');$('#footSocial').hidden=!ls.length}$('#footCopy').innerHTML=`<span>© ${new Date().getFullYear()} ${esc(name)}</span><a href="#admin" class="fadmin">Admin</a><a href="#rules" class="frules">${esc(rulesTitle())}</a>`;
  const allF=S.matches.filter(m=>m.status==='final'&&visible(m)&&inDiv(m)).sort(sortM).reverse(),lr=[...(c?allF.filter(m=>m.seasonId===c.id):[]),...allF.filter(m=>!c||m.seasonId!==c.id)].slice(0,3),nx=lr.length?[]:(c?matchesOf(c.id).filter(m=>visible(m)&&m.status!=='final'&&inDiv(m)).slice(0,3):[]);
  const hcard=m=>{const fin=m.status==='final',w=winner(m),r=k=>`<div class="hrow ${fin&&w?(w===m[k+'Id']?'w':'l'):''}"><span>${slot(m,k)}</span><b>${fin?esc(m[k+'Sets']):''}</b></div>`;return `<div class="hr"><div class="hh">${esc(fdate(m.date,{month:'short',day:'numeric'}))}${m.round?' · '+esc(m.round):''}${c&&m.seasonId!==c.id&&season(m.seasonId)?' · '+esc(season(m.seasonId).name):''}${fin?'':' · '+esc(ftime(m.time))}</div>${r('home')}${r('away')}</div>`};
  $('#heroRes').innerHTML=lr.length?`<h2 class="hl">Latest results</h2>${lr.map(hcard).join('')}`:nx.length?`<h2 class="hl">Next games</h2>${nx.map(hcard).join('')}`:'';
  chips();
  const up=c?matchesOf(c.id).filter(m=>visible(m)&&m.status!=='final'&&(m.date||'9')>=today()&&inDiv(m)).slice(0,3):[];
  $('#homeNext').innerHTML=up.length?`<div class="upc">${up.map(m=>`<div><h3>${esc(fdate(m.date))}</h3>${matchRow(m,true)}</div>`).join('')}</div>`:'<div class="empty">No upcoming matches.</div>';
  $('#homeLead').innerHTML=c?shownGroups(c.id,'stand').map(g=>{const s=standings(c.id,g.id);return `${multi(c.id)?`<h3 style="margin:6px 0 6px;font-size:16px;color:var(--orange)">${esc(g.name)}</h3>`:''}${s.length?`<table class="fst"><thead><tr><th>#</th><th>Team</th><th style="text-align:right">Form</th></tr></thead><tbody>${s.map((r,i)=>`<tr><td>${i+1}</td><td><a class="team" href="#team-${esc(r.t.id)}">${tname(r.t.id)}</a></td><td class="fm5">${r.form.slice(-5).map(f=>`<span class="fm ${f==='W'?'w':'l'}" title="${f==='W'?'Win':'Loss'}">${f}</span>`).join('')||'<span class="mute">No games yet</span>'}</td></tr>`).join('')}</tbody></table>`:'<p class="mute">No teams yet.</p>'}`}).join(''):'<div class="empty">Standings appear once games are played.</div>';
  const ar=sortedSeasons().filter(s=>s.status==='archived'),ch=ar.flatMap(s=>groups(s.id).map(g=>({s,g,n:champion(s.id,g.id)})).filter(x=>x.n));
  $('#homeChamps').innerHTML=ch.length?`<div class="champs">${ch.map(x=>`<div><small>${esc(x.s.name)}${multi(x.s.id)?' · '+esc(x.g.name):''}</small><b>${esc(x.n)}</b></div>`).join('')}</div>`:'<div class="empty">Champions are listed here once a season is finished.</div>';
  renderHomeNews();
  S.homeList=[...S.photos].sort((a,b)=>(b.at||'').localeCompare(a.at||'')).slice(0,6);
  $('#homePhotos').innerHTML=S.homeList.length?`<div class="strip">${S.homeList.map((p,i)=>`<button data-lb="${i}" data-set="home" aria-label="${esc(p.caption||'Photo')}"><img loading="lazy" src="${blob(p.assetId)}" alt="${esc(p.caption||'League photo')}"></button>`).join('')}</div>`:'<div class="empty">Photos will show up here.</div>';

  // schedule
  renderSchedule();
  $('#standBox').innerHTML=c?shownGroups(c.id,'stand').map(g=>divHead(c.id,g)+standTable(c.id,g.id)).join(''):'<div class="empty">Standings appear once games are played.</div>';
  // playoffs
  const pb=c?shownGroups(c.id,'play').map(g=>{const bs=bracketsOf(c.id,g.id);return bs.length?divHead(c.id,g)+bs.map(bracketBlock).join(''):''}).join(''):'';
  $('#playBox').innerHTML=pb||'<div class="empty">The playoff bracket appears here once the league sets it up.</div>';
  // teams
  $('#teamsSub').textContent=c?`${teamsOf(c.id).length} teams in ${c.name}`:'';
  $('#teamsBox').innerHTML=c&&teamsOf(c.id).length?shownGroups(c.id,'teams').map(g=>{const ts=teamsIn(c.id,g.id);return divHead(c.id,g)+(ts.length?`<div class="teams">${ts.map(t=>{const p=rosterOf(t),mx=+t.max||0;return `<a class="tcard" href="#team-${esc(t.id)}"><div class="band" style="background:${color(t.color)}"></div><div class="in"><h3><span class="tnm">${tmark(t,'mid')}${esc(t.name)}</span><span class="pill">${p.length}${mx?' / '+mx:''}</span></h3>${t.captain?`<span class="mute" style="font-size:14px">Captain: ${esc(t.captain)}</span>`:''}${mx?`<div class="bar"><i style="width:${Math.min(100,p.length/mx*100)}%"></i></div>`:''}<ul>${p.length?p.map(x=>`<li><span>${x.num?`<b style="color:var(--orange)">${esc(x.num)}</b> `:''}${esc(x.name)}</span><span class="mute">${esc(x.position==='Any'?'':x.position)}</span></li>`).join(''):'<li class="mute">No players yet</li>'}</ul><p class="more">View team, matches and roster &#8250;</p></div></a>`}).join('')}</div>`:'<p class="mute">No teams in this division yet.</p>')}).join(''):'<div class="empty">Teams will be listed here.</div>';
  renderRegister();renderGallery();renderArchive();renderTeamPage();renderFreeAgents();renderRules();queueLines();
}

function rosterOf(t){const base=Array.isArray(t.players)?t.players:[],ids=new Set(base.map(p=>p.id));
  const extra=(S.joins||[]).map(j=>({j,e:j.seasons?.[t.seasonId]})).filter(x=>x.e&&x.e.teamId===t.id&&!ids.has(x.j.id)&&!decision(x.j.id+'__'+t.seasonId))
    .map(x=>({id:x.j.id,num:x.e.num??'',name:x.e.name||'Player',position:x.e.position||'',joined:true}));return[...base,...extra]}
const rosterSort=ps=>[...ps].sort((a,b)=>(a.num===''||a.num==null)-(b.num===''||b.num==null)||(+a.num||0)-(+b.num||0)||String(a.name).localeCompare(b.name));
function renderTeamPage(){const id=S.teamView;if(!id)return;const t=team(id);
  if(!t){$('#tmName').textContent=S.teams.length?'Team not found':'Loading team…';$('#tmSub').textContent='';['#tmRec','#tmRoster','#tmNext','#tmPast'].forEach(s=>$(s).innerHTML='');return}
  const s=season(t.seasonId),dn=divName(t.seasonId,t.divisionId),g=multi(t.seasonId)?(divsOf(t.seasonId).some(d=>d.id===t.divisionId)?t.divisionId:'__none'):'';
  $('#tmName').innerHTML=`${t.logoId&&blob(t.logoId)?`<img class="tlogo big" src="${blob(t.logoId)}" alt="">`:`<span class="dot" style="width:22px;height:22px;background:${color(t.color)};vertical-align:middle;margin-right:12px"></span>`}${esc(t.name)}`;
  $('#tmSub').textContent=[s?.name,dn,t.captain?'Captain: '+t.captain:''].filter(Boolean).join(' · ');
  const st=standings(t.seasonId,g),i=st.findIndex(r=>r.t.id===id),r=st[i]||{gp:0,w:0,l:0,sw:0,sl:0};
  $('#tmRec').innerHTML=[[i>=0&&r.gp?'#'+(i+1):'–','Rank'],[r.w+'–'+r.l,'Won–lost'],[r.sw+'–'+r.sl,'Sets']].map(([v,l])=>`<div><b>${esc(v)}</b><span>${l}</span></div>`).join('');
  const ps=rosterSort(rosterOf(t));
  $('#tmRoster').innerHTML=ps.length?`<table class="roster"><thead><tr><th>No.</th><th>Player</th><th>Position</th></tr></thead><tbody>${ps.map(p=>`<tr><td class="n">${esc(p.num||'')}</td><td><b>${esc(p.name)}</b></td><td class="mute">${esc(p.position==='Any'?'':p.position||'')}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No players on this team yet.</div>';
  const ms=S.matches.filter(m=>visible(m)&&(m.homeId===id||m.awayId===id)).sort(sortM);
  const up=ms.filter(m=>m.status!=='final'),past=ms.filter(m=>m.status==='final').reverse();
  $('#tmNext').innerHTML=up.length?dayGroups(up,false):'<div class="empty">No upcoming matches.</div>';
  $('#tmPast').innerHTML=past.length?dayGroups(past,false):'<div class="empty">No results yet.</div>';
}
function regTeamOptions(){const c=cur();if(!c)return;const did=$('#regDiv').value,ts=multi(c.id)&&did?teamsOf(c.id,did):teamsOf(c.id);
  put($('#regTeam'),`<option value="">Choose a team</option><option value="__any">Any team, place me where needed</option>`+ts.map(t=>{const n=rosterOf(t).length,mx=+t.max||0,full=mx&&n>=mx;return `<option value="${esc(t.id)}">${esc(t.name)}${mx?` (${full?'full, waitlist':(mx-n)+' spots left'})`:''}</option>`}).join(''))}
const stLabel=s=>s==='pending'?'Waiting for admin approval':s[0].toUpperCase()+s.slice(1);
const stDot=s=>`<span class="dot" style="width:16px;height:16px;background:${s==='approved'?'var(--good)':s==='declined'?'var(--bad)':'var(--orange)'}"></span>`;
function renderRegister(){
  const c=cur(),pf=$('#regForm'),pb=$('#regStatus'),tf=$('#tForm'),tb=$('#tStatus'),mode=S.regMode;
  [pf,pb,tf,tb,$('#faForm'),$('#faStatus')].forEach(e=>e.hidden=true);const showChoice=!!c&&!mode;$('#regMode').classList.toggle('hide',!showChoice);$('#regBack').classList.toggle('hide',!c||!mode);
  if(!c){$('#regIntro').textContent='Registration opens when the next season or tournament is announced.';return}
  const hasDiv=multi(c.id);$$('.divWrap').forEach(e=>e.classList.toggle('hide',!hasDiv));
  const dopts='<option value="">Choose a division</option>'+divsOf(c.id).map(d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');
  if(hasDiv){put($('#regDiv'),dopts);put($('#tDiv'),dopts);put($('#faDiv'),dopts)}
  regTeamOptions();
  $('#regIntro').textContent=`Sign up for ${c.name}: pick your team and enter its team code to go straight onto the roster, register a whole team as its captain, or list yourself as a free agent.`;
  $('#codeWrap').classList.toggle('hide',!realTeam($('#regTeam').value));
  if(!mode)return;
  const box=mode==='player'?pb:mode==='fa'?$('#faStatus'):tb;
  if(!db){box.hidden=false;box.innerHTML='<p class="full" style="margin:0">Could not reach the league server. Please refresh the page.</p>';return}
  if(mode==='fa'){renderFA(c);return}
  if(mode==='player'){const entry=S.me?.entries?.[c.id];
    if(entry){const did=S.uid+'__'+c.id,jn=(S.joins||[]).find(x=>x.id===S.uid)?.seasons?.[c.id],s=decision(did)?.status||(jn?'joined':'pending'),tid=decision(did)?.teamId||jn?.teamId||entry.teamId,dn=divName(c.id,team(tid)?.divisionId||entry.divisionId);
      pb.hidden=false;pf.hidden=!S.editing;
      pb.innerHTML=`<div class="full status">${stDot(s==='joined'?'approved':s)}${s==='joined'||s==='approved'?`You're on the ${esc(team(tid)?.name||'team')} roster`:`You're registered for ${esc(c.name)}`}</div><p class="full" style="margin:0;font-size:16px">Status: <b class="s-${esc(s==='joined'?'approved':s)}">${esc(s==='joined'?'On the roster':s==='removed'?'Removed from the team. Contact the league.':stLabel(s))}</b>${dn?`<br>Division: <b>${esc(dn)}</b>`:''}<br>Team: <b>${esc(team(tid)?.name||'Any team')}</b></p>
      <div class="full row-actions"><button class="ghost sm" id="regEdit" type="button">${S.editing?'Cancel changes':'Change my details or team'}</button><button class="danger sm" id="regWithdraw" type="button" data-confirm>Withdraw</button></div>`;
      if(!S.filled){fillPlayer(entry);S.filled=true}
    }else{pf.hidden=false;if(!S.filled&&S.me){fillPlayer({});S.filled=true}}
    if(!c.regOpen&&!entry){pf.hidden=true;pb.hidden=false;pb.innerHTML=`<p class="full" style="margin:0">Registration for ${esc(c.name)} is closed.</p>`}
    $('#regBtn').textContent=entry?'Save changes':'Register';
  }else{const te=S.me?.teamEntries?.[c.id];
    if(te){const did=S.uid+'__'+c.id+'__team',s=statusOf(did);
      tb.hidden=false;tf.hidden=!S.tediting;
      tb.innerHTML=`<div class="full status">${stDot(s)}${esc(te.teamName)} is registered for ${esc(c.name)}</div><p class="full" style="margin:0;font-size:16px">Status: <b class="s-${esc(s)}">${esc(stLabel(s))}</b>${divName(c.id,te.divisionId)?`<br>Division: <b>${esc(divName(c.id,te.divisionId))}</b>`:''}<br>Players listed: <b>${(te.roster||[]).length}</b></p>
      <div class="full row-actions">${s!=='approved'?`<button class="ghost sm" id="tEdit" type="button">${S.tediting?'Cancel changes':'Change team details'}</button>`:'<span class="mute" style="font-size:14px">Your team is on the Teams page. Ask an admin for roster changes.</span>'}<button class="danger sm" id="tWithdraw" type="button" data-confirm>Withdraw team</button></div>`;
      if(!S.tfilled){fillTeam(te);S.tfilled=true}
    }else{tf.hidden=false;if(!S.tfilled&&S.me){fillTeam({});S.tfilled=true}}
    if(!c.regOpen&&!te){tf.hidden=true;tb.hidden=false;tb.innerHTML=`<p class="full" style="margin:0">Registration for ${esc(c.name)} is closed.</p>`}
    $('#tBtn').textContent=te?'Save changes':'Register team';
  }
}
/* ---------- free agents ---------- */
function myFA(){const c=cur();return c?(S.freeagents||[]).find(x=>x.id===S.uid)?.seasons?.[c.id]||null:null}
function renderFA(c){const f=$('#faForm'),b=$('#faStatus'),e=myFA();
  if(e){const signed=e.signedTeamId&&team(e.signedTeamId);b.hidden=false;f.hidden=!S.faediting;
    b.innerHTML=`<div class="full status">${stDot('approved')}${signed?`You've been added to ${esc(team(e.signedTeamId).name)}`:"You're on the Free agents list"}</div><p class="full" style="margin:0;font-size:16px">${signed?'Check the Teams page for your new team.':'Captains can see your position, skill and about you on the <a href="#freeagents">Free agents page</a>.'}</p>
    <div class="full row-actions"><button class="ghost sm" id="faEdit" type="button">${S.faediting?'Cancel changes':'Change my details'}</button>${signed?'':'<button class="danger sm" id="faRemove" type="button" data-confirm>Take me off the list</button>'}</div>`;
    if(!S.fafilled){fillFA(e);S.fafilled=true}}
  else{f.hidden=false;if(!S.fafilled){fillFA({});S.fafilled=true}}
  if(!c.regOpen&&!e){f.hidden=true;b.hidden=false;b.innerHTML=`<p class="full" style="margin:0">Registration for ${esc(c.name)} is closed.</p>`}
  $('#faBtn').textContent=e?'Save changes':'List me as a free agent'}
function fillFA(e){const f=$('#faForm'),m=S.me||{},p=S.me?.faEntries?.[cur()?.id]||{};f.name.value=e.name||m.name||'';f.email.value=p.email||m.email||'';f.phone.value=p.phone||m.phone||'';
  for(const k of['position','skill','years','about']){const v=e[k]??(k==='position'||k==='skill'?m[k]:undefined);if(v!=null)f[k].value=v}
  if(e.divisionId)f.divisionId.value=e.divisionId;f.showEmail.checked=!!e.showEmail;f.notes.value=p.notes||''}
function renderFreeAgents(){const c=cur(),pos=$('#faPos').value;
  const list=c?(S.freeagents||[]).map(x=>({id:x.id,...(x.seasons?.[c.id]||{})})).filter(x=>x.name&&!x.signedTeamId&&(!multi(c.id)||!S.gdiv||x.divisionId===S.gdiv)&&(!pos||x.position===pos)).sort((a,b)=>(b.at||'').localeCompare(a.at||'')):[];
  $('#faSub').textContent=c?`${list.length} player${list.length===1?'':'s'} looking for a team${multi(c.id)&&S.gdiv?' in '+divName(c.id,S.gdiv):''} · ${c.name}`:'Players looking for a team.';
  $('#faBox').innerHTML=list.length?`<div class="fagrid">${list.map(x=>`<article class="facard"><div class="fah"><b>${esc(x.name)}</b><span class="pill">${esc(x.position==='Any'?'Any position':x.position||'')}</span></div><p class="fam">${[x.skill,x.years?x.years+' playing':'',multi(c.id)&&!S.gdiv?divName(c.id,x.divisionId):''].filter(Boolean).map(esc).join(' · ')}</p>${x.about?`<p class="faa">${esc(x.about)}</p>`:''}<p class="fac">${x.showEmail&&x.email?`Email: <b>${esc(x.email)}</b>`:`To reach this player, contact the league${S.settings.email?' at <b>'+esc(S.settings.email)+'</b>':''}.`}</p><p class="fad">Listed ${esc(x.at?new Date(x.at).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'')}</p></article>`).join('')}</div>`:`<div class="empty">${pos?'No free agents for this position yet.':'No free agents yet.'}</div>`}
$('#faPos').addEventListener('change',renderFreeAgents);
$('#faCta').addEventListener('click',()=>{S.regMode='fa';S.fafilled=false;renderRegister()});
$('#faForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,c=cur(),m=f.querySelector('.rmsg');m.style.color='';
  if(!db||!S.uid){m.textContent='Could not reach the league server. Please refresh the page.';return}
  {const miss=checkForm(f);if(miss.length){m.textContent=missMsg(miss);return}}
  const prev=myFA(),now=new Date().toISOString(),name=f.name.value.trim(),email=f.email.value.trim(),phone=f.phone.value.trim();
  const pub={name,position:f.position.value,skill:f.skill.value,divisionId:multi(c.id)?f.divisionId.value:'',years:f.years.value,about:f.about.value.trim().slice(0,400),showEmail:f.showEmail.checked,email:f.showEmail.checked?email:'',at:prev?.at||now,signedTeamId:prev?.signedTeamId||''};
  $('#faBtn').disabled=true;m.textContent='Saving…';
  try{const base=meBase();base.faEntries={...(base.faEntries||{}),[c.id]:{email,phone,notes:f.notes.value.trim(),at:prev?.at||now}};base.name=base.name||name;base.email=base.email||email;base.phone=base.phone||phone;base.updatedAt=now;
    await db.doc('regs/'+S.uid).set(base);S.me={id:S.uid,...base};
    const fa=(S.freeagents||[]).find(x=>x.id===S.uid),seasons={...(fa?.seasons||{}),[c.id]:pub};await db.doc('freeagents/'+S.uid).set({seasons});if(fa)fa.seasons=seasons;else S.freeagents.push({id:S.uid,seasons});
    S.faediting=false;m.textContent=prev?'Changes saved.':"You're listed! Captains can see you on the Free agents page now.";renderAll()}
  catch(err){m.style.color='#111';m.textContent=err?.code==='invalid_argument'?'Could not save. Please refresh the page and try again.':'Could not save, please try again.'}
  $('#faBtn').disabled=false});
document.addEventListener('click',async e=>{const id=e.target.id;if(id!=='faEdit'&&id!=='faRemove')return;const c=cur();
  if(id==='faEdit'){S.faediting=!S.faediting;renderRegister();return}
  try{const fa=(S.freeagents||[]).find(x=>x.id===S.uid),seasons={...(fa?.seasons||{})};delete seasons[c.id];await db.doc('freeagents/'+S.uid).set({seasons});if(fa)fa.seasons=seasons;
    const base=meBase();if(base.faEntries){delete base.faEntries[c.id];await db.doc('regs/'+S.uid).set(base);S.me={id:S.uid,...base}}S.fafilled=false;renderAll();note("You've been taken off the Free agents list.");setTimeout(()=>note(''),3000)}catch{note('Could not update, please try again.')}});

function fillPlayer(entry){const f=$('#regForm'),m=S.me||{};['name','email','phone','position','skill'].forEach(k=>{if(m[k]!=null)f[k].value=m[k]});if(entry.divisionId)f.divisionId.value=entry.divisionId;regTeamOptions();if(entry.teamId!=null)f.teamId.value=entry.teamId||(entry.at?'__any':'');$('#codeWrap').classList.toggle('hide',!realTeam(f.teamId.value));if(entry.notes)f.notes.value=entry.notes}
function fillTeam(te){const f=$('#tForm'),m=S.me||{};f.captain.value=te.captain||m.name||'';f.email.value=te.email||m.email||'';f.phone.value=te.phone||m.phone||'';if(te.teamName)f.teamName.value=te.teamName;if(te.divisionId)f.divisionId.value=te.divisionId;if(te.color)f.color.value=color(te.color);if(te.roster)f.roster.value=te.roster.map(p=>p.name+(p.position?', '+p.position:'')).join('\n');if(te.notes)f.notes.value=te.notes}

function photosOf(aid){return S.photos.filter(p=>p.albumId===aid).sort((a,b)=>(a.at||'').localeCompare(b.at||''))}
function renderGallery(){
  const ss=sortedSeasons();put($('#galSeason'),`<option value="">All seasons</option>`+ss.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join(''));$('#galSeason').value=S.gal;
  const al=S.album&&album(S.album);if(S.album&&!al)S.album='';
  $('#galBack').classList.toggle('hide',!al);$('#galSeasonWrap').classList.toggle('hide',!!al);
  $('#galTitle').textContent=al?al.name:'Gallery';$('#galSub').textContent=al?[season(al.seasonId)?.name,al.desc].filter(Boolean).join(' · ')||`${photosOf(al.id).length} photos`:'Albums from game nights, tournaments and finals.';
  const grid=(ps,set)=>`<div class="gal-grid">${ps.map((p,i)=>`<button data-lb="${i}" data-set="${set}" aria-label="${esc(p.caption||'Photo')}"><img loading="lazy" src="${blob(p.assetId)}" alt="${esc(p.caption||'League photo')}"></button>`).join('')}</div>`;
  if(al){const ps=photosOf(al.id);S.galList=ps;$('#galBox').innerHTML=ps.length?grid(ps,'gal'):'<div class="empty">No photos in this album yet.</div>';return}
  const als=S.albums.filter(a=>!S.gal||a.seasonId===S.gal).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
  const loose=S.photos.filter(p=>!album(p.albumId)&&(!S.gal||p.seasonId===S.gal)).sort((a,b)=>(b.at||'').localeCompare(a.at||''));S.galList=loose;
  $('#galBox').innerHTML=(als.length?`<div class="albums">${als.map(a=>{const ps=photosOf(a.id),cv=a.coverId&&ps.find(p=>p.id===a.coverId)?[ps.find(p=>p.id===a.coverId),...ps.filter(p=>p.id!==a.coverId)]:ps;
    return `<button class="album" data-album="${esc(a.id)}"><div class="cv">${cv.slice(0,3).map(p=>`<img loading="lazy" src="${blob(p.assetId)}" alt="">`).join('')}</div><div class="in"><b>${esc(a.name)}</b><span>${ps.length} photo${ps.length===1?'':'s'}${season(a.seasonId)?' · '+esc(season(a.seasonId).name):''}</span></div></button>`}).join('')}</div>`:'')
    +(loose.length?`${als.length?'<h2 style="margin:0 0 14px">More photos</h2>':''}${grid(loose,'gal')}`:'')
    ||'<div class="empty">Albums and photos will show up here.</div>';
}
function renderArchive(){
  const ar=sortedSeasons().filter(s=>s.status==='archived');const open=new Set($$('#archBox details[open]').map(d=>d.dataset.id));
  $('#archBox').innerHTML=ar.length?ar.map(s=>{const all=matchesOf(s.id).filter(m=>m.status==='final'),gs=groups(s.id),ph=S.photos.filter(p=>p.seasonId===s.id||album(p.albumId)?.seasonId===s.id),champs=gs.map(g=>({g,n:champion(s.id,g.id)})).filter(x=>x.n);
    return `<details class="folder" data-id="${esc(s.id)}" ${open.has(s.id)?'open':''}><summary><svg width="36" height="30" viewBox="0 0 36 30" aria-hidden="true"><path d="M2 5a3 3 0 0 1 3-3h9l4 4h13a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="#f47a20"/><path d="M2 11h32v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="#ffb066"/></svg>
    <div><h3>${esc(s.name)}</h3><span class="mute" style="font-size:14px">${s.type==='tournament'?'Tournament':'Season'}${s.start?' · '+esc(fdate(s.start,{month:'short',day:'numeric',year:'numeric'})):''}${s.end?' – '+esc(fdate(s.end,{month:'short',day:'numeric',year:'numeric'})):''}${multi(s.id)?' · '+divsOf(s.id).length+' divisions':''} · ${all.length} results</span></div>
    <div class="champ">${champs.map(x=>`<div><small>${multi(s.id)?esc(x.g.name)+' champion':'Champion'}</small>${esc(x.n)}</div>`).join('')}</div></summary>
    <div class="body">${gs.map(g=>{const ids=new Set(teamsIn(s.id,g.id).map(t=>t.id)),ms=all.filter(m=>!m.bracket&&(ids.has(m.homeId)||ids.has(m.awayId))),bs=bracketsOf(s.id,g.id);return `${multi(s.id)?`<div class="divh"><h2>${esc(g.name)}</h2></div>`:''}${bs.map(bracketBlock).join('')}<div class="dgrid"><div><h4>Final standings</h4>${standTable(s.id,g.id)}</div><div><h4>Results</h4>${ms.length?dayGroups([...ms].reverse()):'<p class="mute">No results recorded.</p>'}</div></div>`}).join('')}
    ${ph.length?`<h4>Photos</h4><div class="thumbs">${ph.map((p,i)=>`<button data-lb="${i}" data-set="${esc(s.id)}" aria-label="${esc(p.caption||'Photo')}"><img loading="lazy" src="${blob(p.assetId)}" alt="${esc(p.caption||'Photo')}"></button>`).join('')}</div>`:''}</div></details>`}).join(''):'<div class="empty">When you start a new season or tournament, the previous one is filed here with all its results.</div>';
}

/* ---------- news ---------- */
const newsSorted=()=>[...(S.news||[])].sort((a,b)=>((b.date||'')+(b.at||'')).localeCompare((a.date||'')+(a.at||'')));
const paras=t=>String(t||'').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
const newsImgs=n=>(Array.isArray(n.images)&&n.images.length?n.images:(n.imageId?[n.imageId]:[])).filter(id=>blob(id));
function renderHomeNews(){const all=newsSorted(),list=S.newsAll?all:all.slice(0,3);
  $('#newsAll').classList.toggle('hide',all.length<=3);$('#newsAll').textContent=S.newsAll?'Show fewer':'Show all news';
  $('#homeNews').innerHTML=list.length?`<div class="news">${list.map(n=>`<button class="nc${newsImgs(n).length?' wi':''}" data-news="${esc(n.id)}">${newsImgs(n).length?`<span class="ncimg"><img loading="lazy" src="${blob(newsImgs(n)[0])}" alt="">${newsImgs(n).length>1?`<em>+${newsImgs(n).length-1}</em>`:''}</span>`:''}<div class="in"><p class="nd">${esc(fdate(n.date,{month:'long',day:'numeric',year:'numeric'}))}</p><h3>${esc(n.title)}</h3><p class="ex">${esc(String(n.body||'').replace(/\s+/g,' ').slice(0,240))}</p></div></button>`).join('')}</div>`:'<div class="empty">League news will show up here.</div>'}
function openNews(id){const n=(S.news||[]).find(x=>x.id===id);if(!n)return;$('#nmTitle').textContent=n.title||'';$('#nmDate').textContent=fdate(n.date,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const imgs=newsImgs(n);S.nmList=imgs.map(id=>({assetId:id,caption:n.title}));$('#nmGrid').classList.toggle('noimg',!imgs.length);$('#newsModal article').classList.toggle('wide',!!imgs.length);
  $('#nmImgs').innerHTML=imgs.map((id,i)=>`<button type="button" class="nmi${i?'':' first'}" data-nmi="${i}" aria-label="Open photo ${i+1} of ${imgs.length}"><img src="${blob(id)}" alt=""></button>`).join('');$('#nmBody').innerHTML=paras(n.body);$('#newsModal').classList.remove('hide');$('#nmClose').focus()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-news]');if(b)openNews(b.dataset.news)});
$('#newsAll').addEventListener('click',()=>{S.newsAll=!S.newsAll;renderHomeNews()});
const closeNews=()=>$('#newsModal').classList.add('hide');$('#nmImgs').addEventListener('click',e=>{const b=e.target.closest('[data-nmi]');if(b)openLb(S.nmList,+b.dataset.nmi)});$('#nmClose').addEventListener('click',closeNews);
$('#newsModal').addEventListener('click',e=>{if(e.target.id==='newsModal')closeNews()});addEventListener('keydown',e=>{if(e.key==='Escape')closeNews()});

const baseOf=t=>(Array.isArray(t.basePlayers)?t.basePlayers:[]).map((p,i)=>({id:p.id||'b'+i,num:p.num??'',name:p.name||'',position:p.position||''}));
const regDiv=(x,sid)=>team(x.teamId)?.divisionId||x.e.divisionId||'';
function renderAll(){renderPublic();if(typeof renderAdmin==='function')renderAdmin()}

/* ---------- navigation: the one list every menu is built from ---------- */
const NAVDEF=[['home','Home'],['schedule','Schedule'],['standings','Standings'],['playoffs','Playoffs'],['teams','Teams'],['freeagents','Free agents'],['register','Register'],['gallery','Gallery'],['archive','Past seasons']];
function navItems(src){const saved=Array.isArray(src)?src:Array.isArray(S.settings.nav)?S.settings.nav:[],out=[];
  saved.forEach(n=>{const d=NAVDEF.find(x=>x[0]===n?.id);if(d&&!out.some(o=>o.id===d[0]))out.push({id:d[0],label:String(n.label||'').trim().slice(0,30)||d[1],on:d[0]==='home'||n.on!==false})});
  NAVDEF.forEach(([id,label])=>{if(!out.some(o=>o.id===id))out.push({id,label,on:true})});return out}
const pageOn=id=>id==='team'?pageOn('teams'):(navItems().find(n=>n.id===id)?.on??true);
function renderNav(){const items=navItems().filter(n=>n.on),links=items.map(n=>`<a href="#${n.id}" data-p="${n.id}">${esc(n.label)}</a>`).join('');
  $('#nav').innerHTML=links;$('#footNav').innerHTML=items.map(n=>`<li><a href="#${n.id}" data-p="${n.id}">${esc(n.label)}</a></li>`).join('');
  $$('[data-need]').forEach(el=>el.classList.toggle('hide',!pageOn(el.dataset.need)));markNav()}
function markNav(){const cur_=S.page==='team'?'teams':S.page;$$('#nav a,#footNav a,.fadmin,.frules').forEach(a=>(a.dataset.p||a.getAttribute('href').replace(/^#/,''))===cur_?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))}

const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
async function hashPw(pw,salt,iter){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:iter,hash:'SHA-256'},k,256);return b64(bits)}
const newSalt=()=>b64(crypto.getRandomValues(new Uint8Array(16)));
/* ---------- routing ---------- */
function route(){let h=location.hash.slice(1)||document.body.dataset.page||'home';
  if(!here(pageOf(h))&&PAGEFILE[pageOf(h)]){location.replace(hrefFor(h));return}
  if(h==='fa'){S.regMode='fa';S.fafilled=false;h='register';setTimeout(()=>renderRegister(),0)}if(h.startsWith('team-')){S.teamView=h.slice(5);h='team';renderTeamPage()}else if(h==='team')h='teams';if(h!=='admin'&&!PAGES.includes(h))h='home';if(h!=='admin'&&!pageOn(h)&&!S.admin)h='home';S.page=h;
  const adm=h==='admin',open_=!!(adm&&S.admin&&S.unlocked);$('#public').classList.toggle('hide',adm);$('#adminView').classList.toggle('hide',!open_);$('#adminGate').classList.toggle('hide',!adm||open_);if(adm&&!open_)(typeof renderGate==='function'&&renderGate());
  PAGES.forEach(p=>$('#p-'+p).classList.toggle('hide',p!==h));
  markNav();chips();queueLines();
  window.scrollTo(0,0)}
addEventListener('hashchange',route);

/* ---------- writes ---------- */
const msg=(form,t,bad)=>{const m=form.querySelector('.aMsg')||form.querySelector('[role=status]');if(m){m.textContent=t;m.style.color=bad?'var(--bad)':''}};
async function w(fn,form){try{await fn();return true}catch(e){console.error(e);const t=e?.code==='invalid_argument'?'You do not have permission to do that.':e?.code==='quota_exceeded'?'Storage is full: '+(e.message||''):'Could not save, please try again.';form?msg(form,t,true):note(t);return false}}
async function syncTeam(tid,sid){if(!tid)return;const t=team(tid);if(!t)return;
  const ind=S.regs.filter(r=>r.entries&&r.entries[sid]).map(r=>({r,d:decision(r.id+'__'+sid)})).filter(x=>x.d&&x.d.status==='approved'&&x.d.teamId===tid).map(x=>({id:x.r.id,num:x.d.num??'',name:x.r.name||'Player',position:x.r.position||'',reg:true}));
  const players=[...baseOf(t),...ind];
  if(JSON.stringify(players)!==JSON.stringify(t.players||[])){await db.doc('teams/'+tid).update({players});t.players=players}}
function setLocalDecision(id,data){const i=S.decisions.findIndex(d=>d.id===id);const v={id,...data};if(i<0)S.decisions.push(v);else S.decisions[i]=v}

/* bracket: move winners and losers forward, settle the grand-final reset */
async function advance(bid){const ms=S.matches.filter(m=>m.bracket?.bid===bid).sort((a,b)=>a.bracket.no-b.bracket.no),by=Object.fromEntries(ms.map(m=>[m.id,m]));
  for(const m of ms){const upd={};
    if(m.bracket.reset){const g=by[m.bracket.gf];if(g&&g.status==='final'&&winner(g)){if(winner(g)===g.homeId){if(m.status!=='skip')upd.status='skip'}else{if(m.homeId!==g.homeId)upd.homeId=g.homeId;if(m.awayId!==g.awayId)upd.awayId=g.awayId;if(m.status==='skip')upd.status='scheduled'}}else if(m.status==='skip')upd.status='scheduled'}
    else for(const k of['home','away']){const f=m[k+'From'];if(!f||m[k+'Lock'])continue;const s=by[f.m],v=s?(f.r==='W'?winner(s):loser(s)):'';if(v!==(m[k+'Id']||''))upd[k+'Id']=v}
    if(Object.keys(upd).length){await db.doc('matches/'+m.id).update(upd);Object.assign(m,upd)}}}
function seedOrder(P){let a=[1];while(a.length<P){const n=a.length*2+1;a=a.flatMap(s=>[s,n-s])}return a}
function buildBracket({sid,div,type,seeds,bestOf,name}){
  const bid='b'+gid(),out=[],N=seeds.length,k=Math.ceil(Math.log2(N)),P=2**k;
  const mk=(a,b,side,r)=>{if(a.none)return b;if(b.none)return a;const m={id:gid(),seasonId:sid,divisionId:div,bestOf,status:'scheduled',homeId:'',awayId:'',bracket:{bid,name,type,side,r,div}};
    for(const[n,key]of[[a,'home'],[b,'away']]){if(n.team)m[key+'Id']=n.team;else m[key+'From']={m:n.m,r:n.r}}out.push(m);return{match:m.id}};
  const W=n=>n.match?{m:n.match,r:'W'}:n,L=n=>n.match?{m:n.match,r:'L'}:{none:true};
  const order=seedOrder(P),seed=s=>s<=N?{team:seeds[s-1]}:{none:true};
  const R=[null,[]];for(let i=0;i<P/2;i++)R[1].push(mk(seed(order[2*i]),seed(order[2*i+1]),'W',1));
  for(let r=2;r<=k;r++){R[r]=[];for(let i=0;i<R[r-1].length/2;i++)R[r].push(mk(W(R[r-1][2*i]),W(R[r-1][2*i+1]),'W',r))}
  const label=(m)=>{const b=m.bracket;if(b.side==='W')return type==='single'?(k-b.r===0?'Final':k-b.r===1?'Semifinals':k-b.r===2?'Quarterfinals':'Round '+b.r):(b.r===k?'Winners final':'Winners round '+b.r);if(b.side==='L')return 'Losers round '+b.r;return b.reset?'Grand final (if needed)':'Grand final'};
  const top=R[k][0];
  if(type==='single'){const f=out.find(m=>m.id===top.match);if(f)f.bracket.final=true}
  else{let lb=[],lr=1;for(let i=0;i<Math.floor(R[1].length/2);i++)lb.push(mk(L(R[1][2*i]),L(R[1][2*i+1]),'L',lr));
    for(let r=2;r<=k;r++){lr++;const wr=R[r];lb=lb.map((n,i)=>mk(W(n),L(wr[r%2?wr.length-1-i:i]),'L',lr));if(r<k){lr++;const nb=[];for(let i=0;i<lb.length/2;i++)nb.push(mk(W(lb[2*i]),W(lb[2*i+1]),'L',lr));lb=nb}}
    const lw=lb.length?W(lb[0]):L(top);const maxL=Math.max(0,...out.filter(m=>m.bracket.side==='L').map(m=>m.bracket.r));
    const lf=out.filter(m=>m.bracket.side==='L'&&m.bracket.r===maxL);if(lf.length===1)lf[0].round='Losers final';
    const gf=mk(W(top),lw,'GF',1);const g=out.find(m=>m.id===gf.match);
    if(g){g.bracket.final=true;out.push({id:gid(),seasonId:sid,divisionId:div,bestOf,status:'scheduled',homeId:'',awayId:'',bracket:{bid,name,type,side:'GF',r:2,div,reset:true,gf:g.id,final:true}})}}
  const lrs=[...new Set(out.filter(m=>m.bracket.side==='L').map(m=>m.bracket.r))].sort((a,b)=>a-b);out.forEach(m=>{if(m.bracket.side==='L')m.bracket.r=lrs.indexOf(m.bracket.r)+1});
  out.forEach(m=>{if(!m.round)m.round=label(m)});
  // play order: a match comes after every match that feeds it
  const by=Object.fromEntries(out.map(m=>[m.id,m])),stage=m=>m._st??=1+Math.max(0,...['homeFrom','awayFrom'].map(k=>m[k]?stage(by[m[k].m]):0),m.bracket.reset?stage(by[m.bracket.gf]):0);
  out.forEach(stage);out.sort((a,b)=>a._st-b._st||(a.bracket.side==='L')-(b.bracket.side==='L')||a.bracket.r-b.bracket.r);out.forEach((m,i)=>m.bracket.no=i+1);
  return out}

document.addEventListener('click',e=>{const b=e.target.closest('[data-confirm]');if(!b)return;if(b.dataset.armed){delete b.dataset.armed;return}e.stopImmediatePropagation();e.preventDefault();const t=b.textContent;b.dataset.armed='1';b.textContent='Click again to confirm';setTimeout(()=>{if(b.isConnected&&b.dataset.armed){delete b.dataset.armed;b.textContent=t}},3500)},true);

/* ---------- public events ---------- */
const calShift=n=>{const d=pdate(S.calDay||today());d.setDate(d.getDate()+n);S.calDay=ymd(d);S.calAuto=false;renderSchedule()};
$('#cal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const k=b.dataset.cal;
  if(b.dataset.day){S.calDay=b.dataset.day;S.calAuto=false;renderSchedule();$(`#cal [data-day="${S.calDay}"]`)?.focus();if(innerWidth<900)$('#dayBox').scrollIntoView({behavior:'smooth',block:'start'});return}
  if(k==='prev'||k==='next'){calShift(k==='prev'?-1:1);$(`#cal [data-cal="${k}"]`)?.focus();return}
  if(k==='today')S.calDay=today();
  if(k==='pg'||k==='ng'){const ds=S.calDays||[];S.calDay=(k==='pg'?[...ds].reverse().find(d=>d<S.calDay):ds.find(d=>d>S.calDay))||S.calDay}
  S.calAuto=false;renderSchedule();$(`#cal [data-cal="${k}"]:not([disabled])`)?.focus()});
$('#cal').addEventListener('keydown',e=>{if(!e.target.closest('#wkd')||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();calShift(e.key==='ArrowLeft'?-1:1);$(`#cal [data-day="${S.calDay}"]`)?.focus()});
{let sx=null,sy=0;$('#cal').addEventListener('touchstart',e=>{if(!e.target.closest('#wkd'))return;sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 $('#cal').addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))calShift(dx<0?Math.max(1,Math.round(-dx/70)):-Math.max(1,Math.round(dx/70)))},{passive:true})}
$('#dayBox').addEventListener('click',e=>{const b=e.target.closest('[data-jump]');if(!b)return;S.calDay=b.dataset.jump;S.calAuto=false;S.calMonth=S.calDay.slice(0,7);renderSchedule()});
document.addEventListener('click',e=>{const b=e.target.closest('.divChips button');if(!b)return;S.div[b.closest('.divChips').dataset.for]=b.dataset.d;renderPublic()});
$('#galSeason').addEventListener('change',e=>{S.gal=e.target.value;renderGallery()});
document.addEventListener('click',e=>{const a=e.target.closest('[data-album]');if(!a)return;S.album=a.dataset.album;renderGallery();window.scrollTo(0,0)});
$('#galBack').addEventListener('click',()=>{S.album='';renderGallery()});
$('#regDiv').addEventListener('change',()=>{regTeamOptions();$('#codeWrap').classList.toggle('hide',!realTeam($('#regTeam').value))});$('#regTeam').addEventListener('change',e=>$('#codeWrap').classList.toggle('hide',!realTeam(e.target.value)));
$('#regMode').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(!b)return;S.regMode=b.dataset.m;renderRegister();setTimeout(()=>{const f=S.regMode==='player'?$('#regForm'):$('#tForm');(f.hidden?$('#regBack'):f.querySelector('input,select'))?.focus()},0)});
$('#regBack').addEventListener('click',()=>{S.regMode='';S.editing=false;S.tediting=false;renderRegister();$('#regMode button')?.focus()});
/* required fields: everything except notes */
const realTeam=v=>!!v&&v!=='__any';
function fieldName(el){const l=el.closest('label');if(!l)return el.name;if(el.type==='checkbox')return'agreeing to the rules';const t=[...l.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());return(t?t.textContent:el.name).trim()}
function checkForm(f){const miss=[];let first=null;f.querySelectorAll('.invalid').forEach(x=>x.classList.remove('invalid'));
  f.querySelectorAll('input,select,textarea').forEach(el=>{if(!el.required||el.disabled||el.closest('.hide,[hidden]'))return;let ok=el.type==='checkbox'?el.checked:String(el.value).trim()!=='';
    if(ok&&el.type==='email')ok=/^\S+@\S+\.\S+$/.test(el.value.trim());if(ok&&el.type==='tel')ok=(el.value.match(/\d/g)||[]).length>=7;
    if(!ok){el.classList.add('invalid');el.setAttribute('aria-invalid','true');miss.push(fieldName(el));first??=el}else el.removeAttribute('aria-invalid')});
  if(first)first.focus();return miss}
const missMsg=miss=>'Please fill in: '+miss.join(', ')+'.';
document.addEventListener('input',e=>{if(e.target.classList?.contains('invalid')){e.target.classList.remove('invalid');e.target.removeAttribute('aria-invalid')}});
document.addEventListener('change',e=>{if(e.target.classList?.contains('invalid')){e.target.classList.remove('invalid');e.target.removeAttribute('aria-invalid')}});
function openLb(list,i){S.lb=list;S.lbi=i;showLb();$('#lightbox').classList.remove('hide');$('#lbClose').focus()}
function showLb(){const p=S.lb[S.lbi];if(!p)return;$('#lbImg').src=blob(p.assetId);$('#lbImg').alt=p.caption||'Photo';$('#lbCap').textContent=[p.caption,album(p.albumId)?.name,season(p.seasonId||album(p.albumId)?.seasonId)?.name].filter(Boolean).join(' · ')}
const closeLb=()=>$('#lightbox').classList.add('hide');
document.addEventListener('click',e=>{const b=e.target.closest('[data-lb]');if(!b)return;const set=b.dataset.set,list=set==='gal'?S.galList:set==='home'?S.homeList:S.photos.filter(p=>p.seasonId===set||album(p.albumId)?.seasonId===set);openLb(list,+b.dataset.lb)});
$('#lbClose').onclick=closeLb;$('#lbPrev').onclick=()=>{S.lbi=(S.lbi-1+S.lb.length)%S.lb.length;showLb()};$('#lbNext').onclick=()=>{S.lbi=(S.lbi+1)%S.lb.length;showLb()};
$('#lightbox').addEventListener('click',e=>{if(e.target.id==='lightbox')closeLb()});
addEventListener('keydown',e=>{if($('#lightbox').classList.contains('hide'))return;if(e.key==='Escape')closeLb();if(e.key==='ArrowLeft')$('#lbPrev').click();if(e.key==='ArrowRight')$('#lbNext').click()});

const meBase=()=>{const b=S.me?JSON.parse(JSON.stringify(S.me)):{};delete b.id;return b};
async function saveMe(doc,m,ok){try{await db.doc('regs/'+S.uid).set(doc);S.me={id:S.uid,...doc};m.textContent=ok;return true}catch(err){m.style.color='#111';m.textContent=err?.code==='invalid_argument'?'Could not save. Please refresh the page and try again.':'Could not save, please try again.';return false}}
$('#regForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,c=cur(),m=f.querySelector('.rmsg');m.style.color='';
  if(!db||!S.uid){m.textContent='Could not reach the league server. Please refresh the page.';return}
  {const miss=checkForm(f);if(miss.length){m.textContent=missMsg(miss);return}}
  const tid=realTeam(f.teamId.value)?f.teamId.value:'',t=team(tid),code=normCode(f.code.value);
  if(tid){if(!t?.codeHash){m.textContent="This team isn't taking sign-ups by code yet. Choose Any team, or ask the league for help.";return}
    if(!code){m.textContent='Enter the team code from your captain or the league.';return}
    m.textContent='Checking the code…';let okc=false;try{okc=await hashPw(code,t.codeSalt,t.codeIter||60000)===t.codeHash}catch{}
    if(!okc){m.textContent="That team code isn't right. Check it with your captain or the league.";return}}
  const base=meBase(),entries=base.entries||{},prev=entries[c.id];
  entries[c.id]={code:tid?code:'',teamId:tid,divisionId:multi(c.id)?(team(tid)?.divisionId||f.divisionId.value):'',notes:f.notes.value.trim(),at:prev?.at||new Date().toISOString()};
  const doc={...base,name:f.name.value.trim(),email:f.email.value.trim(),phone:f.phone.value.trim(),position:f.position.value,skill:f.skill.value,entries,updatedAt:new Date().toISOString()};
  $('#regBtn').disabled=true;m.textContent='Saving…';
  if(await saveMe(doc,m,tid?`You're on the ${t.name} roster!`:(prev?'Changes saved.':'You are registered! An admin will place you on a team.'))){
    try{const j=(S.joins||[]).find(x=>x.id===S.uid),seasons={...(j?.seasons||{})};if(tid)seasons[c.id]={teamId:tid,name:doc.name,position:doc.position,num:prev?.num??'',at:new Date().toISOString()};else delete seasons[c.id];
      await db.doc('joins/'+S.uid).set({seasons});if(j)j.seasons=seasons;else S.joins.push({id:S.uid,seasons})}catch{m.textContent='Saved, but joining the roster failed. Please try again.'}
    S.editing=false;f.code.value='';renderAll()}
  $('#regBtn').disabled=false});
function parseRoster(t){return t.split('\n').map(l=>l.trim()).filter(Boolean).slice(0,40).map(l=>{const[n,...p]=l.split(/\s*[,–-]\s*/);return{name:n.slice(0,80),position:p.join(', ').slice(0,40)}})}
$('#tForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,c=cur(),m=f.querySelector('.rmsg');m.style.color='';
  if(!db||!S.uid){m.textContent='Could not reach the league server. Please refresh the page.';return}
  {const miss=checkForm(f);if(miss.length){m.textContent=missMsg(miss);return}}if(!parseRoster(f.roster.value).length){f.roster.classList.add('invalid');m.textContent='Add at least one player to the roster.';return}
  if(!f.agree.checked){m.textContent='Please agree to the league rules.';return}
  const base=meBase(),te=base.teamEntries||{},prev=te[c.id];
  te[c.id]={teamName:f.teamName.value.trim().slice(0,60),divisionId:multi(c.id)?f.divisionId.value:'',color:f.color.value,captain:f.captain.value.trim(),email:f.email.value.trim(),phone:f.phone.value.trim(),roster:parseRoster(f.roster.value),notes:f.notes.value.trim(),at:prev?.at||new Date().toISOString()};
  const doc={...base,name:base.name||f.captain.value.trim(),email:base.email||f.email.value.trim(),phone:base.phone||f.phone.value.trim(),teamEntries:te,updatedAt:new Date().toISOString()};
  $('#tBtn').disabled=true;m.textContent='Saving…';if(await saveMe(doc,m,prev?'Changes saved.':'Your team is registered! An admin will confirm it.')){S.tediting=false;renderRegister()}$('#tBtn').disabled=false});
document.addEventListener('click',async e=>{const id=e.target.id;if(!['regEdit','regWithdraw','tEdit','tWithdraw'].includes(id))return;const c=cur();
  if(id==='regEdit'){S.editing=!S.editing;renderRegister()}
  if(id==='tEdit'){S.tediting=!S.tediting;renderRegister()}
  if(id==='regWithdraw'||id==='tWithdraw'){const base=meBase(),key=id==='regWithdraw'?'entries':'teamEntries';if(base[key])delete base[key][c.id];
    try{await db.doc('regs/'+S.uid).set(base);S.me={id:S.uid,...base};if(id==='regWithdraw'){const j=(S.joins||[]).find(x=>x.id===S.uid);if(j?.seasons?.[c.id]){const seasons={...j.seasons};delete seasons[c.id];await db.doc('joins/'+S.uid).set({seasons});j.seasons=seasons}}S.filled=false;S.tfilled=false;renderAll();note(id==='regWithdraw'?'You have withdrawn.':'Your team registration was withdrawn.');setTimeout(()=>note(''),3000)}catch{note('Could not withdraw, please try again.')}}
});

const normCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
/* ---------- start ---------- */
renderAll();route();
(async()=>{
  db=await claude.use('db');user=await claude.use('user');
  if(!db){note('Could not reach the league server. Please refresh the page.');renderAll();return}
  try{S.admin=(await user?.canEdit())??false}catch{}
  try{S.uid=await user?.id()}catch{}
  try{S.owner=(await user?.isOwner())??false}catch{}
  try{S.email=((await user?.email())||'').trim().toLowerCase()||null}catch{}
  renderNav();
  if(S.admin){try{assets=await claude.use('assets')}catch{}}
  let timer=setTimeout(()=>note('Still connecting to league data…'),10000);const done=()=>{clearTimeout(timer);if($('#note').textContent.startsWith('Still'))note('')};
  let queued=false;const rr=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;renderAll()})};
  const sub=(path,key)=>db.collection(path).onSnapshot(s=>{S[key]=s.docs.map(d=>({id:d.id,...d.data()}));if(!s.metadata.fromCache)done();rr()},()=>{done();note('Some league data could not be loaded.')});
  ['seasons','teams','matches','photos','albums','decisions','news','joins','freeagents','partners'].forEach(k=>sub(k,k));
  db.doc('settings/league').onSnapshot(s=>{S.settings=s.exists?{...s.data()}:{};if(!S.heroDirty)S.heroDraft=null;if(S.page&&S.page!=='admin'&&!pageOn(S.page)&&!S.admin)route();rr()},()=>{});
  if(S.admin){sub('regs','regs');sub('teamcodes','teamcodes');db.doc('adminlock/main').onSnapshot(s=>{S.lock=s.exists?{...s.data()}:null;S.lockLoaded=true;if(typeof checkUnlock==='function')checkUnlock();if(S.page==='admin')route()},()=>{S.lockLoaded=true;if(S.page==='admin')route()})}else{S.lockLoaded=true}
  if(S.uid)db.doc('regs/'+S.uid).onSnapshot(s=>{S.me=s.exists?{id:S.uid,...s.data()}:null;rr()},()=>{});
  route();
})();

(function(){'use strict';
var D=null,view=document.getElementById('view');
var PN={facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube',x:'X'},PA={facebook:'FB',instagram:'IG',tiktok:'TT',youtube:'YT',x:'X'},PL=['facebook','instagram','tiktok','youtube','x'];
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function S(k,d){try{var v=localStorage.getItem('sm.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}}
function W(k,v){try{localStorage.setItem('sm.'+k,JSON.stringify(v))}catch(e){}}
function toast(m){var t=$('toast');t.textContent=m;t.className='show';clearTimeout(toast.h);toast.h=setTimeout(function(){t.className=''},2400)}
function n(x){if(x==null||x==='')return '–';x=+x;return x>=1e6?(x/1e6).toFixed(1).replace('.0','')+'M':x>=1e4?Math.round(x/1e3)+'K':x>=1e3?(x/1e3).toFixed(1).replace('.0','')+'K':String(x)}
function nonum(){return '<b class="nonum">No numbers yet</b>'}
function brand(id){return (D.brands||[]).filter(function(b){return b.id===id})[0]||{name:id,colour:'#555'}}
function bpill(id){var b=brand(id);return '<span class="pill" style="background:'+b.colour+'">'+esc(b.name)+'</span>'}
function plats(list){return '<span class="plats">'+PL.map(function(p){return '<span class="pf '+p+((list||[]).indexOf(p)<0?' off':'')+'" title="'+PN[p]+'">'+PA[p]+'</span>'}).join('')+'</span>'}
/* every booked time is Sydney time, so "now" is Sydney time too, whatever the phone's own clock zone is */
function syd(d){try{return (d||new Date()).toLocaleString('sv-SE',{timeZone:'Australia/Sydney'}).slice(0,16).replace(' ','T')}catch(e){var x=d||new Date();return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2)+'T'+('0'+x.getHours()).slice(-2)+':'+('0'+x.getMinutes()).slice(-2)}}
function today(){return syd().slice(0,10)}
function dayOf(at){var d=new Date(at);return isNaN(d)?'':syd(d).slice(0,10)}
function ahead(r){return r.date+'T'+(r.time||'23:59')>syd()}
function addDays(iso,k){var d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+k);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
var DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],DOWL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function pd(iso){return new Date(iso+'T12:00:00')}
function dow(iso){return DOW[pd(iso).getDay()]}
function dlabel(iso,long){var d=pd(iso);return (long?DOWL:DOW)[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]}
function weekStart(iso){return addDays(iso,-((pd(iso).getDay()+6)%7))}
function t12(t){if(!t)return '';var h=+t.slice(0,2),m=t.slice(3);return (h%12||12)+(m!=='00'?':'+m:'')+(h<12?' am':' pm')}
var filt=S('brand','all');
function mine(x){return filt==='all'||x.brand===filt}
function dec(){return S('decisions',{})}
function setDec(id,v){var d=dec();if(v)d[id]=v;else delete d[id];W('decisions',d)}
function doneTasks(){return S('done',{})}
/* only clips that passed the gate are shown; bins are remembered for good */
function binned(){var b=S('binned',null)||{};return {ids:b.ids||[],clip_ids:b.clip_ids||[],map:b.map||{}}}
function isBinned(a){var b=binned(),sb=(D&&D.binned_clip_ids)||[];return b.ids.indexOf(a.id)>=0||!!(a.clip_id&&(b.clip_ids.indexOf(a.clip_id)>=0||sb.indexOf(a.clip_id)>=0))}
function addBinned(id){var b=binned(),a=((D&&D.approve_queue)||[]).filter(function(x){return x.id===id})[0],cid=(a&&a.clip_id)||b.map[id]||'';
  if(b.ids.indexOf(id)<0)b.ids.push(id);if(cid&&b.clip_ids.indexOf(cid)<0)b.clip_ids.push(cid);if(cid)b.map[id]=cid;W('binned',b)}
function undo(id){var u=S('undone',{});u[id]=new Date().toISOString();W('undone',u);setDec(id,null);delBinned(id)}
function delBinned(id){var b=binned(),cid=b.map[id]||'';b.ids=b.ids.filter(function(x){return x!==id});if(cid){b.clip_ids=b.clip_ids.filter(function(x){return x!==cid});delete b.map[id]}W('binned',b)}
function clipOf(id){var a=((D&&D.approve_queue)||[]).filter(function(x){return x.id===id})[0];return (a&&a.clip_id)||binned().map[id]||''}
function mmss(sec){sec=Math.max(0,Math.floor(+sec||0));return Math.floor(sec/60)+':'+('0'+sec%60).slice(-2)}
function soundLine(a){var s=a.sound;if(!s||typeof s!=='object')return '';
  if(s.mode==='music_only'){if(!s.song||isNaN(parseFloat(s.start_s)))return '';return 'Sound: music only, '+s.song+' from '+mmss(s.start_s)}
  if(s.mode==='real_sound_only')return s.label?'Sound: '+s.label:'Sound: real thunder, no music';return ''}
function passed(a){return a.gate_pass===true&&(a.kind==='still'||!!soundLine(a))}
function pic(a){return a.cover||a.image_url||''}
function whenTxt(w){var m=String(w||'').match(/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)/);if(m)return dlabel(m[1])+', '+t12(m[2]);m=String(w||'').match(/^(\d{4}-\d\d-\d\d)$/);if(m)return dlabel(m[1]);return w?String(w):'Day and time not set yet'}
function resBadge(a){var w=+a.width,h=+a.height;if(!(w&&h)){var m=String((a.checks||{}).resolution||'').match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);if(m){w=+m[1];h=+m[2]}}
  if(!(w&&h))return '';var big=Math.max(w,h),sm=Math.min(w,h);return big>=3000||sm>=2000?'4K':sm>=700?'HD':''}
function liveQ(){var d=dec();return (D.approve_queue||[]).filter(function(a){return !d[a.id]&&['posted','approved','binned','set_aside'].indexOf(a.status)<0&&!isBinned(a)})}
function waiting(){return liveQ().filter(passed)}
function aiChk(){return liveQ().filter(function(a){return !passed(a)&&mine(a)&&a.ai&&a.video_url}).length}
function fixingN(){return liveQ().filter(function(a){return !passed(a)&&mine(a)}).length}
function openTasks(){var d=doneTasks();return (D.do_this_now||[]).filter(function(t){return !d[t.id]&&t.status!=='done'})}
/* "New" markers: ids the phone has not seen before */
var SHOWN={};
function seenSet(){var s=S('seen',null);if(s===null){s=[];if(S('synced',0)||Object.keys(S('decisions',{})).length)s=['aq-01','aq-02','aq-03','aq-04','aq-05','task-001','task-002','task-003'];W('seen',s)}return s}
function isNew(id){return seenSet().indexOf(id)<0}
function mark(id){if(isNew(id))SHOWN[id]=1;return isNew(id)}
function commitSeen(){var k=Object.keys(SHOWN);if(!k.length)return;var s=seenSet();k.forEach(function(x){if(s.indexOf(x)<0)s.push(x)});W('seen',s.slice(-400));SHOWN={}}
function newPill(id){return mark(id)?'<span class="newp">New</span>':''}
function newCounts(){var wq=waiting().filter(mine).filter(function(a){return isNew(a.id)}).length,tk=openTasks().filter(mine).filter(function(t){return isNew(t.id)}).length;return {approve:wq,today:tk}}
function clean(t){return String(t==null?'':t).replace(/Redgum Revival/gi,'Granite Thunder').replace(/@?redgum\.?revival/gi,'@granitethundermusic')}

/* v3.4: small helpers shared by the new lists */
function dshort(at){var m=String(at||'').match(/^(\d{4})-(\d\d)-(\d\d)/);return m?(+m[3])+' '+MON[+m[2]-1]:''}
function plural(k,w){return k+' '+w+(k===1?'':'s')}
var ALERTS=S('alerts_cache',[]);
function refreshNew(){var c=document.querySelector('.card.wnew');if(!c||cur()!=='today')return;var sec=c.previousElementSibling,t=document.createElement('div');t.innerHTML=whatsNew();if(sec&&sec.classList.contains('sec')){sec.remove()}c.replaceWith.apply(c,Array.prototype.slice.call(t.childNodes))}
function bannerOn(){var b=S('banner',null);return b&&S('banner_off','')!==b.id&&cur()==='today'?b:null}
function whatsNew(){var bn=bannerOn(),l=(Array.isArray(ALERTS)?ALERTS:[]).filter(function(a){return a&&a.title&&!(bn&&String(a.id)===String(bn.id))}).slice(0,5);
  return '<div class="sec">What\'s new'+(l.length?'<small>latest '+l.length+'</small>':'')+'</div><div class="card wnew"><div class="body">'+(l.map(function(a){return '<div class="li"><div class="tm wd">'+esc(dshort(a.at))+'</div><div class="grow"><h3>'+esc(clean(a.title))+'</h3>'+(a.short?'<div class="small muted">'+esc(clean(a.short))+'</div>':'')+'</div></div>'}).join('')||'<div class="empty">Nothing new yet.</div>')+'</div></div>'}

/* ---------- TODAY ---------- */
function vToday(){
  var tasks=openTasks().filter(mine),wq=waiting().filter(mine),td=today(),allq=(D.approve_queue||[]).filter(mine),dc=dec();
  var up=(D.schedule||[]).filter(function(s){return mine(s)&&ahead(s)}).sort(function(a,b){return (a.date+a.time).localeCompare(b.date+b.time)});
  var dt=doneTasks(),doneN=Object.keys(dt).filter(function(k){return dayOf(dt[k])===td}).length+Object.keys(dc).filter(function(k){return dayOf(dc[k].at)===td}).length;
  var tot=doneN+tasks.length+wq.length,pct=tot?Math.round(doneN/tot*100):100;
  var bk=bookedAhead(),b0=bk[0],need=tasks.length+wq.length,wkn=bk.filter(function(r){return r.date<=addDays(td,6)}).length;
  var lateN=lateOnes().length;
  var l1=need?(tasks.length?plural(tasks.length,'job'):'')+(tasks.length&&wq.length?' and ':'')+(wq.length?plural(wq.length,'clip'):'')+(need===1?' needs':' need')+' you.':lateN?plural(lateN,'post')+' to check.':stale()?'Nothing new to approve.':'Nothing needs you.';
  var l2=b0?'Next post '+when(b0).replace(/^T/,'t').replace(',',' at').replace(/(\d) (am|pm)$/,'$1\u00a0$2')+'.':'Nothing is booked yet.';
  var h='<section class="hero home desk'+(wq.length?' hasdeck':'')+'"><div class="ans"><div class="dk'+(tot?'':' clr')+'"><div class="ring" style="--p:'+pct+'"><div>'+(tot?'<b>'+doneN+'/'+tot+'</b>':lateN?'<b>'+lateN+'</b>':'<b>✓</b>')+'</div></div><div><b class="st'+(tot?'':' clr')+'">'+(tot?doneN+' of '+tot+' done today':lateN?'To check':stale()?'Nothing to approve':'All clear')+'</b><div class="sub">'+esc(dlabel(td,true))+'</div></div><div class="syn'+(OFF||stale()?' off':'')+'"><i></i>'+updTxt()+'</div></div>'+oldNote()+
    '<h1>'+esc(l1)+' <em>'+esc(l2)+'</em></h1><p class="say">'+(b0?'<b>'+esc(b0.title)+'</b> goes to '+esc(platName(b0))+' for '+esc(brand(b0.brand).name)+'.'+(bk.length>1?'<span class="aft"> Another '+(bk.length-1)+(bk.length===2?' is':' are')+' booked after it.</span>':''):'Posts show here once a clip is approved and booked.')+'</p>'+(function(l){return l.length?'<button class="ncl ph" data-go="calendar" data-late="'+esc(l[l.length-1].date)+'"><span>'+plural(l.length,'post')+' not confirmed</span> See '+(l.length===1?'it':'them')+' in Calendar →</button>':''})(lateOnes())+
    '<div class="acts"><button class="play2" data-go="'+(wq.length?'approve">Decide now':'calendar">See the calendar')+'</button><button class="ghost2" data-jump="library|Storm clips">Your storm clips</button>'+(function(l){return l.length?'<button class="ncl" data-go="calendar" data-late="'+esc(l[l.length-1].date)+'"><span>'+plural(l.length,'post')+' not confirmed</span> See '+(l.length===1?'it':'them')+' in Calendar →</button>':''})(lateOnes())+'</div></div>'+stageBig()+'<div class="nums">'+kpi(wq.length,1).replace(/<\/div>\s*$/,'<div class="bkd"><b>'+wkn+'</b><span>posts booked, next 7 days</span></div></div>')+'</div>'+'<div class="rest">';
  if(wq.length)h+='</div><div class="nextup deckbig">';
  if(wq.length){var a0=wq[0],a1=wq[1];
    h+='<div class="lab">Swipe to decide<small>1 of '+wq.length+' · tap for sound</small></div><div class="stack">'+(a1?'<div class="cd back"><img src="'+esc(pic(a1))+'" alt=""></div>':'')+deckCard(a0)+'</div>'+
    '<div class="dacts"><button class="no" data-sw="bin" aria-label="Bin">✕</button><button class="un" data-sw="undo" aria-label="Undo"'+(UNDO.length?'':' disabled')+'>↺</button><button class="yes" data-sw="ok" aria-label="Approve">✓</button></div>'+
    '<button class="dlink" data-go-aq="'+esc(a0.id)+'">See full details and caption</button>'}

  if(!wq.length&&UNDO.length)h+='<div class="dacts"><button class="un" data-sw="undo">↺</button></div><div class="sub" style="text-align:center">All decided. Tap ↺ to undo the last one.</div>';
  h+=(wq.length?'</div><div class="rest">':'')+'</div></section>';
  var dn=Object.keys(dc).filter(function(k){return allq.some(function(a){return a.id===k})}).length;
  if(dn)h+='<div class="sendline">'+(D.write_url?sentTxt():'<button class="btn brass full" id="sendDec2">Send '+dn+' decision'+(dn>1?'s':'')+'</button>')+'</div>';
  h+=weekBand();
  h+=stageClips();
  h+=doors(wq.length);
  h+=whatsNew();
  h+='<div class="sec">Do this now'+(tasks.length?'<small>'+tasks.length+' left</small>':'')+'</div>';
  h+=tasks.length?tasks.map(taskCard).join(''):'<div class="card"><div class="empty">'+(wq.length?'No other jobs. Just the '+plural(wq.length,'clip')+' to approve or bin.':'Nothing for you to do right now. New clips will show in Approve.')+'</div></div>';
  if(fixingN())h+='<button class="more" data-go="approve" style="margin-top:12px">Watch the '+plural(fixingN(),'clip')+' being checked</button>';
  h+='<div class="sec">Your content<small>today</small></div>'+pillars(up);
  h+='<div class="sec">Platforms this week<small>Monday to Sunday</small></div><div class="card"><div class="body">'+cadence()+(weekViews()==null?'<div class="small muted">Views this week: no numbers yet.</div>':'')+'</div></div>';
  var best=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views})[0];
  if(best)h+='<div class="sec">Best post so far</div><div class="card"><div class="body"><div class="li">'+(best.cover?'<img class="th" src="'+esc(best.cover)+'" alt="">':'')+'<div class="grow">'+bpill(best.brand)+'<h3 style="margin-top:6px">'+esc(best.title)+'</h3><div class="small muted">'+esc(dlabel(best.date))+' · '+(best.platforms||[]).map(function(x){return PN[x]}).join(', ')+'</div></div><b class="big">'+n(best.views)+'<small>views</small></b></div></div></div>';
  var tips=(D.tips||[]).filter(function(t){return filt==='all'||t.brand==='all'||t.brand===filt});
  if(tips.length)h+='<div class="sec">Good to know<small>'+tips.length+'</small></div><div class="card"><div class="body">'+tips.map(function(t){return '<div class="tip"><b>'+esc(t.title)+'</b><div class="small muted">'+esc(t.text)+'</div></div>'}).join('')+'</div></div>';
  view.innerHTML=h;
  blocks();deckWire();var sd2=$('sendDec2');if(sd2)sd2.onclick=sendDecisions;
  view.querySelectorAll('[data-go-aq]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-go-aq');location.hash='approve';setTimeout(function(){var c=$('c-'+id);if(c)c.scrollIntoView({block:'start'});scrollBy(0,-130)},60)}});
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Caption copied')}});
  view.querySelectorAll('[data-done]').forEach(function(b){b.onclick=function(){var d=doneTasks();d[b.getAttribute('data-done')]=new Date().toISOString();W('done',d);if(D.write_url)sendDecisions();else toast('Ticked off');render()}});
}
var UNDO=[];
/* ---- first screen: the next booked clip, playing, with the week beside it ---- */
function clipFor(r){var t=String(r.title||'').toLowerCase().trim();return (r.clip_id&&(D.clips||[]).filter(function(c){return c.id===r.clip_id})[0])||(D.clips||[]).filter(function(c){return (r.code&&c.code===r.code)||String(c.title||'').toLowerCase().trim()===t})[0]||(D.approve_queue||[]).filter(function(a){return a.video_url&&((r.clip_id&&a.clip_id===r.clip_id)||String(a.title||'').toLowerCase().trim()===t)})[0]||null}
function bookedAhead(){return planRows().filter(function(r){return r.status==='booked'&&r.time&&ahead(r)})}
function when(r){return (r.date===today()?'Today':r.date===addDays(today(),1)?'Tomorrow':dow(r.date)+' '+(+r.date.slice(8)))+', '+t12(r.time)}
function platName(r){var k=pk(r.platform);return PN[k]||r.platform}
function stageBig(){var r=bookedAhead().filter(clipFor)[0],c=r&&clipFor(r);
  if(!c)c=(D.clips||[]).filter(mine)[0];
  if(!c)return '<div class="nextup none"><div class="ncap"><span>Next clip</span><strong>Not booked yet</strong><button class="play2" data-go="calendar">See the plan</button></div></div>';
  var w=r?when(r).split(', '):['Latest','clip'],at=' data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"';
  return '<div class="nextup"><div class="nt"><span>'+(r?(bookedAhead()[0]===r?'Watch it before it goes out':bookedAhead()[1]===r?'Then, the one after':'Next one you can watch'):'From your library')+'</span>'+(r?'<i>'+esc(platName(r))+'</i>':'')+'</div><button class="film"'+at+' aria-label="Play '+esc(c.title)+' with sound"><video src="'+esc(c.video_url)+'" poster="'+esc(pic(c))+'" muted autoplay loop playsinline preload="metadata"></video><img class="hold on" src="'+esc(pic(c))+'" alt=""></button><div class="ncap"><span>'+(r?(bookedAhead()[0]===r?'Next clip':'Next video you can watch'):'From your library')+'</span><strong>'+esc(w[0])+' <br>'+esc(w[1]||'')+'</strong><b>'+esc(c.title)+'</b><i>'+esc((r?platName(r)+' · ':'')+brand(c.brand).name)+'</i><button class="play2"'+at+'>▶ Play with sound</button></div></div>'}
function stageWeek(){var rows=bookedAhead(),end=addDays(today(),6),wk=rows.filter(function(r){return r.date<=end});
  return '<div class="week"><h2>'+(wk.length?plural(wk.length,'post')+' booked, next 7 days':'Nothing booked, next 7 days')+'</h2>'+wk.slice(0,6).map(function(r){var c=clipFor(r),t='<span class="wt"><b>'+esc(when(r)+' · '+platName(r))+'</b><em>'+esc(r.title)+'</em></span>';
    return c?'<button class="wr" data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"><img src="'+esc(pic(c))+'" alt="">'+t+'</button>':'<div class="wr"><span class="noimg">'+esc(PA[pk(r.platform)]||'')+'</span>'+t+'</div>'}).join('')+(rows.length?'<button class="wall" data-go="calendar">'+(wk.length>6?'See all '+wk.length+' in Calendar':'Open Calendar')+'</button>':'')+'</div>'}
function chkReel(){var l=liveQ().filter(function(a){return mine(a)&&a.video_url&&!passed(a)});if(!l.length)return '';
  return '<section class="reel"><h2>'+plural(l.length,'clip')+' being checked</h2><p class="rsub">Nothing is booked yet. These come to you to approve once they pass.</p>'+swh(l.length)+'<div class="rr'+(l.length===5?' r5':'')+'">'+l.map(function(a){return '<button data-play-url="'+esc(a.video_url)+'" data-poster="'+esc(pic(a))+'"><span class="ph2"><img src="'+esc(pic(a))+'" alt=""><u>▶</u></span><b>'+esc(clean(a.title))+'</b><i>'+esc(brand(a.brand).name)+'</i></button>'}).join('')+'</div></section>'}
function stageClips(){var seen={},l=[];bookedAhead().forEach(function(r){var c=clipFor(r);if(!c)return;if(!seen[c.id]){seen[c.id]={c:c,rows:[]};l.push(seen[c.id])}seen[c.id].rows.push(r)});
  if(!l.length)return chkReel();var last=l.reduce(function(a,o){var d=o.rows[o.rows.length-1].date;return d>a?d:a},'');
  return '<section class="reel"><h2>'+plural(l.length,'clip')+' lined up to '+esc(dow(last)+' '+(+last.slice(8))+' '+MON[+last.slice(5,7)-1])+'</h2>'+(function(a,b){return a<b?'<p class="rsub">'+plural(a,'post')+' of the '+b+' booked. The other '+(b-a)+' are clips with no video in the app.</p>':''})(l.reduce(function(a,o){return a+o.rows.length},0),bookedAhead().length)+swh(l.length)+'<div class="rr">'+l.map(function(o){return '<button data-play-url="'+esc(o.c.video_url)+'" data-poster="'+esc(pic(o.c))+'"><span class="ph2"><img src="'+esc(pic(o.c))+'" alt=""><u>▶</u></span><b>'+esc(o.c.title)+'</b>'+o.rows.slice(0,3).map(function(r){return '<i>'+esc(platName(r)+' · '+dow(r.date)+' '+t12(r.time))+'</i>'}).join('')+'</button>'}).join('')+'</div></section>'}
function blocks(){var hero=view.querySelector('.hero.desk'),d=view.querySelector('.doors');if(!hero||!d)return;var els=[].slice.call(view.children);els=els.slice(els.indexOf(d)+1);
  var B=[['Your jobs',/^(Do this now|What.s new|Good to know)/],['How the week is going',/^(Platforms|Best post|Your content)/]],W=B.map(function(x){var w=document.createElement('section');w.className='band b'+(B.indexOf(x)+1);w.innerHTML='<h2>'+x[0]+'</h2><div class="cols"></div>';return w}),cur=null;
  els.forEach(function(el){if(el.classList.contains('sec')){var i=0;for(var q=0;q<B.length;q++)if(B[q][1].test(el.textContent))i=q;cur=document.createElement('div');cur.className='blk';if(B[i][0]==='Good to know')el.classList.add('dup');if(/^Platforms/.test(el.textContent))cur.className+=' tall';W[i].lastChild.appendChild(cur)}if(!cur){cur=document.createElement('div');cur.className='blk';W[0].lastChild.appendChild(cur)}cur.appendChild(el)});
  var j=W[0].lastChild,dn=[].filter.call(j.children,function(b){return /^Do this now/.test(b.textContent)})[0];if(dn)j.insertBefore(dn,j.firstChild);
  W.forEach(function(w){if(w.lastChild.children.length)view.appendChild(w)});
  var n=document.createElement('div');n.className='onward';n.innerHTML='<span>Next</span><button class="play2" data-go="approve">Approve →</button>';view.appendChild(n)}
/* the next 7 days, one column a day (a list on the phone) */
function weekBand(){var bk=bookedAhead(),td=today(),ds=[];for(var i=0;i<7;i++)ds.push(addDays(td,i));var wk=bk.filter(function(r){return r.date<=addDays(td,6)});
  return '<section class="band wkb"><h2>'+(wk.length?plural(wk.length,'post')+' booked, next 7 days':'Nothing booked for the next 7 days')+'</h2><div class="dcs">'+ds.map(function(d){var r=wk.filter(function(x){return x.date===d});
    return '<div class="dc'+(d===td?' now':'')+(r.length?'':' nil')+(r.length&&wk.indexOf(r[0])>4?' pd':'')+'"><div class="dh"><b>'+(d===td?'Today':esc(dow(d)))+'</b><span>'+(+d.slice(8))+'</span></div>'+(r.length?r.map(function(x,q){var c=clipFor(x),mo=(q>2?' xt':q>1?' x2':'')+(wk.indexOf(x)>4?' px':''),t='<span><b>'+esc(t12(x.time)+' · '+platName(x))+'</b><em>'+esc(x.title)+(gap(x)?'<u class="gapw">'+GAPTXT+'</u>':'')+'</em></span>';return c?'<button class="dr'+mo+'" data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"><img src="'+esc(pic(c))+'" alt="">'+t+'</button>':'<div class="dr'+mo+'"><i class="noimg">'+esc(PA[pk(x.platform)]||'')+'</i>'+t+'</div>'}).join('')+(r.length>2?'<button class="dmore'+(r.length>3?'':' d3')+'" data-go="calendar"><span class="m3">'+(r.length-3)+' more this day</span><span class="m2">'+(r.length-2)+' more this day</span></button>':''):'<p>'+(d===td?'Nothing more today':'Nothing booked')+'</p>')+'</div>'}).join('')+'</div><button class="wall" data-go="calendar">'+(bk.length>1?'See all '+bk.length+' in Calendar':'Open Calendar')+'</button></section>'}
/* doors: the main parts, each with a live piece of its own content */
function doors(w){var td=today(),bk=bookedAhead(),mx=1,ct=[];for(var i=0;i<7;i++){var d=addDays(td,i),k=bk.filter(function(r){return r.date===d}).length;mx=Math.max(mx,k);ct.push([dow(d).slice(0,2),k])}
  var th=[];(D.clips||[]).filter(mine).forEach(function(c){if(th.length<4&&pic(c))th.push(pic(c))});
  var best=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views})[0];
  function dr(go,top,t,p){return '<button class="door" data-go="'+go+'"><div class="dtp">'+top+'</div><h3>'+t+'</h3><p>'+p+'</p></button>'}
  return '<section class="band doors"><h2>Where do you want to look?</h2><div class="drs">'+
   dr('approve','<div class="two"><span><b>'+(w||fixingN())+'</b>'+(w||!fixingN()?'to approve':'being checked')+'</span></div>','Approve',w?'Watch each clip, then say yes or bin it.':'No clips waiting for your OK right now. '+(fixingN()?plural(fixingN(),'clip')+(fixingN()===1?' is':' are')+' being checked and will show here when they pass.':''))+
   dr('calendar','<div class="bars">'+ct.map(function(c){return '<i style="--h:'+Math.round(c[1]/mx*100)+'%"><b>'+(c[1]||'')+'</b><u></u><s>'+c[0]+'</s></i>'}).join('')+'</div>','Calendar',bk.length+' booked, plus what is suggested next.')+
   dr('library','<div class="ths">'+th.map(function(x){return '<img src="'+esc(x)+'" alt="">'}).join('')+'</div>','Library',songCount()+' songs, your AI videos and storm clips.')+
   dr('stats','<div class="two sand"><span><b>'+(best?n(best.views):(D.posted||[]).filter(mine).length)+'</b>'+(best?'views on your best post':'posts out, no view numbers yet')+'</span></div>','Growth',best?'Your best is '+esc(best.title)+'. See what to do next.':'What is working and the best days to post.')+'</div></section>'}
/* laptop side bar: every page, grouped, with the current one lit */
var SIDE=[['today','Today','M4 11l8-7 8 7v9h-5v-6H9v6H4z',[]],['approve','Approve','M5 4h14v16H5zM10 9l5 3-5 3z',[]],
 ['calendar','Calendar','M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',[['Booked and','Booked, suggested'],['Posted log','Posted log'],['Made, never','Made, never posted']]],
 ['library','Library','M9 18V6l10-2v12M9 18a2.5 2.5 0 11-2.5-2.5M19 16a2.5 2.5 0 11-2.5-2.5',[['AI videos','AI videos'],['Storm clips','Storm clips'],['Albums','Albums'],['Songs','Songs']]],
 ['stats','Growth','M4 19h16M7 16v-5M12 16V6M17 16v-8',[['Your posting','Posting times'],['Quality & fault','Fault gates'],['Best days','Best days to post'],['Faces or','Faces test'],['Views by','Views by account'],['Posts by platform','Platforms'],['Comments','Comments']]]];
var SUB='',JT=0,JY=-1e9;
function secOf(k){return k?[].filter.call(view.querySelectorAll('.sec:not(.dup)'),function(e){return e.textContent.indexOf(k)===0})[0]:null}
function side(){var el=$('side');if(!el){el=document.createElement('nav');el.id='side';el.setAttribute('aria-label','pages');document.body.appendChild(el);
    el.onclick=function(e){var b=e.target.closest('[data-side]');if(!b)return;if(b.getAttribute('data-side')==='acc'){accounts();return}var p=b.getAttribute('data-side').split('|');jump(p[0],p[1])}}
  var c=cur(),w=waiting().length;el.innerHTML='<div class="sb"><span class="logo"><svg viewBox="0 0 24 24"><path d="M4 17V7l8 5-8 5zM13 17V7l8 5-8 5z"/></svg></span><b>Social Manager</b></div>'+SIDE.map(function(g){var a=g[0]===c;function bt(k,l,cl,ic){var on=a&&SUB===k;return '<button data-side="'+g[0]+'|'+k+'" class="'+cl+(on?' on':'')+'"'+(on?' aria-current="page"':'')+'>'+ic+l+(g[0]==='approve'&&w?'<em>'+w+'</em>':'')+'</button>'}
    return '<div class="grp'+(a?' act':'')+'">'+bt('',g[1],'mn','<svg viewBox="0 0 24 24"><path d="'+g[2]+'"/></svg>')+g[3].map(function(x){return bt(x[0],x[1],'sbp','')}).join('')+'</div>'}).join('')+'<div class="grp"><button class="mn" data-side="acc"><svg viewBox="0 0 24 24"><path d="M9 11a3 3 0 100-6 3 3 0 000 6M3 19c.8-3.4 3-5 6-5s5.200 1.600 6 5M17 11a2.400 2.400 0 100-4.800M16 14c2.600 0 4.400 1.500 5 4.500"/></svg>Your accounts</button></div>'}
function jump(t,k){var f=function(){var e=secOf(k),of=filt;if(!e&&k&&of!=='all'){filt='all';render();e=secOf(k);if(e){W('brand',filt);toast('Showing all accounts')}else{filt=of;render()}}if(e){var h=document.querySelector('.hd').offsetHeight;JY=Math.min(document.documentElement.scrollHeight-innerHeight,Math.max(0,e.getBoundingClientRect().top+scrollY-h-14));scrollTo(0,JY)}else scrollTo(0,0);SUB=e?k:'';JT=Date.now();side()};if(cur()!==t){location.hash=t;setTimeout(f,60)}else f()}
addEventListener('scroll',function(){if(Date.now()-JT<500||innerWidth<1000||!D||(SUB&&Math.abs(scrollY-JY)<120))return;JY=-1e9;var c=cur(),best='';var bt=-1e9;SIDE.forEach(function(g){if(g[0]===c)g[3].forEach(function(x){var e=secOf(x[0]);if(e){var t=e.getBoundingClientRect().top;if(t<240&&t>bt){bt=t;best=x[0]}}})});if(best!==SUB){SUB=best;side()}},{passive:true});
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-jump]');if(b){var p=b.getAttribute('data-jump').split('|');jump(p[0],p[1])}});
/* storm clips go black between flashes: hold the bright cover over the dark stretches (the full clip still plays in the player) */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-late]');if(b)selDay=b.getAttribute('data-late')},true);
var HC=null;
function lum(el){try{if(!HC){HC=document.createElement('canvas');HC.width=9;HC.height=16}var x=HC.getContext('2d',{willReadFrequently:true});x.drawImage(el,0,0,9,16);var d=x.getImageData(0,0,9,16).data,t=0;for(var i=0;i<d.length;i+=4)t+=.3*d[i]+.59*d[i+1]+.11*d[i+2];return t/144}catch(e){return -1}}
function holds(){if(document.hidden)return;[].forEach.call(document.querySelectorAll('.hero.desk .film, #deck'),function(f){var v=f.querySelector('video'),im=f.querySelector('.hold');if(!v||!im||v.readyState<2||!im.complete||!im.naturalWidth)return;
  var h=v._h||(v._h={p:lum(im),m:0,l:0,t:0,b:0});if(v.currentTime<h.t-.5)h.l=1;h.t=v.currentTime;var y=lum(v);if(y<0||h.p<0)return;h.m=Math.max(h.m,y);var ref=h.l?Math.min(h.p,h.m):h.p;
  if(y<ref*.75){h.b=0;im.classList.add('on')}else if(y>ref*.8&&++h.b>5)im.classList.remove('on')})}
setInterval(function(){holds();[].forEach.call(document.querySelectorAll('.hero.desk .film video, #deck video'),function(v){if(!v._r&&v.requestVideoFrameCallback){v._r=1;(function n(){v.requestVideoFrameCallback(function(){holds();if(v.isConnected)n()})})()}})},80);
var LAY={calendar:{side:/^@/,bands:[[null,[/^Booked and/],'one'],['What has gone out, and what is made',[/^Posted log/,/^Made, never/],'']]},
 library:{bands:[['Videos',[/^AI videos/,/^Storm clips/],'vids'],['Music',[/^Albums/,/^Songs/],'mus']]},
 stats:{side:/^Your winner/,bands:[['What to do next',[/^Best days/,/^Your posting/,/^Quality & fault/,/^Booked, next/,/^Learn/,/^Faces/],'todo'],['Your numbers',[/^Views by/,/^Posts by/,/^Top posts/,/^Comments/],'']]},
 approve:{bands:[['Clips to decide',[/^@/],'aqs'],[null,[/^You decided/],'one']]}};
function vidHint(){var v=view.querySelector('.vids .cols');if(!v)return;var k=v.querySelector('.kst .sec small'),n=v.querySelectorAll('.vc,.li.mk').length;if(n>2)v.insertAdjacentHTML('beforebegin',swh(n,k?' · '+esc(k.textContent.replace(/never/,'storm clips never')):''))}
function lay(pg){var L=LAY[pg],hero=view.querySelector('.hero');if(!L||!hero)return;hero.classList.add('pg');var bl=[],c=null;
  [].slice.call(view.children).forEach(function(e){if(e===hero)return;if(e.classList.contains('eye')){e.remove();return}if(e.classList.contains('band')){bl.push({k:'#',e:e,own:1});c=null;return}if(e.classList.contains('sec')){c=document.createElement('div');c.className='blk'+(/^AI videos/.test(e.textContent)?' kai':/^Storm clips/.test(e.textContent)?' kst':'');bl.push({k:e.textContent,e:c})}else if(!c){c=document.createElement('div');c.className='blk';bl.push({k:'@',e:c})}c.appendChild(e)});
  var a=document.createElement('div');a.className='ans';while(hero.firstChild)a.appendChild(hero.firstChild);hero.appendChild(a);
  bl.forEach(function(b){if(L.side&&!b.used&&L.side.test(b.k)){b.used=1;b.e.className+=' sidec';hero.appendChild(b.e);hero.classList.add('two2')}});
  function band(t,m,cl){var w=document.createElement('section');w.className='band pgb '+cl;w.innerHTML=(t?'<h2>'+t+'</h2>':'')+'<div class="cols"></div>';m.forEach(function(b){w.lastChild.appendChild(b.e);b.used=1});view.appendChild(w)}
  L.bands.forEach(function(B){var m=[];B[1].forEach(function(r){bl.forEach(function(b){if(!b.used&&!b.own&&r.test(b.k)){b.used=1;m.push(b)}})});if(m.length)band(B[0],m,B[2])});
  bl.forEach(function(b){if(b.own){var mu=pg==='library'&&view.querySelector('.mus');if(mu)view.insertBefore(b.e,mu);else view.appendChild(b.e)}else if(!b.used)band(null,[b],'one')});
  var o=['today','approve','calendar','library','stats'],nm=['Today','Approve','Calendar','Library','Growth'],i=(o.indexOf(pg)+1)%5,n=document.createElement('div');n.className='onward';n.innerHTML='<span>Next</span><button class="play2" data-go="'+o[i]+'">'+nm[i]+' →</button>';view.appendChild(n)}
function madeClip(r){function k(x){return String(x||'').toLowerCase().replace(/[^a-z ]/g,' ').split(/ +/).filter(function(w){return w.length>3&&['real','thunder','bolt','shot','single','clip'].indexOf(w)<0})}var a=k(r.title);return (D.clips||[]).filter(function(c){if(c.brand!==r.brand||!c.video_url)return 0;var b=k(c.title);return a.length>1&&a.every(function(w){return b.indexOf(w)>=0||w==='double'&&/double/i.test(c.title)})})[0]||null}
function swh(n,x){return n>2?'<p class="swh">Swipe to see all '+n+(x||'')+' →</p>':''}
function gallery(t,note,l,bin){return l.length?'<section class="band gal"><h2>'+t+'</h2>'+(note?'<p class="rsub">'+note+'</p>':'')+swh(l.length)+'<div class="gl">'+l.map(function(c){return '<button data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"><span class="ph2"><img src="'+esc(pic(c))+'" alt=""><u>▶</u></span><b>'+esc(c.title)+'</b><i>'+esc(brand(c.brand).name)+(c.seconds?' · '+esc(c.seconds)+' s':'')+(c.ai?' · AI clip':'')+'</i>'+(c.hold_note?'<i class="why">'+esc(c.hold_note)+'</i>':'')+(bin?'<i class="gbin" role="button" tabindex="0" data-gbin="'+esc(c.id)+'">Bin it</i>':'')+'</button>'}).join('')+'</div></section>':''}
function openPlayer(url,poster){var o=document.createElement('dialog');o.id='player';o.setAttribute('open','');o.addEventListener('close',function(){closePlayer()});o.innerHTML='<div class="pbox"><video src="'+esc(url)+'" poster="'+esc(poster)+'" controls autoplay playsinline></video><button type="button">Close</button></div>';
  document.body.appendChild(o);try{history.pushState({player:1},'')}catch(e){}
  o.onclick=function(e){if(e.target===o||e.target.tagName==='BUTTON')closePlayer()}}
function closePlayer(){var o=document.getElementById('player');if(!o)return;o.remove();if(history.state&&history.state.player)history.back()}
window.addEventListener('popstate',function(){var o=document.getElementById('player');if(o)o.remove()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closePlayer()});
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-brand]');if(b){filt=b.getAttribute('data-brand');W('brand',filt);render();scrollTo(0,0)}});
document.addEventListener('click',function(e){var g=e.target.closest&&e.target.closest('[data-gbin]');if(g){e.preventDefault();var id=g.getAttribute('data-gbin');setDec(id,{ok:false,note:'',at:new Date().toISOString()});addBinned(id);sendDecisions();keepY(render);return}var b=e.target.closest&&e.target.closest('[data-play-url]');if(b){e.preventDefault();openPlayer(b.getAttribute('data-play-url'),b.getAttribute('data-poster'))}});
window.addEventListener('hashchange',function(){var o=document.getElementById('player');if(o)o.remove()});
function taskKind(t){return t.button||(t.open?'open':t.save_url?'save':t.caption?'copy':'done')}
function taskCard(t){var k=taskKind(t),btn='',tick='';
  if(k==='open')btn='<a class="btn brass" href="'+esc(t.open)+'">Open '+esc(t.open_label||'link')+'</a>';
  else if(k==='save')btn='<a class="btn brass" href="'+esc(t.save_url)+'">Save video</a>';
  else if(k==='copy')btn='<button class="btn brass" data-copy="'+esc(t.caption)+'">Copy caption</button>';
  else btn='<button class="btn brass" data-done="'+esc(t.id)+'">Done</button>';
  if(k!=='done')tick='<button class="tick44" data-done="'+esc(t.id)+'" aria-label="Mark as done">✓<span>Done</span></button>';
  return '<div class="card task" id="t-'+esc(t.id)+'"><div class="body"><div class="tmeta">'+bpill(t.brand)+'<span class="mins">⏱ '+(t.minutes||5)+' min</span>'+newPill(t.id)+(t.priority==='high'?'<span class="hp">Top job</span>':'')+'</div><h2>'+esc(t.title)+'</h2><div class="muted small">'+esc(t.why)+'</div>'+(t.cover&&k==='save'?'<img class="tcov" src="'+esc(t.cover)+'" alt="">':'')+'<div class="acts">'+btn+tick+'</div></div></div>'}
function deckCard(a){var sl=soundLine(a),still=a.kind==='still'||!a.video_url;return '<div class="cd top'+(+a.width>+a.height?' wide':'')+'" id="deck" data-id="'+esc(a.id)+'">'+(still?'<img src="'+esc(pic(a))+'" alt="">':'<video src="'+esc(a.video_url)+'" poster="'+esc(pic(a))+'" muted autoplay loop playsinline preload="metadata"></video><img class="hold on" src="'+esc(pic(a))+'" alt="">')+'<div class="vbar"><i></i></div><div class="stp ok">APPROVE</div><div class="stp bin">BIN</div><em>✓ passed the checks</em>'+newPill(a.id)+'<div class="g"><h3>'+esc(a.title)+'</h3><p class="snd">'+esc(sl)+(resBadge(a)?(sl?' ':'')+'<b class="res">'+resBadge(a)+'</b>':'')+'</p><p>'+esc(brand(a.brand).name)+' · '+(still?'Picture':(a.seconds||'')+' s')+' · '+(a.platforms||[]).map(function(x){return PA[x]}).join(' ')+' · '+(a.ai?'AI label on':'real footage')+'</p></div></div>'}
function decide(id,ok){try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}setDec(id,{ok:ok,note:'',at:new Date().toISOString()});if(!ok)addBinned(id);UNDO.push(id);if(D.write_url)sendDecisions();toast(ok?'Approved':'Binned. You can add a reason in the Approve tab.');render()}
function deckWire(){
  view.querySelectorAll('[data-sw]').forEach(function(b){b.onclick=function(){var k=b.getAttribute('data-sw'),c=$('deck');
    if(k==='undo'){var id=UNDO.pop();if(id){undo(id);if(D.write_url)sendDecisions();toast('Undone');render()}return}
    if(!c)return;fly(c,k==='ok')}});
  var c=$('deck');if(!c)return;var v=c.querySelector('video'),x0=null,dx=0,moved=false;
  if(v){v.addEventListener('timeupdate',function(){var i=c.querySelector('.vbar i');if(i&&v.duration)i.style.width=(v.currentTime/v.duration*100)+'%'});}
  c.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;dx=0;moved=false;c.style.transition='none'},{passive:true});
  c.addEventListener('touchmove',function(e){if(x0==null)return;dx=e.touches[0].clientX-x0;if(Math.abs(dx)>8)moved=true;c.style.transform='translateX('+dx+'px) rotate('+(dx/18)+'deg)';c.querySelector('.stp.ok').style.opacity=Math.max(0,Math.min(1,dx/90));c.querySelector('.stp.bin').style.opacity=Math.max(0,Math.min(1,-dx/90))},{passive:true});
  c.addEventListener('touchend',function(){if(x0==null)return;x0=null;c.style.transition='';if(Math.abs(dx)>100)fly(c,dx>0);else{c.style.transform='';c.querySelectorAll('.stp').forEach(function(s){s.style.opacity=0})}});
  c.addEventListener('click',function(){if(moved)return;if(v){v.muted=!v.muted;toast(v.muted?'Sound off':'Sound on')}});
}
function fly(c,ok){if(c._gone)return;c._gone=1;c.style.transition='transform .28s ease, opacity .28s';c.style.transform='translateX('+(ok?520:-520)+'px) rotate('+(ok?24:-24)+'deg)';c.style.opacity=0;setTimeout(function(){decide(c.getAttribute('data-id'),ok)},230)}
var DEFT={tiktok:5,instagram:4,facebook:4,youtube:3,x:7};
function target(p,b){var w=(D.cadence_by_brand||{})[b];if(w&&+w[p]>0)return +w[p];var c=(D.cadence_per_week||{})[p];if(Array.isArray(c))c=c[0];c=+c;return c>0?c:DEFT[p]}
/* ONE definition of "posts this week": posted[] entries dated Monday to Sunday of the current week */
function weekPosts(){var ws=weekStart(today()),we=addDays(ws,6);return (D.posted||[]).filter(function(p){return mine(p)&&p.date>=ws&&p.date<=we})}
/* the same clip on five apps is one clip */
function nclips(l){var s={};l.forEach(function(p){s[p.brand+'|'+p.title+(/not recorded/.test(p.title)?'|'+p.date+(p.time||''):'')]=1});return Object.keys(s).length}
function weekByPlat(){var c={};weekPosts().forEach(function(p){(p.platforms||[]).forEach(function(x){c[x]=(c[x]||0)+1})});return c}
function weekViews(){var wp=weekPosts(),has=wp.some(function(p){return +p.views>0});return has?wp.reduce(function(a,p){return a+(+p.views||0)},0):null}
function cadence(){var by=weekByPlat();
  return PL.map(function(p){var c=by[p]||0,t=brandsIn().reduce(function(a,b){return a+target(p,b.id)},0)||target(p);return '<div class="bar"><span>'+PN[p]+'</span><span class="tr'+(c<t?' lo':'')+'"><i style="width:'+Math.min(100,c/t*100)+'%"></i></span><b>'+c+' of '+t+'</b></div>'}).join('')+'<div class="small muted" style="margin-top:8px">'+plural(PL.reduce(function(a,p){return a+(by[p]||0)},0),'post')+' from '+plural(nclips(weekPosts()),'clip')+' this week (Monday to Sunday), against the weekly goal. One clip goes to several apps. Gold means not there yet.</div>'}
function late(s){return !!s.date&&!ahead(s)}
function oldDays(){var a=D&&D.updated_at?new Date(D.updated_at):0;return a?Math.floor((Date.now()-a)/864e5):0}
function oldNote(){var n=oldDays();return n<1?'':'<div class="oldn"><b>This post list is '+(n===1?'over a day':'over '+n+' days')+' old.</b> It was last updated '+dow(D.updated_at.slice(0,10))+' '+t12(D.updated_at.slice(11,16))+'. Newer posts may be missing.</div>'}
function stale(){var a=D&&D.updated_at?new Date(D.updated_at):0;return !!a&&Date.now()-a>216e5}
function lateOnes(){return (D.schedule||[]).filter(function(s){return mine(s)&&(s.status==='approved'||s.status==='booked')&&s.date>=addDays([today(),String(D.updated_at||today()).slice(0,10)].sort()[0],-1)&&late(s)})}
function item(s){var st=(s.status==='approved'||s.status==='booked')&&late(s)?'<span class="stt nc">Not confirmed</span>':s.status==='posted'?'<span class="stt tick">Posted ✓</span>':s.status==='held'?'<span class="stt" style="color:#9a6b12">Waiting for your OK</span>':s.status==='approved'?'<span class="stt tick">Approved</span>':s.status==='booked'?'<span class="stt tick">Booked</span>':'<span class="stt muted">Planned</span>';
  return '<div class="li"><div class="tm">'+(s.date===today()?esc(t12(s.time)):esc(dow(s.date))+'<br>'+esc(t12(s.time)))+'</div>'+(s.cover?'<img class="th" src="'+esc(s.cover)+'" alt="">':'')+'<div class="grow"><div class="bl">'+bpill(s.brand)+st+'</div><h3 style="margin:6px 0 6px">'+esc(s.title)+'</h3>'+plats(s.platforms)+'</div></div>'}
function brandsIn(){return (D.brands||[]).filter(function(b){return filt==='all'||b.id===filt})}
function kpi(wq,home){var wc=nclips(weekPosts()),v=weekViews(),bp=topViews(),fx=fixingN();if(home)return '<div class="mini"><div><b>'+wc+'</b><span>clip'+(wc===1?'':'s')+' posted this week</span></div><div><b>'+(v==null?(bp?n(bp):'–'):n(v))+'</b><span>'+(v==null?(bp?'views on your best post':'views, no numbers yet'):'views this week')+'</span></div><div><b>'+wq+'</b><span>to approve'+(fx?', '+fx+' being checked':'')+'</span></div></div>';
  return '<div class="mini"><div><b>'+wc+'</b><span>clip'+(wc===1?'':'s')+' posted this week</span></div><div>'+(v==null?'<b>–</b>':'<b>'+n(v)+'</b>')+'<span>'+(v==null?'views, no numbers yet':'views this week')+'</span></div><div><b>'+wq+'</b><span>clips to approve</span></div></div>'}
function pillars(up){
  var reels=up.filter(function(s){return (s.platforms||[]).some(function(p){return p!=='x'})}).length,ai=(D.ai_videos||[]).filter(mine).length,songs=songCount();
  return '<div class="pil"><button data-go="calendar"><span class="k">Posts</span><b>'+up.length+' coming up</b><span class="s">'+(up.length-reels)+' on X, '+reels+' on other apps · '+((D.ready_not_posted||[]).filter(mine).length)+' made, not posted yet</span></button>'+
  '<button data-go="library"><span class="k">Music &amp; AI</span><b>'+ai+' AI clip'+(ai===1?'':'s')+' finished</b><span class="s">'+(aiChk()?aiChk()+' more being checked · ':'')+songs+' songs</span></button></div>'}
function ago(t){var m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
function syncTxt(){var t=S('synced',0);return OFF?'<span class="chipline warn"><i></i>Offline · showing saved copy'+(t?' from '+ago(t):'')+'</span>':'<span class="chipline"><i></i>Synced '+(t?ago(t):'just now')+'</span>'}
function topViews(){return (D.posted||[]).filter(mine).reduce(function(a,p){return Math.max(a,+p.views||0)},0)||null}

/* ---------- APPROVE ---------- */
function fixNote(){var f=fixingN();return f?'<div class="quiet">'+(f===1?'1 clip is':f+' clips are')+' being checked and will show here when '+(f===1?'it passes.':'they pass.')+'</div>':''}
function capHtml(t){return '<div class="cap">'+esc(t)+'</div>'}
function postsHtml(a){
  var ps=(Array.isArray(a.posts)?a.posts:[]).filter(function(p){return p&&p.platform});
  if(!ps.length)return '<div class="plr">'+plats(a.platforms)+'</div><div class="nodt">Day and time not set yet</div>'+capHtml(a.caption);
  return '<div class="plst">'+ps.map(function(p,i){var k=pk(p.platform),id=esc(a.id)+'-'+i;
    return '<div class="prow"><div class="prh"><span class="pf '+k+'">'+(PA[k]||'')+'</span><div class="grow"><b>'+esc(PN[k]||p.platform)+'</b><span class="when">'+esc(whenTxt(p.when))+'</span></div><button class="btn ghost shw" data-showcap="'+id+'" aria-expanded="false">Show caption</button></div><div class="pcap" id="pc-'+id+'" hidden>'+esc(p.caption||a.caption||'')+'</div></div>'}).join('')+'</div>'}
function planFor(a){if(!a.clip_id)return [];return (D.plan||[]).filter(function(r){return r&&r.clip_id===a.clip_id&&r.date&&r.time}).sort(function(x,y){return (x.date+x.time).localeCompare(y.date+y.time)})}
function plannedLine(a){var ps=planFor(a);if(!ps.length)return '';var r=ps[0],k=pk(r.platform);return '<div class="pfor">Planned for '+esc(whenTxt(r.date+'T'+r.time))+', '+esc(PN[k]||r.platform)+(ps.length>1?', then '+(ps.length-1)+' more':'')+'</div>'}
function qualTxt(a){var c=a.checks||{},w=+a.width,h=+a.height,rs=String(c.resolution||''),m=rs.match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);if(!(w&&h)&&m){w=+m[1];h=+m[2]}
  var b=resBadge(a);if(!(w&&h&&b))return rs;return 'Sharp '+b+', '+(h>w?'tall phone shape':w>h?'wide screen shape':'square shape')}
function vApprove(){
  var d=dec(),all=(D.approve_queue||[]).filter(mine),w=waiting().filter(mine),dn=all.filter(function(a){return d[a.id]});
  var ai=w.filter(function(a){return a.ai}).length,nw=w.filter(function(a){return isNew(a.id)}).length,fx=fixingN();
  var h='<section class="hero"><div class="eye">Approve queue</div><h1>'+(w.length?w.length+' ready <em>for your OK</em>':fx?'Nothing to approve <em>yet</em>':'Queue clear. <em>All checked.</em>')+'</h1>'+(w.length?'<div class="mini"><div><b>'+w.length+'</b><span>passed the checks</span></div><div class="'+(nw?'amber':'')+'"><b>'+nw+'</b><span>new since you looked</span></div><div><b>'+ai+' of '+w.length+'</b><span>AI label on</span></div></div><div class="sub" style="margin-top:12px">Watch each clip, then tap Approve and send, or Bin. If there is no signal, your choice is kept and sent later.</div>':'')+'<div class="syn'+(OFF||stale()?' off':'')+'"><i></i>'+updTxt()+'</div>'+fixNote()+'</section>';
  h+=w.map(function(a){var rb=resBadge(a),still=a.kind==='still'||!a.video_url,sl=soundLine(a);return '<div class="card aq" id="c-'+esc(a.id)+'"><div class="media'+(+a.width>+a.height?' wide':'')+'">'+(still?'<img src="'+esc(pic(a))+'" alt="">':'<video src="'+esc(a.video_url)+'" poster="'+esc(pic(a))+'" playsinline preload="none"></video><button class="play" aria-label="Play" data-play="'+esc(a.id)+'"></button>')+'<div class="top">'+bpill(a.brand)+(a.ai?'<span class="pill ai">AI label on</span>':'<span class="pill noai">Real footage</span>')+newPill(a.id)+'</div><span class="len">'+(rb?'<b class="res">'+rb+'</b> ':'')+(still?'Picture':(a.seconds||'')+' s')+'</span></div>'+
  '<div class="body"><h2>'+esc(a.title)+'</h2>'+(a.note_from_ryan?'<div class="yousaid">'+esc(a.note_from_ryan)+'</div>':'')+(sl?'<div class="snd">'+esc(sl)+'</div>':'')+plannedLine(a)+checks(a)+(a.slot?'<div class="small muted" style="margin-top:8px">'+esc(a.slot)+'</div>':'')+postsHtml(a)+
  '<div class="acts"><button class="btn ghost" data-bin="'+esc(a.id)+'">Bin</button><button class="btn" data-ok="'+esc(a.id)+'">Approve and send</button></div><input class="note" id="n-'+esc(a.id)+'" placeholder="One line: why bin it? (then tap Bin again)"><div class="small muted binhint">Binned clips stay hidden. Undo brings it back straight away.</div></div></div>'}).join('')||'<div class="card"><div class="empty">Nothing waiting for your OK. When a clip passes the checks it shows here, ready to watch.</div></div>';
  if(dn.length){h+='<div class="sec">You decided<small>'+dn.length+'</small></div><div class="card"><div class="body">'+dn.map(function(a){var x=d[a.id];return '<div class="li dec"><img class="th" src="'+esc(pic(a))+'" alt=""><div class="grow"><h3>'+esc(a.title)+'</h3><div class="stamp '+(x.ok?'ok':'bin')+'" style="margin-top:6px;padding:8px 10px;font-size:16px">'+(x.ok?'Approved to send':'Binned'+(x.note?': '+esc(x.note):''))+'</div>'+(x.ok?postKit(a):'')+(x.ok?'':'<div class="nrow"><input class="note show" id="dn-'+esc(a.id)+'" value="'+esc(x.note||'')+'" placeholder="Add a reason (optional)"><button class="btn ghost" data-savenote="'+esc(a.id)+'">Save reason</button></div>')+'</div><button class="btn ghost" style="min-height:44px;padding:0 12px" data-undo="'+esc(a.id)+'">Undo</button></div>'}).join('')+'<div class="small muted binhint">Binned clips stay hidden. Undo brings it back straight away.</div></div></div>'+
    '<button class="more" id="sendDec">Send my decisions</button>'}
  h+=gallery('Being checked now','You can watch them, but they are not ready for your OK yet.',liveQ().filter(function(x){return !passed(x)&&mine(x)&&x.video_url}),1);h+=weekBand();view.innerHTML=h;lay('approve');receipt();
  view.querySelectorAll('[data-showcap]').forEach(function(b){b.onclick=function(){var el=$('pc-'+b.getAttribute('data-showcap')),o=el.hidden;el.hidden=!o;b.setAttribute('aria-expanded',o?'true':'false');b.textContent=o?'Hide caption':'Show caption'}});
  view.querySelectorAll('[data-play]').forEach(function(b){b.onclick=function(){var v=b.parentNode.querySelector('video');v.controls=true;v.play();b.remove()}});
  view.querySelectorAll('[data-ok]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-ok');setDec(id,{ok:true,note:'',at:new Date().toISOString()});if(D.write_url)sendDecisions();else toast('Approved. Tap "Send my decisions" when you\'re done.');render()}});
  view.querySelectorAll('[data-bin]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-bin'),nt=$('n-'+id);if(!nt.classList.contains('show')){nt.classList.add('show');nt.focus();return}setDec(id,{ok:false,note:nt.value.trim(),at:new Date().toISOString()});addBinned(id);if(D.write_url)sendDecisions();else toast('Binned');render()}});
  view.querySelectorAll('[data-undo]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-undo');undo(id);if(D.write_url)sendDecisions();render()}});
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Caption copied')}})
  view.querySelectorAll('[data-savenote]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-savenote'),x=dec()[id];if(!x)return;x.note=$('dn-'+id).value.trim();setDec(id,x);if(D.write_url)sendDecisions();else toast('Reason saved');render()}});
  var sd=$('sendDec');if(sd)sd.onclick=sendDecisions;
}
function checks(a){var c=a.checks||{},d=dup(a),rows=[],q=qualTxt(a);
  function b(lbl,val,bad){return '<span class="qc'+(bad?' warn':'')+'">'+(bad?'✕ ':'✓ ')+'<em>'+lbl+'</em> '+esc(val)+'</span>'}
  if(q)rows.push(b('Quality',q));if(c.stability)rows.push(b('Steady',c.stability));
  if(c.ai_meta)rows.push(b('FB & IG',c.ai_meta,true));
  if(d)rows.push('<span class="qc warn">✕ <em>Already posted</em> '+esc(d)+'</span>');else if(c.double_up)rows.push('<span class="qc">✓ <em>Not posted before</em></span>');
  return rows.length?'<div class="chk">'+rows.join('')+'</div>':''}
function dup(a){if(!a.clip_id)return '';var hit=(D.posted||[]).filter(function(p){return p.clip_id===a.clip_id&&p.brand===a.brand});return hit.length?hit.map(function(p){return dlabel(p.date)+' '+p.platforms.map(function(x){return PA[x]}).join('/')}).join(', '):''}
function receipt(){if(!D.write_url)return;var hr=view.querySelector('.hero');if(!hr)return;var el=document.createElement('div');el.className='rcpt';el.textContent=S('pending',0)&&!needPass()?'Sending your decisions…':'Checking your decisions arrived…';hr.parentNode.insertBefore(el,hr.nextSibling);if(S('pending',0)&&!needPass())return;
  if(needPass()){el.className='rcpt warn';el.innerHTML='Approve and Bin need your passcode once on this device. <button type="button" class="plk" data-pass>Type it in</button>';return}
  readInbox().then(function(j){var n=arrived(j),t=j.received_at?new Date(j.received_at):null;
    if(!t){el.textContent=Object.keys(dec()).length?'Your taps are not sent yet.':'Nothing from you waiting to send.';return}
    var mine=Object.keys(dec()).length,ok=n>=mine;if(heal(j)){el.textContent='Sending your decisions again…';return}if(!ok&&S('sent_at','')&&!S('pending',0)&&Date.now()-new Date(S('sent_at',''))<9e4){el.textContent='Sent. The inbox can take a minute to show it.';return}if(!mine){el.className='rcpt ok';el.textContent='Nothing from you waiting to send.';return}el.className='rcpt '+(ok?'ok':'warn');
    el.textContent=(ok?'✓ Your '+plural(mine,'decision')+' arrived':n+' of your '+plural(mine,'decision')+' arrived')+' · last one '+t.toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})+' '+t.toLocaleDateString('en-AU',{weekday:'short'})+(ok?'':'. The rest will send by themselves.')}).catch(function(){el.className='rcpt warn';el.textContent='Couldn\'t send just now. Your decisions are saved and will send next time.'})}
function postKit(a){var v=a.video_url||a.preview_url||'',raw=v?(/^https?:/.test(v)?v:'https://raw.githubusercontent.com/Zeus4127/social-manager/main/'+v.replace(/^\.?\//,'')):'',pl=a.platforms||[];return '<div class="pha">'+(a.caption?'<button class="btn ghost" data-copy="'+esc(a.caption)+'">Copy caption</button>':'')+(raw?'<a class="btn ghost" href="'+esc(raw)+'">Save small copy</a>':'')+(pl.indexOf('tiktok')>=0?'<a class="btn ghost" href="https://www.tiktok.com/upload">TikTok</a>':'')+(pl.indexOf('instagram')>=0?'<a class="btn ghost" href="https://www.instagram.com/">Instagram</a>':'')+'</div><div class="small muted" style="margin-top:4px">It gets posted for you from the full-quality file on the laptop. The copy here is a small one for watching.</div>'}
function copyTxt(t,msg){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast(msg)},function(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast(msg)}catch(e){toast('Couldn\'t copy')}a.remove()})}
/* Approve and Bin need Ryan's passcode, typed once per device. The check is done by the inbox; the passcode is never in this page. */
function outside(){return /^https?:/.test(D&&D.write_url||'')}
function needPass(){return outside()&&!S('pass','')}
function passHead(){var h={'Content-Type':'application/json'};if(outside()&&S('pass',''))h['X-Passcode']=S('pass','');return h}
function askPass(bad){if(document.querySelector('#passIn')&&!$('ovl').hidden)return;
  $('sheet').innerHTML='<div class="grab"></div><h2>Type your passcode</h2><div class="muted small" style="margin:4px 0 12px">You only do this once on this device. Your taps are saved here and send as soon as it is right.</div><form id="passF"><input id="passIn" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Passcode" placeholder="8 letters and numbers"><div id="passMsg" class="small" role="status">'+(bad?'That passcode is not right any more. Type the new one.':'')+'</div><button class="btn full" type="submit">Save on this device</button><button class="btn ghost full" type="button" id="passNo" style="margin-top:8px">Not now</button></form>';
  $('ovl').hidden=false;var i=$('passIn'),m=$('passMsg');i.focus();$('passNo').onclick=function(){$('ovl').hidden=true};
  $('passF').onsubmit=function(e){e.preventDefault();var c=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length<8){m.textContent='It is 8 letters and numbers.';return}m.textContent='Checking…';
    fetch(D.write_url.replace(/\/+$/,'')+'/check',{method:'POST',headers:{'Content-Type':'application/json','X-Passcode':c},body:'{"decisions":[],"tasks_done":[]}'}).then(function(r){
      if(r.status===403){m.textContent='That is not right. Check it and try again.';return}if(!r.ok)throw 0;
      W('pass',c);$('ovl').hidden=true;toast('Saved on this device');if(S('pending',0))sendDecisions();render()}).catch(function(){m.textContent='No signal. Try again in a moment.'})}}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-pass]'))askPass()});
function buildPayload(){var d=dec(),tk=doneTasks(),bn=binned();
  return {from:'ryan-phone',sent_at:new Date().toISOString(),
    decisions:Object.keys(d).map(function(k){var o={id:k,clip_id:clipOf(k),approved:!!d[k].ok,note:d[k].note||'',at:d[k].at};if(!d[k].ok)o.binned_forever=true;return o}),
    tasks_done:Object.keys(tk).map(function(k){return {id:k,at:tk[k]}}),
    undone:(function(u){return Object.keys(u).map(function(k){return {id:k,at:u[k]}})})(S('undone',{})),
    binned_ids:bn.ids,binned_clip_ids:bn.clip_ids}}
/* the inbox keeps one list and each send replaces it, so first take in what the other device sent. Returns true if anything here changed. */
function takeIn(j){var d=dec(),t=doneTasks(),u=S('undone',{}),ch=false;
  (Array.isArray(j.undone)?j.undone:[]).forEach(function(x){if(x&&x.id&&(!u[x.id]||x.at>u[x.id])){u[x.id]=x.at;if(d[x.id]&&d[x.id].at<=x.at){delete d[x.id];delBinned(x.id);ch=true}}});
  (Array.isArray(j.decisions)?j.decisions:[]).forEach(function(x){if(!x||!x.id||(u[x.id]&&u[x.id]>=x.at)||(d[x.id]&&d[x.id].at>=x.at))return;d[x.id]={ok:!!x.approved,note:x.note||'',at:x.at};if(x.approved)delBinned(x.id);else addBinned(x.id);ch=true});
  (Array.isArray(j.tasks_done)?j.tasks_done:[]).forEach(function(x){if(x&&x.id&&!t[x.id]){t[x.id]=x.at;ch=true}});
  if(ch){W('decisions',d);W('done',t)}W('undone',u);return ch}
function readInbox(){return fetch(D.write_url+'?t='+Date.now(),{cache:'no-store',headers:passHead()}).then(function(r){if(!r.ok)throw 0;return r.json()})}
function arrived(j){var got={};(j.decisions||[]).forEach(function(x){got[x.id]=x.at});var d=dec();return Object.keys(d).filter(function(k){return got[k]&&got[k]>=d[k].at}).length}
/* true when this device has a choice the inbox does not: two devices sending at once can wipe each other */
function missing(j){var u=S('undone',{}),g={};(j.undone||[]).forEach(function(x){g[x.id]=x.at});return arrived(j)<Object.keys(dec()).length||Object.keys(u).some(function(k){return !(g[k]>=u[k])&&(j.decisions||[]).some(function(x){return x.id===k&&!(x.at>u[k])})})}
function heal(j){if(!needPass()&&missing(j)&&!S('pending',0)&&Date.now()-new Date(S('sent_at','')||0)>7e4){sendDecisions();return true}}
/* the inbox takes 30 calls a minute, so quick taps go together, at most one send every 8 seconds */
var SENDING=false,AGAIN=false,LAST=0,TMR=0;
function queueSend(ms){clearTimeout(TMR);TMR=setTimeout(function(){TMR=0;post()},ms==null?Math.max(300,LAST+8000-Date.now()):ms)}
function post(){if(SENDING){AGAIN=true;return}SENDING=true;LAST=Date.now();var sent;
  readInbox().then(function(j){if(takeIn(j))render();sent=buildPayload();return fetch(D.write_url,{method:'POST',headers:passHead(),body:JSON.stringify(sent)})}).then(function(r){
    if(r.status===403&&outside()){W('pass','');askPass(1);return}if(!r.ok)throw 0;W('sent_at',sent.sent_at);if(!AGAIN)W('pending',0);toast('Sent');sentLine();setTimeout(function(){readInbox().then(function(j){takeIn(j);heal(j)}).catch(function(){})},75e3)}).catch(function(e){if(LAST&&!RETRY)toast('No signal. Your choices are saved and will be sent when you are back online.');RETRY=true;queueSend(3e4)}).then(function(){SENDING=false;if(!S('pending',0))RETRY=false;if(AGAIN){AGAIN=false;queueSend()}})}
var RETRY=false;
function sentLine(){var e=view.querySelector('.sendline');if(e)e.innerHTML=sentTxt();var r=view.querySelector('.rcpt');if(r){r.remove();setTimeout(receipt,400)}}
function sentTxt(){var k=Object.keys(dec()).length;return needPass()?plural(k,'decision')+' saved here, not sent. <button type="button" class="plk" data-pass>Type your passcode</button>':S('pending',0)?'Sending your decisions…':'✓ '+plural(k,'decision')+' sent'}
function sendDecisions(){var d=dec(),q=(D.approve_queue||[]).concat(D.joined_hidden||[]),lines=q.filter(function(a){return d[a.id]}).map(function(a){var x=d[a.id];return (x.ok?'SEND: ':'BIN: ')+a.title+' ['+a.id+']'+(x.note?' - '+x.note:'')});
  var payload=buildPayload();
  if(D.write_url){W('pending',1);if(needPass()){askPass();return}queueSend();return}
  var txt='Ryan\'s decisions '+new Date().toLocaleString('en-AU')+'\n'+lines.join('\n')+'\n\n'+JSON.stringify(payload);
  if(navigator.share)navigator.share({title:'Decisions',text:txt}).catch(function(){});else{try{navigator.clipboard.writeText(txt);toast('Copied')}catch(e){}}}

function keepY(fn){var y=window.scrollY;fn();window.scrollTo(0,y)}
/* ---------- CALENDAR ---------- */
var selDay=null,planAll=false,planOpen=null,logAll=false,rnAll=false;
var PST={booked:'Booked',planned:'Not made yet',made:'Made, not checked','passed checks':'Passed the checks',approved:'Approved',proposed:'Suggested, not booked',posted:'Posted'};
function planRows(){var td=today();return (D.plan||[]).filter(function(r){return r&&r.date&&r.title&&mine(r)&&r.date>=td}).sort(function(a,b){return (a.date+(a.time||'')).localeCompare(b.date+(b.time||''))})}
function planSound(r){return r.sound==='music_only'?'Music only'+(r.song?': '+r.song+(r.section?', '+r.section:''):''):r.sound==='real_sound_only'?'Real thunder, no music':'No sound'}
function taken(r){return (D.plan||[]).filter(function(x){return x!==r&&x.status==='booked'&&x.brand===r.brand&&x.date===r.date&&x.time===r.time&&pk(x.platform)===pk(r.platform)})[0]}
function gap(r){var g=(D.times||{}).never||[];return !!(g[0]&&r.status==='booked'&&ahead(r)&&r.time>=g[0]&&r.time<g[1])}
var GAPTXT='Booked inside your no-post time, 6 to 9 pm';
function planRow(r){var st=PST[r.status]?r.status:'planned',g=st==='planned'||st==='proposed',tk=st==='proposed'&&taken(r),k=pk(r.platform);
  return '<div class="li pl'+(g?' grey':'')+'" data-st="'+esc(st)+'"><div class="tm">'+esc(t12(r.time))+'<small>'+esc(PN[k]||r.platform)+'</small></div><div class="grow"><div class="pmeta">'+(filt==='all'?esc(brand(r.brand).name)+' · ':'')+'<span class="pst'+(st==='passed checks'||st==='approved'||st==='posted'?' ok':'')+'">'+((st==='booked'||st==='approved')&&late(r)?'Not confirmed':late(r)&&st!=='posted'?(st==='planned'?'Time passed, not made':st==='proposed'?'Time passed':'Time passed, made'):PST[st])+'</span></div><h3>'+esc(r.title)+'</h3>'+(gap(r)?'<div class="small gapw">'+GAPTXT+'</div>':'')+(tk?'<div class="small muted">Spare. '+esc(tk.title)+' is booked for this time.</div>':'')+(r.sound==='music_only'||r.sound==='real_sound_only'?'<div class="small muted">'+esc(planSound(r))+'</div>':'')+'</div></div>'}
function planHtml(){var td=today(),rows=planRows(),any=(D.plan||[]).length,by={},h='';
  rows.forEach(function(r){(by[r.date]=by[r.date]||[]).push(r)});
  var days=[];for(var i=0;i<7;i++)days.push(addDays(td,i));
  var later=Object.keys(by).filter(function(d){return d>days[6]}).sort();
  if(planOpen===null){planOpen={};var f=days.filter(function(d){return by[d]})[0];if(f&&window.innerWidth>=1000)planOpen[f]=1}
  function day(d){var r=by[d]||[],made=r.filter(function(x){return PST[x.status]&&x.status!=='planned'&&x.status!=='proposed'}).length,lab=esc(dlabel(d))+(d===td?', today':'');
    if(!r.length)return '<div class="pday none"><b>'+lab+'</b><span>Nothing planned</span></div>';
    var o=!!planOpen[d];return '<button class="pday" data-pday="'+d+'" aria-expanded="'+o+'"><b>'+lab+'</b><em class="ptag">'+(function(n,l){return n?n+' booked':l?l+' not confirmed':'Plan only'})(r.filter(function(x){return x.status==='booked'&&!late(x)}).length,r.filter(function(x){return x.status==='booked'&&late(x)}).length)+'</em><span>'+plural(r.length,'post')+(made?', '+made+' made':'')+'</span><i></i></button>'+(o?'<div class="pdb">'+r.map(planRow).join('')+'</div>':'')}
  h+='<div class="sec">Booked and suggested'+(rows.length?'<small>'+plural(rows.length,'post')+' over '+plural(Object.keys(by).length,'day')+'</small>':'')+'</div>';
  if(!rows.length)return h+'<div class="card"><div class="empty">'+(any&&filt!=='all'?'Nothing planned for '+esc(brand(filt).name)+' yet.':'No plan yet. It will show here when it is ready.')+'</div></div>';
  h+='<div class="card plan"><div class="body"><div class="pnote">'+esc(D.plan_note||'Grey rows are suggestions only. A post is booked after its clip passes the checks and you approve it.')+'</div>'+days.map(day).join('')+(planAll?later.map(day).join(''):'')+'</div></div>';
  if(later.length)h+='<button class="more" id="planAll" aria-expanded="'+planAll+'">'+(planAll?'Show less':'Show the later days')+'</button>';
  return h}
function vCal(){
  var td=today();selDay=selDay||td;var days=[],ws=weekStart(td);for(var i=0;i<7;i++)days.push(addDays(ws,i));
  var ev=function(day){return (D.schedule||[]).filter(function(s){return mine(s)&&s.date===day}).concat((D.posted||[]).filter(function(p){return mine(p)&&p.date===day}).map(function(p){return {date:p.date,time:p.time||'',brand:p.brand,platforms:p.platforms,title:p.title,status:'posted',cover:p.cover}}))};
  var h='<section class="hero"><div class="eye">Calendar &amp; posted log</div><h1>'+(bookedAhead().length?plural(bookedAhead().length,'post')+' booked. <em>Next one '+when(bookedAhead()[0]).replace(/^T/,'t').replace(',',' at').replace(/(\d) (am|pm)$/,'$1\u00a0$2')+'.</em>':'Nothing is booked yet.')+'</h1><p class="say cs">This week, '+(filt==='all'?'all brands':esc(brand(filt).name))+'. Tap a day to see its posts.</p><div class="days">'+days.map(function(d){return '<button class="'+(d===selDay?'on" aria-current="date':'')+'" data-day="'+d+'">'+dow(d)+'<b>'+(+d.slice(8))+'</b><i class="'+(ev(d).length?'has':'')+'"></i></button>'}).join('')+'</div>'+oldNote()+'</section>';
  var e=ev(selDay).sort(function(a,b){return (a.time||'').localeCompare(b.time||'')});
  h+='<div class="card"><div class="strip">'+esc(dlabel(selDay,true))+'</div><div class="body day">'+(e.map(function(x){var due=selDay>td||(selDay===td&&bookedAhead().some(function(r){return r.time===x.time&&r.title===x.title&&r.date===td}));return {due:due,h:item(x)}}).map(function(x,i,l){var f=l.filter(function(y){return y.due===x.due})[0]===x,mix=l.some(function(y){return y.due})&&l.some(function(y){return !y.due});return (f&&mix?'<p class="dhd'+(x.due?' due':'')+'">'+(x.due?'Still to go':'Earlier today')+'</p>':'')+'<div class="dw'+(x.due?' due':'')+(f?' fst':'')+'">'+x.h+'</div>'}).join('')||'<div class="empty">'+(selDay<td?'Nothing was posted on this day.':'No posts booked yet.')+'</div>')+'</div></div>';
  h+=planHtml();
  var pl=(D.posted||[]).filter(mine).sort(function(a,b){return b.date.localeCompare(a.date)});
  h+='<div class="sec">Posted log<small>'+(weekPosts().length?plural(weekPosts().length,'clip')+' this week':'none yet this week')+'</small></div><div class="card"><div class="body">'+(pl.slice(0,logAll?pl.length:2).map(function(p){return '<div class="li"><div class="tm dt">'+esc(dlabel(p.date))+'</div><div class="grow">'+bpill(p.brand)+'<h3 style="margin:6px 0">'+esc(p.title)+'</h3>'+plats(p.platforms)+'</div>'+(p.views?'<b class="big">'+n(p.views)+'<small>views</small></b>':'')+'</div>'}).join('')||'<div class="empty">Nothing posted yet.</div>')+'</div></div>'+(pl.length>2?'<button class="more" id="logAll" aria-expanded="'+logAll+'">'+(logAll?'Show less':'Show all '+pl.length)+'</button>':'');
  var rn=(D.ready_not_posted||[]).filter(mine);
  if(rn.length)h+='<div class="sec">Made, never posted<small>none booked yet</small></div><div class="card"><div class="body">'+rn.slice(0,rnAll?rn.length:2).map(function(r){return '<div class="li"><div class="grow">'+bpill(r.brand)+'<h3 style="margin-top:6px">'+esc(r.title)+'</h3></div></div>'}).join('')+'</div></div>'+(rn.length>2?'<button class="more" id="rnAll" aria-expanded="'+rnAll+'">'+(rnAll?'Show less':'Show all '+rn.length)+'</button>':'');
  view.innerHTML=h;lay('calendar');
  view.querySelectorAll('[data-pday]').forEach(function(b){b.onclick=function(){var d=b.getAttribute('data-pday');planOpen[d]=!planOpen[d];keepY(vCal)}});
  var pa=$('planAll');if(pa)pa.onclick=function(){planAll=!planAll;keepY(vCal)};var la=$('logAll');if(la)la.onclick=function(){logAll=!logAll;keepY(vCal)};var ra=$('rnAll');if(ra)ra.onclick=function(){rnAll=!rnAll;keepY(vCal)};
  view.querySelectorAll('[data-day]').forEach(function(b){b.onclick=function(){selDay=b.getAttribute('data-day');vCal()}});
}

/* ---------- LIBRARY ---------- */
var songOpen=null,songAll={};
function songList(){return (Array.isArray(D.songs)?D.songs:[]).filter(function(s){return s&&s.title&&s.album})}
function songCount(){return songList().length||((D.music||{}).songs||[]).length}
function albumSongs(a){var l=songList();if(!l.length)return a.songs;var k=String(a.name).toLowerCase();return l.filter(function(s){return String(s.album).replace(/^Album \d+:\s*/,'').toLowerCase()===k}).length}
function albumCount(){var a={};songList().forEach(function(s){a[s.album]=1});return Object.keys(a).length||((D.music||{}).albums||[]).length}
var SCLS={'Live on Spotify':'ok','Ready for Suno':'ok','Needs one more pass':'amb'};
function songsHtml(){var l=songList(),names=[],by={};
  if(!l.length)return '<div class="sec">Songs</div><div class="card"><div class="empty">No songs listed yet.</div></div>';
  l.forEach(function(s){if(!by[s.album]){by[s.album]=[];names.push(s.album)}by[s.album].push(s)});
  if(songOpen===null){songOpen={};if(D.songs_open_album)songOpen[D.songs_open_album]=1}
  names.sort(function(a,b){return (/^Parked/.test(a)?1:0)-(/^Parked/.test(b)?1:0)});
  return '<div class="sec">Songs<small>'+l.length+'</small></div><div class="card plan songs"><div class="body">'+names.map(function(nm,i){var r=by[nm],o=!!songOpen[nm];
    function c(st){return r.filter(function(s){return s.status===st}).length}
    var bits=[plural(r.length,'song')],lv=c('Live on Spotify'),rd=c('Ready for Suno'),nd=c('Needs one more pass'),pk2=c('Parked');
    if(lv)bits.push(lv+' live on Spotify');if(rd)bits.push(rd+' ready for Suno');if(nd)bits.push(nd+(nd===1?' needs':' need')+' one more pass');if(pk2)bits.push(pk2+' parked');
    return '<button class="pday alb" data-album="'+i+'" aria-expanded="'+o+'"><div class="grow"><b>'+esc(clean(nm))+'</b><em>'+esc(bits.join(' · '))+'</em></div><i></i></button>'+(o?'<div class="pdb">'+r.slice(0,songAll[nm]||r.length<=5?r.length:5).map(function(s){var sc=s.score!=null&&s.score!==''&&!isNaN(+s.score);
      return '<div class="li sg"><div class="grow"><h3>'+esc(s.title)+'</h3><div class="small sst '+(SCLS[s.status]||'')+'">'+esc(s.status||'')+'</div></div>'+(sc?'<b class="big">'+(+s.score)+'<small>out of 100</small></b>':'')+(s.link?'<a class="btn ghost" style="min-height:44px;padding:0 12px" href="'+esc(s.link)+'">Open</a>':'')+'</div>'}).join('')+(r.length>5?'<button class="btn ghost full songmore" data-songall="'+i+'" aria-expanded="'+!!songAll[nm]+'">'+(songAll[nm]?'Show fewer':'Show all '+r.length)+'</button>':'')+'</div>':'')}).join('')+'</div></div>'}
function vLib(){
  var m=D.music||{},av=D.ai_videos||[];
  var nsongs=songCount(),nal=albumCount(),names=songList().map(function(s){return s.album}).filter(function(x,i,a){return a.indexOf(x)===i}).sort(function(a,b){return (/^Parked/.test(a)?1:0)-(/^Parked/.test(b)?1:0)}),nrn=(D.ready_not_posted||[]).filter(mine).length;
  var h='<section class="hero"><div class="eye">Library</div><h1>Videos made, <em>music ready</em></h1><div class="mini"><div><b>'+av.length+'</b><span>AI video'+(av.length===1?'':'s')+' finished'+(aiChk()?', '+aiChk()+' being checked':'')+'</span></div><div><b>'+nal+'</b><span>albums</span></div><div><b>'+nsongs+'</b><span>songs</span></div></div><div class="mini" style="margin-top:8px"><div><b>'+nrn+'</b><span>made, never posted</span></div><div><b>'+(D.posted||[]).filter(mine).length+'</b><span>posted so far</span></div><div><b>'+waiting().filter(mine).length+'</b><span>to approve</span></div></div></section>';
  if(filt==='gs'){var gc=(D.clips||[]).filter(mine).length;h='<section class="hero"><div class="eye">Library</div><h1>'+plural(gc,'storm clip')+' <em>to watch</em></h1><div class="mini"><div><b>'+nrn+'</b><span>never posted</span></div><div><b>'+(D.posted||[]).filter(mine).length+'</b><span>posted so far</span></div><div><b>'+waiting().filter(mine).length+'</b><span>to approve</span></div></div><p class="nn">'+plural(nsongs,'song')+', the albums and the AI videos are under Granite Thunder. <button type="button" class="lkb" data-brand="rr">Show them</button></p></section>'}
  if(filt!=='gs'){
    h+='<div class="sec">AI videos<small>'+av.length+' done</small></div><div class="hs">'+av.map(function(v){return '<div class="vc">'+(v.cover?'<img src="'+esc(v.cover)+'" alt="">':'<div class="ph">AI clip<br>'+esc(v.seconds)+' s</div>')+'<div class="in"><b>'+esc(v.title)+'</b><div class="muted">AI clip'+(v.seconds?' · '+esc(v.seconds)+' s':'')+'</div></div></div>'}).join('')+'</div>';
    h+='<div class="sec">Albums</div>'+(m.albums||[]).map(function(a){return '<div class="card"><div class="body"><div class="row"><div class="grow"><h2>'+esc(a.name)+'</h2><div class="muted small">'+albumSongs(a)+' songs · '+esc(a.status)+'</div></div></div><div class="small" style="margin-top:8px"><b>Next:</b> '+esc(a.next)+'</div></div></div>'}).join('');
    if(songList().length)h+=songsHtml();else h+='<div class="sec">Songs<small>'+(m.songs||[]).length+'</small></div><div class="card"><div class="body">'+(m.songs||[]).map(function(s){return '<div class="li"><div class="grow"><h3>'+esc(s.title)+'</h3><div class="small muted">'+esc(s.status)+(s.used_in?' · in '+s.used_in+' post'+(s.used_in>1?'s':''):'')+'</div></div>'+(s.link?'<a class="btn ghost" style="min-height:44px;padding:0 12px" href="'+esc(s.link)+'">Open</a>':'')+'</div>'}).join('')+'</div></div>';
  }
  if(filt!=='rr'){var gs=(D.posted||[]).filter(function(p){return p.brand==='gs'&&p.cover});var rn=(D.ready_not_posted||[]).filter(function(r){return r.brand==='gs'});
    h+='<div class="sec">Storm clips<small>'+rn.length+' never posted</small></div><div class="card"><div class="body">'+rn.map(function(r){var c=madeClip(r),t='<div class="grow"><h3>'+esc(r.title)+'</h3><div class="small muted">Real footage · real thunder'+(c&&c.seconds?' · '+esc(c.seconds)+' s':'')+'</div></div>';return c?'<button class="li mk" data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'" aria-label="Play '+esc(r.title)+'"><span class="ph2"><img src="'+esc(pic(c))+'" alt=""><u>▶</u></span>'+t+'</button>':'<div class="li mk">'+t+'</div>'}).join('')+'</div></div>'}
  var shown=filt==='rr'?[]:(D.ready_not_posted||[]).filter(function(r){return r.brand==='gs'}).map(madeClip).filter(Boolean);h+=gallery(shown.length?'More clips you can watch':'Clips you can watch','',(D.clips||[]).filter(function(x){return mine(x)&&x.video_url&&shown.indexOf(x)<0}));view.innerHTML=h;lay('library');vidHint();
  view.querySelectorAll('[data-album]').forEach(function(b){b.onclick=function(){var nm=names[+b.getAttribute('data-album')];songOpen[nm]=!songOpen[nm];keepY(vLib)}});
  view.querySelectorAll('[data-songall]').forEach(function(b){b.onclick=function(){var nm=names[+b.getAttribute('data-songall')];songAll[nm]=!songAll[nm];keepY(vLib)}});
}

/* ---------- STATS ---------- */
var faceAll=false;
function isNum(v){return v!==null&&v!==''&&v!==undefined&&!isNaN(+v)}
function median(a){a=a.slice().sort(function(x,y){return x-y});var k=a.length;return k?(k%2?a[(k-1)/2]:(a[k/2-1]+a[k/2])/2):null}
function f1(v){return isNum(v)?String(Math.round(+v*10)/10):'–'}
function faceCard(){var f=D.face_test,hd='<div class="sec">Faces or no faces test</div>';
  if(!f||typeof f!=='object'||!Array.isArray(f.rows)||!f.rows.length)return hd+'<div class="card"><div class="empty">No test set up yet.</div></div>';
  if(filt!=='all'&&filt!==(f.brand||'rr'))return '';
  var stn={'not started':'Not started','running':'Running','finished':'Finished'},st=stn[f.state]?f.state:'not started',rows=f.rows.filter(function(r){return r&&typeof r==='object'});
  var vd=f.verdict||(st==='not started'?'Not started yet. Starts when all 12 clips have passed the checks.':st==='running'?'Running. No result yet.':'Finished.');
  function arm(a){var r=rows.filter(function(x){return x.arm===a&&isNum(x.reach)});
    function md(k){var v=r.filter(function(x){return isNum(x[k])}).map(function(x){return +x[k]});return v.length?median(v):null}
    return {n:r.length,reach:md('reach'),hold:md('hold_3s_pct'),fol:md('follows_per_1000')}}
  var A=arm('face'),B=arm('faceless'),got=A.n+B.n,h=hd+'<div class="card face"><div class="body"><div class="fst"><span class="fstate s-'+st.replace(' ','-')+'">'+stn[st]+'</span>'+(st!=='not started'?'<span class="small muted">'+got+' of '+rows.length+' clips have results</span>':'')+'</div><div class="fverd">'+esc(clean(vd))+'</div><div class="fexp">Six clips that show faces against six with the couple seen from behind, posted over two weeks, to see which gets more views. You will get a clear winner at the end.</div>';
  if(A.n>=3&&B.n>=3){function mr(nm,m){return '<tr><th>'+nm+'</th><td>'+n(Math.round(m.reach))+'</td><td>'+f1(m.hold)+(m.hold==null?'':'%')+'</td><td>'+f1(m.fol)+'</td></tr>'}
    h+='<div class="fsub">The middle result for each side</div><table class="ft med"><thead><tr><th></th><th>Reach</th><th>Watched 3 s</th><th>Follows per 1,000</th></tr></thead><tbody>'+mr('Faces',A)+mr('No faces',B)+'</tbody></table>'}
  else if(st!=='not started')h+='<div class="small muted fwait">The middle results show once 3 clips on each side have numbers.</div>';
  if(faceAll)h+='<table class="ft all"><thead><tr><th>Day</th><th>Clip</th><th>Reach</th><th>Watched 3 s</th><th>Follows per 1,000</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><th>Day '+esc(r.day)+'</th><td class="l">'+(r.arm==='face'?'Faces':'No faces')+'</td><td>'+(isNum(r.reach)?n(+r.reach):'–')+'</td><td>'+(isNum(r.hold_3s_pct)?f1(r.hold_3s_pct)+'%':'–')+'</td><td>'+f1(r.follows_per_1000)+'</td></tr>'}).join('')+'</tbody></table>';
  return h+'<button class="btn ghost full fbtn" id="faceAll" aria-expanded="'+faceAll+'">'+(faceAll?'Hide the clips':'See the '+rows.length+' planned clips')+'</button></div></div>'}
function vStats(){
  var st=D.stats||{},rows=(st.by_account||[]).filter(mine),cm=(D.comments_inbox||[]).filter(mine);
  var top=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views});
  var tv=(D.posted||[]).filter(mine).reduce(function(a,p){return a+(+p.views||0)},0);
  var g=D.growth||{},td=today(),wkp={length:nclips(weekPosts())},wv=weekViews();
  var fo=D.followers||{},fs=0,hasF=false;brandsIn().forEach(function(b){var f=fo[b.id];if(f){hasF=true;Object.keys(f).forEach(function(k){fs+=+f[k]||0})}});
  var h='<section class="hero"><div class="eye">Growth coach'+(g.week_of?' · week of '+esc(g.week_of):'')+'</div><h1>What\'s working, <em>and what to do next</em></h1><div class="mini"><div><b>'+(wv==null?(top[0]?n(top[0].views):'–'):n(wv))+'</b><span>'+(wv==null?(top[0]?'views on your best post':'views, no numbers yet'):'views on this week\'s posts')+'</span></div><div><b>'+wkp.length+'</b><span>clip'+(wkp.length===1?'':'s')+' posted this week</span></div><div><b>'+(hasF?n(fs):nclips((D.posted||[]).filter(mine)))+'</b><span>'+(hasF?'followers':'clips posted so far')+'</span></div></div>'+(wv==null||!hasF?'<p class="nn">No numbers yet for '+[wv==null?'this week\'s views':'',hasF?'':'followers'].filter(Boolean).join(' or ')+'.</p>':'')+'</section>';
  var win=g.winner||{},wp=top[0],wc=win.cover||(wp&&(wp.cover||(function(c){return c?pic(c):''})((D.clips||[]).filter(function(c){return String(c.title).toLowerCase().indexOf(String(wp.title).toLowerCase().split(' ').slice(0,3).join(' '))>=0})[0])));
  if(wp||win.title)h+='<div class="sec">Your winner<small>why it worked</small></div><div class="card"><div class="body"><div class="win">'+(wc?'<img src="'+esc(wc)+'" alt="">':'')+'<div class="grow">'+bpill((wp||win).brand||'gs')+'<h3 style="margin:6px 0 4px">'+esc(win.title||wp.title)+'</h3><div class="small"><b>'+n(win.views||(wp&&wp.views))+' views.</b> '+esc(win.why||'Why it worked is added on Mondays.')+'</div>'+(wp?'<div class="small muted">Posted '+esc(dlabel(wp.date))+'</div>':'')+(win.do_again?'<div class="small" style="margin-top:6px"><b>Do again:</b> '+esc(win.do_again)+'</div>':'')+'</div></div></div></div>';
  var dv=[0,0,0,0,0,0,0],dc=[0,0,0,0,0,0,0];(D.posted||[]).filter(mine).forEach(function(p){var d=new Date(p.date+'T12:00:00').getDay();dc[d]++;dv[d]+=(+p.views||0)});
  var sc=dv.some(Boolean)?dv:dc,mx=Math.max.apply(null,sc.concat([1])),DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],bi=sc.indexOf(mx);
  h+='<div class="sec">Best days to post<small>from your posts</small></div><div class="card"><div class="body"><div class="heat">'+DN.map(function(d,i){var a=sc[i]/mx;return '<div><i style="background:rgba(201,157,85,'+(0.15+a*0.85).toFixed(2)+')"></i>'+d+'</div>'}).join('')+'</div><div class="small muted" style="margin-top:8px"><b style="color:var(--ink)">'+(g.best_times||(function(){var l=(D.posted||[]).filter(function(p){return mine(p)&&+p.views});return l.length<5?(l.length?'Only '+plural(l.length,'post')+(l.length===1?' has':' have')+' a view count, so there is no best day yet. '+(l.length===1?'It went out on a '+['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][bi]+'.':'Most views so far: '+DN[bi]+'.'):'No view counts yet, so there is no best day yet. The bars show the days you post most.'):'Best so far: '+DN[bi]+' (most views, from '+plural(l.length,'post')+').'})())+'</b> This gets sharper as more posts and views come in.</div></div></div>';
  if(D.times&&D.times.rows)h+='<div class="sec">Your posting times<small>Sydney time</small></div><div class="card"><div class="body">'+D.times.rows.map(function(x){return '<div class="li tmr"><span class="pf '+x.platform+'">'+PA[x.platform]+'</span><div class="grow">'+brandsIn().map(function(b){var y=x[b.id];return y?'<div><b>'+esc(b.name)+'</b> '+esc(t12(y.time))+(y.days?', '+esc(y.days):'')+' · '+esc(y.len)+'</div>':''}).join('')+'</div></div>'}).join('')+'<div class="small muted" style="margin-top:8px">'+esc(D.times.note||'')+'</div></div></div>';
  var gd=g.guards||[];
  if(gd.length)h+='<div class="sec">Quality &amp; fault gates<small>'+gd.length+' active</small></div><div class="card"><div class="body">'+gd.map(function(x){return '<div class="li"><div class="grow"><div class="bl"><b>'+esc(x.label)+'</b><span class="stt '+(x.status==='warn'?'nc':'tick')+'">'+(x.status==='warn'?'Action':'Locked ✓')+'</span></div><div class="small muted" style="margin-top:4px">'+esc(x.detail)+'</div></div></div>'}).join('')+(g.data_rule?'<div class="small muted" style="margin-top:8px">'+esc(g.data_rule)+'</div>':'')+'</div></div>';
  var ln=g.learn||[];
  if(ln.length)h+='<div class="sec">Learn from these<small>top storm &amp; music posts</small></div>'+(ln.length?'<div class="hs">'+ln.map(function(l){return '<a class="vc" href="'+esc(l.link||'#')+'">'+(l.cover?'<img src="'+esc(l.cover)+'" alt="">':'<div class="ph">'+esc(l.who||'')+'</div>')+'<div class="in"><b style="color:var(--ok)">'+n(l.views)+'</b> · '+esc(l.what)+(l.who?'<div class="muted">'+esc(l.who)+'</div>':'')+'</div></a>'}).join('')+'</div>':'<div class="card"><div class="empty">The week\'s top storm and music posts show here each Monday, with what made them work.</div></div>');
  h+=faceCard();
  var nx=g.next_week||(D.schedule||[]).filter(function(x){return mine(x)&&x.date<=addDays(td,6)&&ahead(x)}).sort(function(a,b){return (a.date+(a.time||'')).localeCompare(b.date+(b.time||''))}).map(function(x){return {day:dow(x.date)+' '+t12(x.time),idea:x.title}});
  h+='<div class="sec">Booked, next 7 days<small>'+(nx.length?nx.length+' posts':'none booked')+'</small></div><div class="card"><div class="body tl">'+(nx.slice(0,6).map(function(x){return '<div class="li"><div class="tm">'+esc(x.day)+'</div><div class="grow"><h3>'+esc(x.idea)+'</h3></div></div>'}).join('')||'<div class="empty">'+(function(){var k=planRows().filter(function(r){return r.date<=addDays(td,6)}).length;return k?plural(k,'post')+' planned for the next 7 days. See the plan in Calendar. Nothing is booked yet.':'Nothing planned yet.'})()+'</div>')+'</div></div>'+(nx.length>6?'<button class="more" data-go="calendar">See all '+nx.length+' in Calendar</button>':'');
  h+='<div class="eye" style="margin:34px 2px 0;color:#1d6470">Your numbers</div>';
  h+='<div class="sec">Views by account'+(st.as_of?'<small>as of '+esc(st.as_of)+'</small>':'')+'</div><div class="card"><div class="body">'+((D.brands||[]).filter(function(b){return filt==='all'||b.id===filt}).map(function(b){return '<div style="margin-bottom:12px">'+bpill(b.id)+(rows.some(function(x){return x.brand===b.id})?'<div class="tiles" style="grid-template-columns:repeat(5,1fr);margin-top:8px">'+PL.map(function(p){var r=rows.filter(function(x){return x.brand===b.id&&x.platform===p})[0];return '<div class="tile" style="background:#f1ecdf;border-color:var(--line);padding:8px 6px;text-align:center"><span class="pf '+p+'">'+PA[p]+'</span><b style="color:var(--ink);font-size:17px;margin-top:4px">'+n(r&&r.views_7d)+'</b></div>'}).join('')+'</div>':'<div class="small muted" style="margin-top:8px">'+plural((D.posted||[]).filter(function(p){return p.brand===b.id}).length,'post')+' out, no 7-day views yet</div>')+'</div>'}).join(''))+'<div class="small muted">'+(rows.length?esc(st.label||'Views in the last 7 days.'):'The last 7 days of views show here once the numbers come in.')+'</div></div></div>';
  var pc={};(D.posted||[]).filter(mine).forEach(function(p){(p.platforms||[]).forEach(function(x){pc[x]=(pc[x]||0)+1})});var mx=Math.max.apply(null,PL.map(function(x){return pc[x]||0}).concat([1]));
  h+='<div class="sec">Posts by platform<small>all time</small></div><div class="card"><div class="body">'+PL.map(function(x){return '<div class="bar"><span>'+PN[x]+'</span><span class="tr"><i style="width:'+((pc[x]||0)/mx*100)+'%"></i></span><b>'+(pc[x]||0)+'</b></div>'}).join('')+'<div class="small muted" style="margin-top:8px">One post can go to several platforms.</div></div></div>';
  if(top.length)h+='<div class="sec">Top posts</div><div class="card"><div class="body">'+(top.length>1?top.slice(0,5):[]).map(function(p){return '<div class="li"><div class="grow">'+bpill(p.brand)+'<h3 style="margin-top:6px">'+esc(p.title)+'</h3><div class="small muted">'+esc(dlabel(p.date))+'</div></div><b style="font:700 20px var(--disp)">'+n(p.views)+'</b></div>'}).join('')+(top.length>1?'':'<div class="empty">Your winner is the only post with a view count so far. The next ones show here as the numbers come in.</div>')+'</div></div>';
  h+='<div class="sec">Comments waiting for you<small>'+cm.length+'</small></div><div class="card"><div class="body">'+(cm.map(function(c){return '<div class="li"><div class="grow">'+bpill(c.brand)+' <span class="pf '+c.platform+'">'+PA[c.platform]+'</span><h3 style="margin-top:6px">'+esc(c.who)+'</h3><div>'+esc(c.text)+'</div>'+(c.suggested_reply?'<div class="small muted" style="margin-top:4px">Suggested reply: '+esc(c.suggested_reply)+'</div><button class="btn ghost" style="min-height:44px;margin-top:6px;padding:0 12px" data-copy="'+esc(c.suggested_reply)+'">Copy reply</button>':'')+'</div>'+(c.link?'<a class="btn ghost" style="min-height:44px;padding:0 12px" href="'+esc(c.link)+'">Reply</a>':'')+'</div>'}).join('')||'<div class="empty">No comments waiting. New ones that need you show up here each day.</div>')+'</div></div>';
  view.innerHTML=h;lay('stats');
  var fa=$('faceAll');if(fa)fa.onclick=function(){faceAll=!faceAll;keepY(vStats)};
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){var t=b.getAttribute('data-copy');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast('Reply copied')},function(){toast('Couldn\'t copy')})}});
}

/* ---------- ACCOUNTS ---------- */
function alertsRow(){var n=window.Notification;if(!n)return '';var p=n.permission;return '<h3 style="margin-top:18px">Phone alerts</h3><div class="small muted" style="margin:4px 0 8px">'+(p==='granted'?'On. You get a message while this app is open on your phone or in the background. If it is fully closed, open it to check.':p==='denied'?'Blocked in your phone settings.':'Get a message about new clips while this app is open or in the background.')+'</div>'+(p==='default'?'<button class="btn brass full" id="alOn">Turn on alerts</button>':'')}
function accounts(){var b=D.brands||[],max=D.max_brands||6,h='<div class="grab"></div><h2>Your accounts</h2><div class="muted small" style="margin:2px 0 10px">'+b.length+' of '+max+' brands set up, 5 platforms each.</div>';
  h+=b.map(function(x){return '<div class="acc"><div><span class="pill" style="background:'+x.colour+'">'+esc(x.name)+'</span><div class="small muted" style="margin-top:4px">'+esc(x.kind||'')+'</div></div>'+PL.map(function(p){var hd=(x.accounts||{})[p];return '<span class="pf '+p+(hd?'':' off')+'" title="'+esc(hd||'not set up')+'">'+PA[p]+'</span>'}).join('')+'</div>'+
    '<div class="small muted" style="padding:0 0 8px">'+PL.map(function(p){return (x.accounts||{})[p]?PA[p]+' '+esc(x.accounts[p]):''}).filter(Boolean).join(' · ')+'</div>'}).join('');
  var spare=D.spare_slots||[];for(var i=b.length;i<max;i++)h+='<div class="acc"><div class="muted">'+esc(spare[i-b.length]||'Spare slot '+(i+1))+'<div class="small">ready to set up</div></div>'+PL.map(function(p){return '<span class="pf off">'+PA[p]+'</span>'}).join('')+'</div>';
  h+='<div class="small muted" style="margin:10px 0 4px">New accounts show up here by themselves.</div>'+alertsRow()+(outside()?'<h3 style="margin-top:18px">Passcode</h3><div class="small muted">'+(S('pass','')?'Saved on this device. Approve and Bin are on.':'Needed once on this device for Approve and Bin.')+'</div><button class="btn ghost full" type="button" data-pass style="margin-top:8px">'+(S('pass','')?'Change passcode':'Type passcode')+'</button>':'')+themePicker()+'<div class="small muted" style="text-align:center;margin:12px 0 8px">Social Manager v3.8</div><button class="btn full" id="closeS">Close</button>';
  $('sheet').innerHTML=h;$('ovl').hidden=false;$('closeS').onclick=function(){$('ovl').hidden=true};var ao=$('alOn');if(ao)ao.onclick=askAlerts;
  $('sheet').querySelectorAll('[data-theme]').forEach(function(b){b.onclick=function(){W('theme',b.getAttribute('data-theme'));applyTheme(b.getAttribute('data-theme'));accounts()}})}
$('ovl').onclick=function(e){if(e.target===$('ovl'))$('ovl').hidden=true};
$('accBtn').onclick=accounts;

/* ---------- THEMES ---------- */
var THEMES={granite:{n:'Granite Teal + Sand',v:{pine:'#14363d',pine2:'#1a434b',green:'#16525c',brass:'#d8b47c',brass2:'#ead0a2',bg:'linear-gradient(180deg,#1d6470 0%,#227380 50%,#27808c 100%)',tile:'rgba(8,35,40,.42)'}},
 slate:{n:'Storm Slate + Copper',v:{pine:'#1c2b31',pine2:'#22363e',green:'#2a6f7c',brass:'#c8743a',brass2:'#e6a066',bg:'linear-gradient(180deg,#2f4c57 0%,#36596a 50%,#3d6577 100%)',tile:'rgba(15,30,36,.45)'}},
 earth:{n:'Outback Earth',v:{pine:'#2e1711',pine2:'#3c1f16',green:'#5e2a1c',brass:'#d9b26a',brass2:'#ecca86',bg:'linear-gradient(180deg,#7a3524 0%,#8a412b 50%,#97502f 100%)',tile:'rgba(40,15,8,.4)'}}};
function applyTheme(k){if(k==='redgum')k='earth';var t=THEMES[k]||THEMES.granite,r=document.documentElement.style;Object.keys(t.v).forEach(function(x){r.setProperty('--'+x,t.v[x])});var m=document.querySelector('meta[name=theme-color]');if(m)m.content=t.v.pine2}
applyTheme(S('theme','granite'));
function themePicker(){var c=S('theme','granite');if(c==='redgum')c='earth';return '<h3 style="margin-top:18px">App colours</h3><div class="themes">'+Object.keys(THEMES).map(function(k){var v=THEMES[k].v;return '<button class="'+(k===c?'on':'')+'" data-theme="'+k+'"><i><b style="background:'+v.pine2+'"></b><b style="background:'+v.bg.match(/#[0-9a-f]{6}/i)[0]+'"></b><b style="background:'+v.brass+'"></b></i>'+THEMES[k].n+'</button>'}).join('')+'</div>'}

/* ---------- SHELL ---------- */
var ICON={today:'<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',approve:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M10 9.5v5l4-2.5z"/>',calendar:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',library:'<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',stats:'<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'};
var TABS=[['today','Today',vToday],['approve','Approve',vApprove],['calendar','Calendar',vCal],['library','Library',vLib],['stats','Growth',vStats]];
function cur(){var h=location.hash.slice(1);return TABS.some(function(t){return t[0]===h})?h:'today'}
function render(){view.setAttribute('data-tab',cur());if(D)side();if(!D)return;drawBanner();var c=cur(),wq=waiting().length,tk=openTasks().length,nc=newCounts();
  $('tabbar').innerHTML=TABS.map(function(t){var bd=t[0]==='approve'&&wq?wq:t[0]==='today'&&tk?tk:0,nn=t[0]==='approve'?nc.approve:t[0]==='today'?nc.today:0;return '<button class="'+(t[0]===c?'on" aria-current="page':'')+'" data-t="'+t[0]+'"><svg viewBox="0 0 24 24">'+ICON[t[0]]+'</svg>'+t[1]+(nn?'<span class="bd nw" aria-label="'+nn+' new">'+nn+'</span>':bd?'<span class="bd">'+bd+'</span>':'')+'</button>'}).join('');
  $('tabbar').querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-t')}});
  $('seg').innerHTML=[['all','All']].concat((D.brands||[]).map(function(b){return [b.id,b.name]})).map(function(x){return '<button class="'+(x[0]===filt?'on" aria-current="true':'')+'" data-b="'+x[0]+'">'+esc(x[1])+'</button>'}).join('');
  $('seg').querySelectorAll('[data-b]').forEach(function(b){b.onclick=function(){filt=b.getAttribute('data-b');W('brand',filt);render()}});
    TABS.filter(function(t){return t[0]===c})[0][2]();
  if(render.last!==c){view.classList.remove('enter');void view.offsetWidth;view.classList.add('enter');render.last=c}
  var sp=$('splash');if(sp&&!sp.classList.contains('out')){sp.classList.add('out');setTimeout(function(){sp.remove()},500)}
  view.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-go')}});
}
function fresh(){if(!D||!D.updated_at)return '';var m=Math.round((Date.now()-new Date(D.updated_at))/6e4);return m<2?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
$('nextBtn').onclick=function(){var go=waiting().length?'approve':'calendar';if(cur()!==go){location.hash=go;return}
  var c=[].slice.call(view.querySelectorAll(go==='approve'?'.card.aq':'.sec')).filter(function(e){return e.getBoundingClientRect().top>200})[0];
  if(c)scrollTo({top:c.getBoundingClientRect().top+scrollY-130,behavior:'smooth'});else scrollTo({top:0,behavior:'smooth'})};
window.addEventListener('hashchange',function(){SUB='';$('ovl').hidden=true;commitSeen();render();scrollTo(0,0)});
function plain(j){return JSON.parse(JSON.stringify(j).replace(/Waiting for Antigravity to book it/g,'Waiting to be booked').replace(/Antigravity handles the release steps/g,'Release steps are being handled').replace(/Antigravity fills this in each day from[^"]*/g,'No view numbers have come in yet.'))}
/* clips made by joining several short AI shots (Ryan, 25 Dec 2026: one shot per video). Hidden, not deleted. */
var JOINED=['aq-04','aq-05','aq-07'];
function norm(j){
  if(j.brands&&!Array.isArray(j.brands)){var cols={granite_storms:'#2C5A6E',redgum_revival:'#8A3B22',granite_thunder:'#8A3B22'},ids={granite_storms:'gs',redgum_revival:'rr',granite_thunder:'rr'};
    j.brands=Object.keys(j.brands).map(function(k){var b=j.brands[k],acc={};(b.platforms||[]).forEach(function(p){acc[pk(p)]=b.handle});return {id:ids[k]||k,name:b.name||k.replace(/_/g,' ').replace(/\b./g,function(c){return c.toUpperCase()}),colour:b.colour||cols[k]||'#555',accounts:b.accounts||acc,rules:b.rules||[]}})}
  var bmap={'Granite Storms':'gs','Redgum Revival':'rr','Granite Thunder':'rr'}; /* old name kept only so an old feed still maps to the right brand; never shown */
  ['do_this_now','approve_queue','schedule','posted','comments_inbox','ready_not_posted','plan'].forEach(function(k){if(j[k]&&!Array.isArray(j[k]))j[k]=[];(j[k]||[]).forEach(function(x){if(!x)return;if(bmap[x.brand])x.brand=bmap[x.brand];if(x.preview_url&&!x.video_url)x.video_url=x.preview_url;if(x.thumb_url&&!x.cover)x.cover=x.thumb_url;if(x.platforms)x.platforms=x.platforms.map(pk)})});
  ['approve_queue','do_this_now','tips','comments_inbox','ready_not_posted','posted','schedule','ai_videos','plan'].forEach(function(k){(j[k]||[]).forEach(function(x){if(!x)return;['title','caption','why','text','note_from_ryan','qc','song'].forEach(function(f){if(typeof x[f]==='string')x[f]=clean(x[f])})})});
  (j.brands||[]).forEach(function(b){if(typeof b.name==='string')b.name=clean(b.name);b.rules=(b.rules||[]).map(clean);if(b.accounts_note)b.accounts_note=clean(b.accounts_note);Object.keys(b.accounts||{}).forEach(function(k){b.accounts[k]=clean(b.accounts[k])})});
  var m=j.music||{};if(m.artist)m.artist=clean(m.artist);
  if(j.songs&&!Array.isArray(j.songs))j.songs=[];if(j.face_test&&typeof j.face_test!=='object')j.face_test=null;
  j.joined_hidden=(j.approve_queue||[]).filter(function(a){return a&&JOINED.indexOf(a.id)>=0});j.approve_queue=(j.approve_queue||[]).filter(function(a){return a&&JOINED.indexOf(a.id)<0});
  return j}
function pk(p){p=String(p).toLowerCase();return p.indexOf('face')>=0?'facebook':p.indexOf('insta')>=0?'instagram':p.indexOf('tik')>=0?'tiktok':p.indexOf('you')>=0?'youtube':p==='x'||p.indexOf('twitter')>=0?'x':p}
var OFF=false,loading=false;
function updTxt(){var t=S('synced',0);if(!t)return OFF?'Offline · showing the saved copy':'Updating…';var tm=new Date(t).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'}).replace(/\s?([ap])m/i,function(m,x){return ' '+x.toLowerCase()+'m'});var da=D&&D.updated_at?new Date(D.updated_at):0;if(!OFF&&da&&Date.now()-da>18e5)return 'Posts as of '+dow(D.updated_at.slice(0,10))+' '+t12(D.updated_at.slice(11,16));return OFF?'Offline · showing the copy saved at '+tm:'Updated '+tm+' · '+ago(t)}
/* redraw only when something changed, and never over a clip that is playing or a note being typed */
var SIG='',WAITING=false;
function sig(){return JSON.stringify(D)+OFF+today()+bookedAhead().length+lateOnes().length}
function busy(){var f=document.activeElement;return !!($('player')||!$('ovl').hidden||(f&&f.tagName==='INPUT'&&view.contains(f))||[].some.call(view.querySelectorAll('.note.show'),function(i){return i.id.indexOf('n-')===0&&i.value})||[].some.call(view.querySelectorAll('video'),function(v){return !v.paused&&!v.muted}))}
function redraw(){var k=sig();if(k===SIG){var y=view.querySelector('.syn');if(y)y.innerHTML='<i></i>'+updTxt();return}if(busy()){WAITING=true;return}WAITING=false;SIG=k;keepY(render)}
setInterval(function(){if(D&&(WAITING||!document.hidden))redraw()},6e4);
function load(cb){loading=true;fetch('social_state.json?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){OFF=false;loading=false;W('synced',Date.now());D=norm(plain(j));W('cache',j);redraw();if(D.write_url&&!needPass()){if(S('pending',0))sendDecisions();else readInbox().then(function(x){if(takeIn(x)&&!busy())keepY(render);heal(x)}).catch(function(){})}if(cb)cb(true)}).catch(function(){loading=false;OFF=true;if(!D){var c=S('cache',null);if(c)D=norm(plain(c))}if(cb)cb(false);if(D)redraw();else view.innerHTML='<div class="card"><div class="empty">Couldn\'t load your data yet. Check your signal and pull down to try again.</div></div>'})}
/* ---- alerts: one notification per new id; alerts.json may be one object or a list ---- */
function alertList(j){var l=[];if(Array.isArray(j))l=j;else if(j&&typeof j==='object'){if(Array.isArray(j.alerts))l=j.alerts;else{if(j.id)l.push(j);if(Array.isArray(j.history))l=l.concat(j.history)}}
  var seen={},out=[];l.forEach(function(a){if(a&&a.id!=null&&!seen[a.id]){seen[a.id]=1;out.push(a)}});
  out.sort(function(a,b){return String(b.at||'').localeCompare(String(a.at||''))});return out}
/* Android phones only allow alerts through a service worker; sw.js does that and nothing else (it saves no pages) */
var SWR=null;try{if(navigator.serviceWorker)navigator.serviceWorker.register('sw.js').then(function(r){SWR=r},function(){})}catch(e){}
function showNotice(a){var t=clean(a.title||'Social Manager'),b=clean(a.short||a.text||'');
  try{if(window.Notification&&Notification.permission==='granted'){var o={body:b,tag:'sm-'+a.id};if(SWR)SWR.showNotification(t,o);else new Notification(t,o)}}catch(e){}
  W('banner',{id:a.id,title:t,short:b,at:a.at||''});drawBanner();refreshNew()}
function drawBanner(){var b=S('banner',null),el=$('banner');if(!el)return;if(!b||S('banner_off','')===b.id||cur()!=='today'){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;el.innerHTML='<div class="bn-t"><b>'+esc(b.title)+'</b><span>'+esc(b.short)+'</span></div><button class="bn-x" id="bnX" aria-label="Dismiss">✕</button>';
  $('bnX').onclick=function(){W('banner_off',b.id);drawBanner();refreshNew()}}
function checkAlerts(cb){fetch('alerts.json?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  var l=alertList(j),first=S('alerts_seen',null)===null,seen=S('alerts_seen',[]);
  var was=JSON.stringify(ALERTS);ALERTS=l.slice(0,20);W('alerts_cache',ALERTS);if(JSON.stringify(ALERTS)!==was&&D&&cur()==='today'&&!document.querySelector('#deck'))render();
  var fresh=l.filter(function(a){return seen.indexOf(String(a.id))<0&&!a.quiet}); /* v3.4: history entries marked quiet are listed in What's new but never ring the phone */
  if(first&&fresh.length>1){fresh=fresh.slice(0,1)}
  fresh.slice().reverse().forEach(function(a){showNotice(a)});
  l.forEach(function(a){if(seen.indexOf(String(a.id))<0)seen.push(String(a.id))});W('alerts_seen',seen.slice(-200));if(cb)cb(fresh.length)}).catch(function(){if(cb)cb(0)})}
function askAlerts(){try{if(window.Notification&&Notification.permission==='default'){toast('Asking your phone. Tap Allow.');Notification.requestPermission().then(function(p){accounts();if(p==='default')toast('Alerts are still off. Tap Allow when your phone asks.')})}}catch(e){}}
window.addEventListener('online',function(){load();checkAlerts()});
drawBanner();$('banner').onclick=function(e){if(e.target.id!=='bnX')location.hash='approve'};load();checkAlerts();setInterval(function(){load()},5*60*1000);setInterval(function(){checkAlerts()},15*60*1000);
(function(){var y0=null,pt=$('ptr'),go=false;
  document.addEventListener('touchstart',function(e){y0=(scrollY<=0&&$('ovl').hidden)?e.touches[0].clientY:null;go=false},{passive:true});
  document.addEventListener('touchmove',function(e){if(y0==null)return;var dy=e.touches[0].clientY-y0;go=dy>80;pt.textContent=go?'Let go to refresh':'Pull to refresh';pt.className=dy>20?'show':''},{passive:true});
  document.addEventListener('touchend',function(){if(y0==null)return;y0=null;if(go){pt.textContent='Refreshing…';load(function(ok){pt.className='';toast(ok?'Up to date':'No signal. Showing the saved copy.');checkAlerts()})}else pt.className=''},{passive:true});
})();
document.addEventListener('visibilitychange',function(){if(document.hidden){commitSeen();if(TMR&&!needPass())queueSend(0)}else{load();checkAlerts()}});window.addEventListener('pagehide',commitSeen);
})();

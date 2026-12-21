(function(){'use strict';
var D=null,view=document.getElementById('view');
var PN={facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube',x:'X'},PA={facebook:'FB',instagram:'IG',tiktok:'TT',youtube:'YT',x:'X'},PL=['facebook','instagram','tiktok','youtube','x'];
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function S(k,d){try{var v=localStorage.getItem('sm.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}}
function W(k,v){try{localStorage.setItem('sm.'+k,JSON.stringify(v))}catch(e){}}
function toast(m){var t=$('toast');t.textContent=m;t.className='show';clearTimeout(toast.h);toast.h=setTimeout(function(){t.className=''},2400)}
function n(x){if(x==null||x==='')return '–';x=+x;return x>=1e6?(x/1e6).toFixed(1).replace('.0','')+'M':x>=1e4?Math.round(x/1e3)+'K':x>=1e3?(x/1e3).toFixed(1).replace('.0','')+'K':String(x)}
function brand(id){return (D.brands||[]).filter(function(b){return b.id===id})[0]||{name:id,colour:'#555'}}
function bpill(id){var b=brand(id);return '<span class="pill" style="background:'+b.colour+'">'+esc(b.name)+'</span>'}
function plats(list){return '<span class="plats">'+PL.map(function(p){return '<span class="pf '+p+((list||[]).indexOf(p)<0?' off':'')+'" title="'+PN[p]+'">'+PA[p]+'</span>'}).join('')+'</span>'}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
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
/* v3.3: only clips that passed the gate are shown; bins are remembered for good */
function binned(){var b=S('binned',null)||{};return {ids:b.ids||[],clip_ids:b.clip_ids||[],map:b.map||{}}}
function isBinned(a){var b=binned(),sb=(D&&D.binned_clip_ids)||[];return b.ids.indexOf(a.id)>=0||!!(a.clip_id&&(b.clip_ids.indexOf(a.clip_id)>=0||sb.indexOf(a.clip_id)>=0))}
function addBinned(id){var b=binned(),a=((D&&D.approve_queue)||[]).filter(function(x){return x.id===id})[0],cid=(a&&a.clip_id)||b.map[id]||'';
  if(b.ids.indexOf(id)<0)b.ids.push(id);if(cid&&b.clip_ids.indexOf(cid)<0)b.clip_ids.push(cid);if(cid)b.map[id]=cid;W('binned',b)}
function delBinned(id){var b=binned(),cid=b.map[id]||'';b.ids=b.ids.filter(function(x){return x!==id});if(cid){b.clip_ids=b.clip_ids.filter(function(x){return x!==cid});delete b.map[id]}W('binned',b)}
function clipOf(id){var a=((D&&D.approve_queue)||[]).filter(function(x){return x.id===id})[0];return (a&&a.clip_id)||binned().map[id]||''}
function mmss(sec){sec=Math.max(0,Math.floor(+sec||0));return Math.floor(sec/60)+':'+('0'+sec%60).slice(-2)}
function soundLine(a){var s=a.sound;if(!s||typeof s!=='object')return '';
  if(s.mode==='music_only'){if(!s.song||isNaN(parseFloat(s.start_s)))return '';return 'Sound: music only, '+s.song+' from '+mmss(s.start_s)}
  if(s.mode==='real_sound_only')return 'Sound: real thunder, no music';return ''}
function passed(a){return a.gate_pass===true&&(a.kind==='still'||!!soundLine(a))}
function pic(a){return a.cover||a.image_url||''}
function whenTxt(w){var m=String(w||'').match(/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)/);if(m)return dlabel(m[1])+', '+t12(m[2]);m=String(w||'').match(/^(\d{4}-\d\d-\d\d)$/);if(m)return dlabel(m[1]);return w?String(w):'Day and time not set yet'}
function resBadge(a){var w=+a.width,h=+a.height;if(!(w&&h)){var m=String((a.checks||{}).resolution||'').match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);if(m){w=+m[1];h=+m[2]}}
  if(!(w&&h))return '';var big=Math.max(w,h),sm=Math.min(w,h);return big>=3000||sm>=2000?'4K':sm>=700?'HD':''}
function liveQ(){var d=dec();return (D.approve_queue||[]).filter(function(a){return !d[a.id]&&['posted','approved','binned'].indexOf(a.status)<0&&!isBinned(a)})}
function waiting(){return liveQ().filter(passed)}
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

/* ---------- TODAY ---------- */
function vToday(){
  var tasks=openTasks().filter(mine),wq=waiting().filter(mine),td=today(),allq=(D.approve_queue||[]).filter(mine),dc=dec();
  var up=(D.schedule||[]).filter(function(s){return mine(s)&&s.date>=td}).sort(function(a,b){return (a.date+a.time).localeCompare(b.date+b.time)});
  var dt=doneTasks(),doneN=Object.keys(dt).filter(function(k){return String(dt[k]).slice(0,10)===td}).length+Object.keys(dc).filter(function(k){return String(dc[k].at||'').slice(0,10)===td}).length;
  var tot=doneN+tasks.length+wq.length,pct=tot?Math.round(doneN/tot*100):100;
  var head=tasks.length+wq.length?(tasks.length?tasks.length+' job'+(tasks.length>1?'s':''):'')+(tasks.length&&wq.length?' and ':'')+(wq.length?wq.length+' clip'+(wq.length>1?'s':''):'')+' need you':'All clear. Nothing needs you.';
  var h='<section class="hero home">'+'<div class="dk"><div class="ring" style="--p:'+pct+'"><div>'+(tot?'<b>'+doneN+'/'+tot+'</b><span>done today</span>':'<b>✓</b><span>all clear</span>')+'</div></div><div><h1>'+esc(head)+'</h1><div class="sub">'+esc(dlabel(td,true))+'</div><div class="syn'+(OFF?' off':'')+'"><i></i>'+updTxt()+'</div></div></div>'+kpi(wq.length);
  if(wq.length){var a0=wq[0],a1=wq[1];
    h+='<div class="lab">Swipe to decide<small>1 of '+wq.length+' · tap for sound</small></div><div class="stack">'+(a1?'<div class="cd back"><img src="'+esc(pic(a1))+'" alt=""></div>':'')+deckCard(a0)+'</div>'+
    '<div class="dacts"><button class="no" data-sw="bin" aria-label="Bin">✕</button><button class="un" data-sw="undo" aria-label="Undo"'+(UNDO.length?'':' disabled')+'>↺</button><button class="yes" data-sw="ok" aria-label="Approve">✓</button></div>'+
    '<button class="dlink" data-go-aq="'+esc(a0.id)+'">See full details and caption</button>'}
  else if(!UNDO.length)h+='<div class="sub" style="text-align:center;margin-top:14px">No clips waiting for your OK right now.</div>';
  if(!wq.length&&UNDO.length)h+='<div class="dacts"><button class="un" data-sw="undo">↺</button></div><div class="sub" style="text-align:center">All decided. Tap ↺ to undo the last one.</div>';
  h+=fixNote();h+='</section>';
  var dn=Object.keys(dc).filter(function(k){return allq.some(function(a){return a.id===k})}).length;
  if(dn)h+='<div class="sendline">'+(D.write_url?(S('sent_at','')?'✓ '+dn+' decision'+(dn>1?'s':'')+' sent to Antigravity':'Sending your decisions…'):'<button class="btn brass full" id="sendDec2">Send '+dn+' decision'+(dn>1?'s':'')+' to Antigravity</button>')+'</div>';
  h+='<div class="sec">Do this now'+(tasks.length?'<small>'+tasks.length+' left</small>':'')+'</div>';
  h+=tasks.length?tasks.map(taskCard).join(''):'<div class="card"><div class="empty">Nothing for you to do right now. New clips will show in Approve.</div></div>';
  if(up.length)h+='<button class="more" data-go="calendar" style="margin-top:12px">See all '+up.length+' booked posts in Calendar</button>';
  h+='<div class="sec">Your content<small>today</small></div>'+pillars(up);
  h+='<div class="sec">Platforms this week<small>Monday to Sunday</small></div><div class="card"><div class="body">'+cadence()+'</div></div>';
  var best=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views})[0];
  if(best)h+='<div class="sec">Best post so far</div><div class="card"><div class="body"><div class="li">'+(best.cover?'<img class="th" src="'+esc(best.cover)+'" alt="">':'')+'<div class="grow">'+bpill(best.brand)+'<h3 style="margin-top:6px">'+esc(best.title)+'</h3><div class="small muted">'+esc(dlabel(best.date))+' · '+(best.platforms||[]).map(function(x){return PN[x]}).join(', ')+'</div></div><b class="big">'+n(best.views)+'<small>views</small></b></div></div></div>';
  var tips=(D.tips||[]).filter(function(t){return filt==='all'||t.brand==='all'||t.brand===filt});
  if(tips.length)h+='<div class="sec">Good to know<small>'+tips.length+'</small></div><div class="card"><div class="body">'+tips.map(function(t){return '<div class="tip"><b>'+esc(t.title)+'</b><div class="small muted">'+esc(t.text)+'</div></div>'}).join('')+'</div></div>';
  view.innerHTML=h;
  deckWire();var sd2=$('sendDec2');if(sd2)sd2.onclick=sendDecisions;
  view.querySelectorAll('[data-go-aq]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-go-aq');location.hash='approve';setTimeout(function(){var c=$('c-'+id);if(c)c.scrollIntoView({block:'start'});scrollBy(0,-130)},60)}});
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Caption copied')}});
  view.querySelectorAll('[data-done]').forEach(function(b){b.onclick=function(){var d=doneTasks();d[b.getAttribute('data-done')]=new Date().toISOString();W('done',d);if(D.write_url)sendDecisions();else toast('Ticked off');render()}});
}
var UNDO=[];
function taskKind(t){return t.button||(t.open?'open':t.save_url?'save':t.caption?'copy':'done')}
function taskCard(t){var k=taskKind(t),btn='',tick='';
  if(k==='open')btn='<a class="btn brass" href="'+esc(t.open)+'">Open '+esc(t.open_label||'link')+'</a>';
  else if(k==='save')btn='<a class="btn brass" href="'+esc(t.save_url)+'">Save video</a>';
  else if(k==='copy')btn='<button class="btn brass" data-copy="'+esc(t.caption)+'">Copy caption</button>';
  else btn='<button class="btn brass" data-done="'+esc(t.id)+'">Done</button>';
  if(k!=='done')tick='<button class="tick44" data-done="'+esc(t.id)+'" aria-label="Mark as done">✓<span>Done</span></button>';
  return '<div class="card task" id="t-'+esc(t.id)+'"><div class="body"><div class="tmeta">'+bpill(t.brand)+'<span class="mins">⏱ '+(t.minutes||5)+' min</span>'+newPill(t.id)+(t.priority==='high'?'<span class="hp">Top job</span>':'')+'</div><h2>'+esc(t.title)+'</h2><div class="muted small">'+esc(t.why)+'</div>'+(t.cover&&k==='save'?'<img class="tcov" src="'+esc(t.cover)+'" alt="">':'')+'<div class="acts">'+btn+tick+'</div></div></div>'}
function deckCard(a){var sl=soundLine(a),still=a.kind==='still'||!a.video_url;return '<div class="cd top" id="deck" data-id="'+esc(a.id)+'">'+(still?'<img src="'+esc(pic(a))+'" alt="">':'<video src="'+esc(a.video_url)+'" poster="'+esc(pic(a))+'" muted autoplay loop playsinline preload="metadata"></video>')+'<div class="vbar"><i></i></div><div class="stp ok">APPROVE</div><div class="stp bin">BIN</div><em>✓ passed the checks</em>'+newPill(a.id)+'<div class="g"><h3>'+esc(a.title)+'</h3><p class="snd">'+esc(sl)+(resBadge(a)?(sl?' ':'')+'<b class="res">'+resBadge(a)+'</b>':'')+'</p><p>'+esc(brand(a.brand).name)+' · '+(still?'Picture':(a.seconds||'')+' s')+' · '+(a.platforms||[]).map(function(x){return PA[x]}).join(' ')+' · '+(a.ai?'AI, labelled':'real footage')+'</p></div></div>'}
function decide(id,ok){try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}setDec(id,{ok:ok,note:'',at:new Date().toISOString()});if(!ok)addBinned(id);UNDO.push(id);if(D.write_url)sendDecisions();toast(ok?'Approved':'Binned. You can add a reason in the Approve tab.');render()}
function deckWire(){
  view.querySelectorAll('[data-sw]').forEach(function(b){b.onclick=function(){var k=b.getAttribute('data-sw'),c=$('deck');
    if(k==='undo'){var id=UNDO.pop();if(id){setDec(id,null);delBinned(id);if(D.write_url)sendDecisions();toast('Undone');render()}return}
    if(!c)return;fly(c,k==='ok')}});
  var c=$('deck');if(!c)return;var v=c.querySelector('video'),x0=null,dx=0,moved=false;
  if(v){v.addEventListener('timeupdate',function(){var i=c.querySelector('.vbar i');if(i&&v.duration)i.style.width=(v.currentTime/v.duration*100)+'%'});}
  c.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;dx=0;moved=false;c.style.transition='none'},{passive:true});
  c.addEventListener('touchmove',function(e){if(x0==null)return;dx=e.touches[0].clientX-x0;if(Math.abs(dx)>8)moved=true;c.style.transform='translateX('+dx+'px) rotate('+(dx/18)+'deg)';c.querySelector('.stp.ok').style.opacity=Math.max(0,Math.min(1,dx/90));c.querySelector('.stp.bin').style.opacity=Math.max(0,Math.min(1,-dx/90))},{passive:true});
  c.addEventListener('touchend',function(){if(x0==null)return;x0=null;c.style.transition='';if(Math.abs(dx)>100)fly(c,dx>0);else{c.style.transform='';c.querySelectorAll('.stp').forEach(function(s){s.style.opacity=0})}});
  c.addEventListener('click',function(){if(moved)return;if(v){v.muted=!v.muted;toast(v.muted?'Sound off':'Sound on')}});
}
function fly(c,ok){c.style.transition='transform .28s ease, opacity .28s';c.style.transform='translateX('+(ok?520:-520)+'px) rotate('+(ok?24:-24)+'deg)';c.style.opacity=0;setTimeout(function(){decide(c.getAttribute('data-id'),ok)},230)}
var DEFT={tiktok:5,instagram:4,facebook:4,youtube:3,x:7};
function target(p){var c=(D.cadence_per_week||{})[p];if(Array.isArray(c))c=c[0];c=+c;return c>0?c:DEFT[p]}
/* ONE definition of "posts this week": posted[] entries dated Monday to Sunday of the current week */
function weekPosts(){var ws=weekStart(today()),we=addDays(ws,6);return (D.posted||[]).filter(function(p){return mine(p)&&p.date>=ws&&p.date<=we})}
function weekByPlat(){var c={};weekPosts().forEach(function(p){(p.platforms||[]).forEach(function(x){c[x]=(c[x]||0)+1})});return c}
function weekViews(){var wp=weekPosts(),has=wp.some(function(p){return +p.views>0});return has?wp.reduce(function(a,p){return a+(+p.views||0)},0):null}
function cadence(){var by=weekByPlat(),nb=brandsIn().length||1;
  return PL.map(function(p){var c=by[p]||0,t=target(p)*nb;return '<div class="bar"><span>'+PN[p]+'</span><span class="tr'+(c<t?' lo':'')+'"><i style="width:'+Math.min(100,c/t*100)+'%"></i></span><b>'+c+' of '+t+'</b></div>'}).join('')+'<div class="small muted" style="margin-top:8px">Posts this week (Monday to Sunday) against the weekly goal. Gold means not there yet.</div>'}
function item(s){var st=s.status==='posted'?'<span class="stt tick">Posted ✓</span>':s.status==='held'?'<span class="stt" style="color:#9a6b12">Waiting for your OK</span>':s.status==='approved'?'<span class="stt tick">Approved</span>':'<span class="stt muted">Planned</span>';
  return '<div class="li"><div class="tm">'+(s.date===today()?esc(t12(s.time)):esc(dow(s.date))+'<br>'+esc(t12(s.time)))+'</div>'+(s.cover?'<img class="th" src="'+esc(s.cover)+'" alt="">':'')+'<div class="grow"><div class="bl">'+bpill(s.brand)+st+'</div><h3 style="margin:6px 0 6px">'+esc(s.title)+'</h3>'+plats(s.platforms)+'</div></div>'}
function brandsIn(){return (D.brands||[]).filter(function(b){return filt==='all'||b.id===filt})}
function kpi(wq){var wp=weekPosts(),v=weekViews();
  return '<div class="mini"><div><b>'+wp.length+'</b><span>posts this week</span></div><div><b>'+(v==null?'–':n(v))+'</b><span>views on this week\'s posts</span></div><div><b>'+wq+'</b><span>clips to approve</span></div></div>'}
function pillars(up){
  var reels=up.filter(function(s){return (s.platforms||[]).some(function(p){return p!=='x'})}).length,ai=(D.ai_videos||[]).filter(mine).length,songs=((D.music||{}).songs||[]).length;
  return '<div class="pil"><button data-go="calendar"><span class="k">Booked posts</span><b>'+reels+' coming up</b><span class="s">'+((D.ready_not_posted||[]).filter(mine).length)+' cut and ready</span></button>'+
  '<button data-go="library"><span class="k">Music &amp; AI</span><b>'+ai+' AI clip'+(ai===1?'':'s')+'</b><span class="s">'+songs+' songs</span></button></div>'}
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
function qualTxt(a){var c=a.checks||{};if(c.resolution)return c.resolution;var w=+a.width,h=+a.height;return w&&h?(resBadge(a)||'')+' '+w+' x '+h:''}
function vApprove(){
  var d=dec(),all=(D.approve_queue||[]).filter(mine),w=waiting().filter(mine),dn=all.filter(function(a){return d[a.id]});
  var ai=w.filter(function(a){return a.ai}).length,nw=w.filter(function(a){return isNew(a.id)}).length,fx=fixingN();
  var h='<section class="hero"><div class="eye">Approve queue</div><h1>'+(w.length?w.length+' ready <em>for your OK</em>':fx?'Nothing to approve <em>yet</em>':'Queue clear. <em>All checked.</em>')+'</h1>'+(w.length?'<div class="mini"><div><b>'+w.length+'</b><span>passed the checks</span></div><div class="'+(nw?'amber':'')+'"><b>'+nw+'</b><span>new since you looked</span></div><div><b>'+ai+'/'+w.length+'</b><span>AI, labelled</span></div></div><div class="sub" style="margin-top:12px">Watch each clip, then tap Approve and send, or Bin. If there is no signal, your choice is kept and sent later.</div>':'')+'<div class="syn'+(OFF?' off':'')+'"><i></i>'+updTxt()+'</div>'+fixNote()+'</section>';
  h+=w.map(function(a){var rb=resBadge(a),still=a.kind==='still'||!a.video_url,sl=soundLine(a);return '<div class="card aq" id="c-'+esc(a.id)+'"><div class="media">'+(still?'<img src="'+esc(pic(a))+'" alt="">':'<video src="'+esc(a.video_url)+'" poster="'+esc(pic(a))+'" playsinline preload="none"></video><button class="play" aria-label="Play" data-play="'+esc(a.id)+'"></button>')+'<div class="top">'+bpill(a.brand)+(a.ai?'<span class="pill ai">AI label on</span>':'<span class="pill noai">Real footage</span>')+newPill(a.id)+'</div><span class="len">'+(rb?'<b class="res">'+rb+'</b> ':'')+(still?'Picture':(a.seconds||'')+' s')+'</span></div>'+
  '<div class="body"><h2>'+esc(a.title)+'</h2>'+(a.note_from_ryan?'<div class="yousaid">'+esc(a.note_from_ryan)+'</div>':'')+(sl?'<div class="snd">'+esc(sl)+'</div>':'')+checks(a)+(a.slot?'<div class="small muted" style="margin-top:8px">'+esc(a.slot)+'</div>':'')+postsHtml(a)+
  '<div class="acts"><button class="btn ghost" data-bin="'+esc(a.id)+'">Bin</button><button class="btn" data-ok="'+esc(a.id)+'">Approve and send</button></div><input class="note" id="n-'+esc(a.id)+'" placeholder="One line: why bin it? (then tap Bin again)"><div class="small muted binhint">Binned clips stay hidden. Undo brings it back straight away.</div></div></div>'}).join('')||'<div class="card"><div class="empty">Nothing waiting for your OK. When a clip passes the checks it shows here, ready to watch.</div></div>';
  if(dn.length){h+='<div class="sec">You decided<small>'+dn.length+'</small></div><div class="card"><div class="body">'+dn.map(function(a){var x=d[a.id];return '<div class="li dec"><img class="th" src="'+esc(pic(a))+'" alt=""><div class="grow"><h3>'+esc(a.title)+'</h3><div class="stamp '+(x.ok?'ok':'bin')+'" style="margin-top:6px;padding:8px 10px;font-size:13.5px">'+(x.ok?'Approved to send':'Binned'+(x.note?': '+esc(x.note):''))+'</div>'+(x.ok?postKit(a):'')+(x.ok?'':'<div class="nrow"><input class="note show" id="dn-'+esc(a.id)+'" value="'+esc(x.note||'')+'" placeholder="Add a reason (optional)"><button class="btn ghost" data-savenote="'+esc(a.id)+'">Save reason</button></div>')+'</div><button class="btn ghost" style="min-height:44px;padding:0 12px" data-undo="'+esc(a.id)+'">Undo</button></div>'}).join('')+'<div class="small muted binhint">Binned clips stay hidden. Undo brings it back straight away.</div></div></div>'+
    '<button class="more" id="sendDec">Send my decisions to Antigravity</button>'}
  view.innerHTML=h;view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Caption copied')}});
  view.querySelectorAll('[data-showcap]').forEach(function(b){b.onclick=function(){var el=$('pc-'+b.getAttribute('data-showcap')),o=el.hidden;el.hidden=!o;b.setAttribute('aria-expanded',o?'true':'false');b.textContent=o?'Hide caption':'Show caption'}});
  view.querySelectorAll('[data-play]').forEach(function(b){b.onclick=function(){var v=b.parentNode.querySelector('video');v.controls=true;v.play();b.remove()}});
  view.querySelectorAll('[data-ok]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-ok');setDec(id,{ok:true,note:'',at:new Date().toISOString()});if(D.write_url)sendDecisions();else toast('Approved. Tap "Send my decisions" when you\'re done.');render()}});
  view.querySelectorAll('[data-bin]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-bin'),nt=$('n-'+id);if(!nt.classList.contains('show')){nt.classList.add('show');nt.focus();return}setDec(id,{ok:false,note:nt.value.trim(),at:new Date().toISOString()});addBinned(id);if(D.write_url)sendDecisions();else toast('Binned');render()}});
  view.querySelectorAll('[data-undo]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-undo');setDec(id,null);delBinned(id);if(D.write_url)sendDecisions();render()}});
  view.querySelectorAll('[data-savenote]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-savenote'),x=dec()[id];if(!x)return;x.note=$('dn-'+id).value.trim();setDec(id,x);if(D.write_url)sendDecisions();else toast('Reason saved');render()}});
  var sd=$('sendDec');if(sd)sd.onclick=sendDecisions;
}
function checks(a){var c=a.checks||{},d=dup(a),rows=[],q=qualTxt(a);
  function b(lbl,val,bad){return '<span class="qc'+(bad?' warn':'')+'">'+(bad?'✕ ':'✓ ')+'<em>'+lbl+'</em> '+esc(val)+'</span>'}
  if(q)rows.push(b('Quality',q));if(c.stability)rows.push(b('Steady',c.stability));
  if(d)rows.push(b('Double-up','already posted '+d,true));else if(c.double_up)rows.push(b('Double-up','none, '+c.double_up.toLowerCase()));
  return rows.length?'<div class="chk">'+rows.join('')+'</div>':''}
function dup(a){if(!a.clip_id)return '';var hit=(D.posted||[]).filter(function(p){return p.clip_id===a.clip_id&&p.brand===a.brand});return hit.length?hit.map(function(p){return dlabel(p.date)+' '+p.platforms.map(function(x){return PA[x]}).join('/')}).join(', '):''}
function copyTxt(t,msg){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast(msg)},function(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast(msg)}catch(e){toast('Couldn\'t copy')}a.remove()})}
function buildPayload(){var d=dec(),tk=doneTasks(),bn=binned();
  return {from:'ryan-phone',sent_at:new Date().toISOString(),
    decisions:Object.keys(d).map(function(k){var o={id:k,clip_id:clipOf(k),approved:!!d[k].ok,note:d[k].note||'',at:d[k].at};if(!d[k].ok)o.binned_forever=true;return o}),
    tasks_done:Object.keys(tk).map(function(k){return {id:k,at:tk[k]}}),
    binned_ids:bn.ids,binned_clip_ids:bn.clip_ids}}
function sendDecisions(){var d=dec(),q=D.approve_queue||[],lines=q.filter(function(a){return d[a.id]}).map(function(a){var x=d[a.id];return (x.ok?'SEND: ':'BIN: ')+a.title+' ['+a.id+']'+(x.note?' - '+x.note:'')});
  var payload=buildPayload();
  if(D.write_url){W('pending',1);fetch(D.write_url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){if(!r.ok)throw 0;W('sent_at',payload.sent_at);W('pending',0);toast('Sent to Antigravity')}).catch(function(){toast('No signal. Your choices are saved and will be sent when you are back online.')});return}
  var txt='Ryan\'s decisions '+new Date().toLocaleString('en-AU')+'\n'+lines.join('\n')+'\n\n'+JSON.stringify(payload);
  if(navigator.share)navigator.share({title:'Decisions',text:txt}).catch(function(){});else{try{navigator.clipboard.writeText(txt);toast('Copied')}catch(e){}}}

/* ---------- CALENDAR ---------- */
var selDay=null;
function postKit(a){var v=a.video_url||a.preview_url||'',raw=v?(/^https?:/.test(v)?v:'https://raw.githubusercontent.com/Zeus4127/social-manager/main/'+v.replace(/^\.?\//,'')):'',pl=a.platforms||[];return '<div class="pha">'+(a.caption?'<button class="btn ghost" data-copy="'+esc(a.caption)+'">Copy caption</button>':'')+(raw?'<a class="btn ghost" href="'+esc(raw)+'">Save video</a>':'')+(pl.indexOf('tiktok')>=0?'<a class="btn ghost" href="https://www.tiktok.com/upload">TikTok</a>':'')+(pl.indexOf('instagram')>=0?'<a class="btn ghost" href="https://www.instagram.com/">Instagram</a>':'')+'</div><div class="small muted" style="margin-top:4px">Antigravity posts it for you. Use these only if you want to post it yourself from the phone.</div>'}
function vCal(){
  var td=today();selDay=selDay||td;var days=[],ws=weekStart(td);for(var i=0;i<7;i++)days.push(addDays(ws,i));
  var ev=function(day){return (D.schedule||[]).filter(function(s){return mine(s)&&s.date===day}).concat((D.posted||[]).filter(function(p){return mine(p)&&p.date===day}).map(function(p){return {date:p.date,time:p.time||'',brand:p.brand,platforms:p.platforms,title:p.title,status:'posted',cover:p.cover}}))};
  var h='<section class="hero"><div class="eye">Calendar &amp; posted log</div><h1>This week, <em>'+(filt==='all'?'all brands':esc(brand(filt).name))+'</em></h1><div class="days">'+days.map(function(d){return '<button class="'+(d===selDay?'on':'')+'" data-day="'+d+'">'+dow(d)+'<b>'+(+d.slice(8))+'</b><i class="'+(ev(d).length?'has':'')+'"></i></button>'}).join('')+'</div></section>';
  var e=ev(selDay).sort(function(a,b){return (a.time||'').localeCompare(b.time||'')});
  h+='<div class="card"><div class="strip">'+esc(dlabel(selDay,true))+'</div><div class="body">'+(e.map(item).join('')||'<div class="empty">'+(selDay<td?'Nothing was posted on this day.':'No posts booked yet.')+'</div>')+'</div></div>';
  h+='<div class="sec">This week vs goal</div><div class="card"><div class="body">'+cadence()+'</div></div>';
  var pl=(D.posted||[]).filter(mine).sort(function(a,b){return b.date.localeCompare(a.date)});
  h+='<div class="sec">Posted log<small>'+weekPosts().length+' this week</small></div><div class="card"><div class="body">'+(pl.slice(0,8).map(function(p){return '<div class="li"><div class="tm dt">'+esc(dlabel(p.date))+'</div><div class="grow">'+bpill(p.brand)+'<h3 style="margin:6px 0">'+esc(p.title)+'</h3>'+plats(p.platforms)+'</div>'+(p.views?'<b class="big">'+n(p.views)+'<small>views</small></b>':'')+'</div>'}).join('')||'<div class="empty">Nothing posted yet.</div>')+'</div></div>';
  var rn=(D.ready_not_posted||[]).filter(mine);
  if(rn.length)h+='<div class="sec">Made, never posted<small>safe to use</small></div><div class="card"><div class="body">'+rn.map(function(r){return '<div class="li"><div class="grow">'+bpill(r.brand)+'<h3 style="margin-top:6px">'+esc(r.title)+'</h3></div></div>'}).join('')+'</div></div>';
  view.innerHTML=h;
  view.querySelectorAll('[data-day]').forEach(function(b){b.onclick=function(){selDay=b.getAttribute('data-day');vCal()}});
}

/* ---------- LIBRARY ---------- */
function vLib(){
  var m=D.music||{},av=D.ai_videos||[];
  var nsongs=(m.songs||[]).length,nal=(m.albums||[]).length,nrn=(D.ready_not_posted||[]).filter(mine).length;
  var h='<section class="hero"><div class="eye">Library</div><h1>Videos made, <em>music ready</em></h1><div class="mini"><div><b>'+av.length+'</b><span>AI videos</span></div><div><b>'+nal+'</b><span>albums</span></div><div><b>'+nsongs+'</b><span>songs</span></div></div><div class="mini" style="margin-top:8px"><div><b>'+nrn+'</b><span>cut, never posted</span></div><div><b>'+(D.posted||[]).filter(mine).length+'</b><span>posted so far</span></div><div><b>'+waiting().filter(mine).length+'</b><span>to approve</span></div></div></section>';
  if(filt!=='gs'){
    h+='<div class="sec">AI videos<small>'+av.length+' made</small></div><div class="hs">'+av.map(function(v){return '<div class="vc">'+(v.cover?'<img src="'+esc(v.cover)+'" alt="">':'<div class="ph">AI clip<br>'+esc(v.seconds)+' s</div>')+'<div class="in"><b>'+esc(v.title)+'</b><div class="muted">AI clip'+(v.seconds?' · '+esc(v.seconds)+' s':'')+'</div></div></div>'}).join('')+'</div>';
    h+='<div class="sec">Albums</div>'+(m.albums||[]).map(function(a){return '<div class="card"><div class="body"><div class="row"><div class="grow"><h2>'+esc(a.name)+'</h2><div class="muted small">'+a.songs+' songs · '+esc(a.status)+'</div></div></div><div class="small" style="margin-top:8px"><b>Next:</b> '+esc(a.next)+'</div></div></div>'}).join('');
    h+='<div class="sec">Songs<small>'+(m.songs||[]).length+'</small></div><div class="card"><div class="body">'+(m.songs||[]).map(function(s){return '<div class="li"><div class="grow"><h3>'+esc(s.title)+'</h3><div class="small muted">'+esc(s.status)+(s.used_in?' · in '+s.used_in+' post'+(s.used_in>1?'s':''):'')+'</div></div>'+(s.link?'<a class="btn ghost" style="min-height:44px;padding:0 12px" href="'+esc(s.link)+'">Open</a>':'')+'</div>'}).join('')+'</div></div>';
  }
  if(filt!=='rr'){var gs=(D.posted||[]).filter(function(p){return p.brand==='gs'&&p.cover});var rn=(D.ready_not_posted||[]).filter(function(r){return r.brand==='gs'});
    h+='<div class="sec">Storm clips<small>'+rn.length+' ready, never posted</small></div><div class="card"><div class="body">'+rn.map(function(r){return '<div class="li"><div class="grow"><h3>'+esc(r.title)+'</h3><div class="small muted">Real footage · real thunder</div></div></div>'}).join('')+'</div></div>'}
  view.innerHTML=h;
}

/* ---------- STATS ---------- */
function vStats(){
  var st=D.stats||{},rows=(st.by_account||[]).filter(mine),cm=(D.comments_inbox||[]).filter(mine);
  var top=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views});
  var tv=(D.posted||[]).filter(mine).reduce(function(a,p){return a+(+p.views||0)},0);
  var g=D.growth||{},td=today(),wkp=weekPosts(),wv=weekViews();
  var fo=D.followers||{},fs=0,hasF=false;brandsIn().forEach(function(b){var f=fo[b.id];if(f){hasF=true;Object.keys(f).forEach(function(k){fs+=+f[k]||0})}});
  var h='<section class="hero"><div class="eye">Growth coach'+(g.week_of?' · week of '+esc(g.week_of):'')+'</div><h1>What\'s working, <em>and what to do next</em></h1><div class="mini"><div><b>'+(wv==null?'–':n(wv))+'</b><span>views on this week\'s posts</span></div><div><b>'+wkp.length+'</b><span>posts this week</span></div><div><b>'+(hasF?n(fs):'–')+'</b><span>'+(hasF?'followers':'followers (data soon)')+'</span></div></div></section>';
  var win=g.winner||{},wp=top[0];
  if(wp||win.title)h+='<div class="sec">Your winner<small>why it worked</small></div><div class="card"><div class="body"><div class="win">'+((win.cover||(wp&&wp.cover))?'<img src="'+esc(win.cover||wp.cover)+'" alt="">':'')+'<div class="grow">'+bpill((wp||win).brand||'gs')+'<h3 style="margin:6px 0 4px">'+esc(win.title||wp.title)+'</h3><div class="small"><b>'+n(win.views||(wp&&wp.views))+' views.</b> '+esc(win.why||'Antigravity adds why it worked in its Monday study.')+'</div>'+(win.do_again?'<div class="small" style="margin-top:6px"><b>Do again:</b> '+esc(win.do_again)+'</div>':'')+'</div></div></div></div>';
  var dv=[0,0,0,0,0,0,0],dc=[0,0,0,0,0,0,0];(D.posted||[]).filter(mine).forEach(function(p){var d=new Date(p.date+'T12:00:00').getDay();dc[d]++;dv[d]+=(+p.views||0)});
  var sc=dv.some(Boolean)?dv:dc,mx=Math.max.apply(null,sc.concat([1])),DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],bi=sc.indexOf(mx);
  h+='<div class="sec">Best days to post<small>from your posts</small></div><div class="card"><div class="body"><div class="heat">'+DN.map(function(d,i){var a=sc[i]/mx;return '<div><i style="background:rgba(201,157,85,'+(0.15+a*0.85).toFixed(2)+')"></i>'+d+'</div>'}).join('')+'</div><div class="small muted" style="margin-top:8px"><b style="color:var(--ink)">'+(g.best_times||('Best so far: '+DN[bi]+(dv.some(Boolean)?' (most views).':' (most posts).')))+'</b> This gets sharper as more posts and views come in.</div></div></div>';
  var ln=g.learn||[];
  h+='<div class="sec">Learn from these<small>top storm &amp; music posts</small></div>'+(ln.length?'<div class="hs">'+ln.map(function(l){return '<a class="vc" href="'+esc(l.link||'#')+'">'+(l.cover?'<img src="'+esc(l.cover)+'" alt="">':'<div class="ph">'+esc(l.who||'')+'</div>')+'<div class="in"><b style="color:var(--ok)">'+n(l.views)+'</b> · '+esc(l.what)+(l.who?'<div class="muted">'+esc(l.who)+'</div>':'')+'</div></a>'}).join('')+'</div>':'<div class="card"><div class="empty">Antigravity adds the week\'s top storm and music posts here each Monday, with what made them work.</div></div>');
  var nx=g.next_week||(D.schedule||[]).filter(function(x){return mine(x)&&x.date>=td&&x.date<=addDays(td,7)}).map(function(x){return {day:dow(x.date)+' '+t12(x.time),idea:x.title}});
  h+='<div class="sec">Next week\'s plan<small>'+nx.length+' posts</small></div><div class="card"><div class="body tl">'+(nx.map(function(x){return '<div class="li"><div class="tm">'+esc(x.day)+'</div><div class="grow"><h3>'+esc(x.idea)+'</h3></div></div>'}).join('')||'<div class="empty">Nothing planned yet.</div>')+'</div></div>';
  h+='<div class="eye" style="margin:34px 2px 0;color:#1d6470">Your numbers</div>';
  h+='<div class="sec">Views by account'+(st.as_of?'<small>as of '+esc(st.as_of)+'</small>':'')+'</div><div class="card"><div class="body">'+((D.brands||[]).filter(function(b){return filt==='all'||b.id===filt}).map(function(b){return '<div style="margin-bottom:12px">'+bpill(b.id)+'<div class="tiles" style="grid-template-columns:repeat(5,1fr);margin-top:8px">'+PL.map(function(p){var r=rows.filter(function(x){return x.brand===b.id&&x.platform===p})[0];return '<div class="tile" style="background:#f1ecdf;border-color:var(--line);padding:8px 6px;text-align:center"><span class="pf '+p+'">'+PA[p]+'</span><b style="color:var(--ink);font-size:17px;margin-top:4px">'+n(r&&r.views_7d)+'</b></div>'}).join('')+'</div></div>'}).join(''))+'<div class="small muted">'+(rows.length?'Views in the last 7 days.':esc(st.note||'Numbers arrive with the first daily pull.'))+'</div></div></div>';
  var pc={};(D.posted||[]).filter(mine).forEach(function(p){(p.platforms||[]).forEach(function(x){pc[x]=(pc[x]||0)+1})});var mx=Math.max.apply(null,PL.map(function(x){return pc[x]||0}).concat([1]));
  h+='<div class="sec">Posts by platform<small>all time</small></div><div class="card"><div class="body">'+PL.map(function(x){return '<div class="bar"><span>'+PN[x]+'</span><span class="tr"><i style="width:'+((pc[x]||0)/mx*100)+'%"></i></span><b>'+(pc[x]||0)+'</b></div>'}).join('')+'</div></div>';
  h+='<div class="sec">This week vs goal</div><div class="card"><div class="body">'+cadence()+'</div></div>';
  var tips=(D.tips||[]).filter(function(t){return filt==='all'||t.brand==='all'||t.brand===filt});
  if(tips.length)h+='<div class="sec">Good to know</div><div class="card"><div class="body">'+tips.map(function(t){return '<div class="tip"><b>'+esc(t.title)+'</b><div class="small muted">'+esc(t.text)+'</div></div>'}).join('')+'</div></div>';
  if(top.length)h+='<div class="sec">Top posts</div><div class="card"><div class="body">'+top.slice(0,5).map(function(p){return '<div class="li"><div class="grow">'+bpill(p.brand)+'<h3 style="margin-top:6px">'+esc(p.title)+'</h3><div class="small muted">'+esc(dlabel(p.date))+'</div></div><b style="font:700 20px var(--disp)">'+n(p.views)+'</b></div>'}).join('')+'</div></div>';
  h+='<div class="sec">Comments waiting for you<small>'+cm.length+'</small></div><div class="card"><div class="body">'+(cm.map(function(c){return '<div class="li"><div class="grow">'+bpill(c.brand)+' <span class="pf '+c.platform+'">'+PA[c.platform]+'</span><h3 style="margin-top:6px">'+esc(c.who)+'</h3><div>'+esc(c.text)+'</div>'+(c.suggested_reply?'<div class="small muted" style="margin-top:4px">Suggested reply: '+esc(c.suggested_reply)+'</div><button class="btn ghost" style="min-height:44px;margin-top:6px;padding:0 12px" data-copy="'+esc(c.suggested_reply)+'">Copy reply</button>':'')+'</div>'+(c.link?'<a class="btn ghost" style="min-height:44px;padding:0 12px" href="'+esc(c.link)+'">Reply</a>':'')+'</div>'}).join('')||'<div class="empty">No comments waiting. New ones that need you show up here each day.</div>')+'</div></div>';
  view.innerHTML=h;
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){var t=b.getAttribute('data-copy');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast('Reply copied')},function(){toast('Couldn\'t copy')})}});
}

/* ---------- ACCOUNTS ---------- */
function alertsRow(){var n=window.Notification;if(!n)return '';var p=n.permission;return '<h3 style="margin-top:18px">Phone alerts</h3><div class="small muted" style="margin:4px 0 8px">'+(p==='granted'?'On. You will be told when new clips or jobs are ready.':p==='denied'?'Blocked in your phone settings.':'Get a message when new clips or jobs are ready.')+'</div>'+(p==='default'?'<button class="btn brass full" id="alOn">Turn on alerts</button>':'')}
function accounts(){var b=D.brands||[],max=D.max_brands||6,h='<div class="grab"></div><h2>Your accounts</h2><div class="muted small" style="margin:2px 0 10px">'+b.length+' of '+max+' brands set up, 5 platforms each.</div>';
  h+=b.map(function(x){return '<div class="acc"><div><span class="pill" style="background:'+x.colour+'">'+esc(x.name)+'</span><div class="small muted" style="margin-top:4px">'+esc(x.kind||'')+'</div></div>'+PL.map(function(p){var hd=(x.accounts||{})[p];return '<span class="pf '+p+(hd?'':' off')+'" title="'+esc(hd||'not set up')+'">'+PA[p]+'</span>'}).join('')+'</div>'+
    '<div class="small muted" style="padding:0 0 8px">'+PL.map(function(p){return (x.accounts||{})[p]?PA[p]+' '+esc(x.accounts[p]):''}).filter(Boolean).join(' · ')+'</div>'}).join('');
  var spare=D.spare_slots||[];for(var i=b.length;i<max;i++)h+='<div class="acc"><div class="muted">'+esc(spare[i-b.length]||'Spare slot '+(i+1))+'<div class="small">ready to set up</div></div>'+PL.map(function(p){return '<span class="pf off">'+PA[p]+'</span>'}).join('')+'</div>';
  h+='<div class="small muted" style="margin:10px 0 4px">New accounts are added by Antigravity and show up here by themselves.</div>'+alertsRow()+themePicker()+'<div class="small muted" style="text-align:center;margin:12px 0 8px">Social Manager v3.3</div><button class="btn full" id="closeS">Close</button>';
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
function render(){if(!D)return;var c=cur(),wq=waiting().length,tk=openTasks().length,nc=newCounts();
  $('tabbar').innerHTML=TABS.map(function(t){var bd=t[0]==='approve'&&wq?wq:t[0]==='today'&&tk?tk:0,nn=t[0]==='approve'?nc.approve:t[0]==='today'?nc.today:0;return '<button class="'+(t[0]===c?'on':'')+'" data-t="'+t[0]+'"><svg viewBox="0 0 24 24">'+ICON[t[0]]+'</svg>'+t[1]+(nn?'<span class="bd nw">'+nn+' new</span>':bd?'<span class="bd">'+bd+'</span>':'')+'</button>'}).join('');
  $('tabbar').querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-t')}});
  $('seg').innerHTML=[['all','All']].concat((D.brands||[]).map(function(b){return [b.id,b.name]})).map(function(x){return '<button class="'+(x[0]===filt?'on':'')+'" data-b="'+x[0]+'">'+esc(x[1])+'</button>'}).join('');
  $('seg').querySelectorAll('[data-b]').forEach(function(b){b.onclick=function(){filt=b.getAttribute('data-b');W('brand',filt);render()}});
    TABS.filter(function(t){return t[0]===c})[0][2]();
  if(render.last!==c){view.classList.remove('enter');void view.offsetWidth;view.classList.add('enter');render.last=c}
  var sp=$('splash');if(sp&&!sp.classList.contains('out')){sp.classList.add('out');setTimeout(function(){sp.remove()},500)}
  view.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-go')}});
}
function fresh(){if(!D||!D.updated_at)return '';var m=Math.round((Date.now()-new Date(D.updated_at))/6e4);return m<2?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
$('nextBtn').onclick=function(){location.hash=waiting().length?'approve':'calendar'};
window.addEventListener('hashchange',function(){$('ovl').hidden=true;commitSeen();render();scrollTo(0,0)});
function norm(j){
  if(j.brands&&!Array.isArray(j.brands)){var cols={granite_storms:'#2C5A6E',redgum_revival:'#8A3B22',granite_thunder:'#8A3B22'},ids={granite_storms:'gs',redgum_revival:'rr',granite_thunder:'rr'};
    j.brands=Object.keys(j.brands).map(function(k){var b=j.brands[k],acc={};(b.platforms||[]).forEach(function(p){acc[pk(p)]=b.handle});return {id:ids[k]||k,name:b.name||k.replace(/_/g,' ').replace(/\b./g,function(c){return c.toUpperCase()}),colour:b.colour||cols[k]||'#555',accounts:b.accounts||acc,rules:b.rules||[]}})}
  var bmap={'Granite Storms':'gs','Redgum Revival':'rr','Granite Thunder':'rr'}; /* old name kept only so an old feed still maps to the right brand; never shown */
  ['do_this_now','approve_queue','schedule','posted','comments_inbox','ready_not_posted'].forEach(function(k){(j[k]||[]).forEach(function(x){if(bmap[x.brand])x.brand=bmap[x.brand];if(x.preview_url&&!x.video_url)x.video_url=x.preview_url;if(x.thumb_url&&!x.cover)x.cover=x.thumb_url;if(x.platforms)x.platforms=x.platforms.map(pk)})});
  ['approve_queue','do_this_now','tips','comments_inbox','ready_not_posted','posted','schedule','ai_videos'].forEach(function(k){(j[k]||[]).forEach(function(x){['title','caption','why','text','note_from_ryan','qc'].forEach(function(f){if(typeof x[f]==='string')x[f]=clean(x[f])})})});
  (j.brands||[]).forEach(function(b){if(typeof b.name==='string')b.name=clean(b.name);b.rules=(b.rules||[]).map(clean);if(b.accounts_note)b.accounts_note=clean(b.accounts_note);Object.keys(b.accounts||{}).forEach(function(k){b.accounts[k]=clean(b.accounts[k])})});
  var m=j.music||{};if(m.artist)m.artist=clean(m.artist);
  return j}
function pk(p){p=String(p).toLowerCase();return p.indexOf('face')>=0?'facebook':p.indexOf('insta')>=0?'instagram':p.indexOf('tik')>=0?'tiktok':p.indexOf('you')>=0?'youtube':p==='x'||p.indexOf('twitter')>=0?'x':p}
var OFF=false,loading=false;
function updTxt(){var t=S('synced',0);if(!t)return OFF?'Offline · showing the saved copy':'Updating…';var tm=new Date(t).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'}).replace(/\s?([ap])m/i,function(m,x){return ' '+x.toLowerCase()+'m'});return OFF?'Offline · showing the copy saved at '+tm:'Updated '+tm+' · '+ago(t)}
function load(cb){loading=true;fetch('social_state.json?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){OFF=false;loading=false;W('synced',Date.now());D=norm(j);W('cache',j);render();if(S('pending',0)&&D.write_url)sendDecisions();if(cb)cb(true)}).catch(function(){loading=false;OFF=true;if(!D){var c=S('cache',null);if(c)D=norm(c)}if(cb)cb(false);if(D)render();else view.innerHTML='<div class="card"><div class="empty">Couldn\'t load your data yet. Check your signal and pull down to try again.</div></div>'})}
/* ---- alerts: one notification per new id; alerts.json may be one object or a list ---- */
function alertList(j){var l=[];if(Array.isArray(j))l=j;else if(j&&typeof j==='object'){if(Array.isArray(j.alerts))l=j.alerts;else{if(j.id)l.push(j);if(Array.isArray(j.history))l=l.concat(j.history)}}
  var seen={},out=[];l.forEach(function(a){if(a&&a.id!=null&&!seen[a.id]){seen[a.id]=1;out.push(a)}});
  out.sort(function(a,b){return String(b.at||'').localeCompare(String(a.at||''))});return out}
function showNotice(a){var t=clean(a.title||'Social Manager'),b=clean(a.short||a.text||'');
  try{if(window.Notification&&Notification.permission==='granted'){new Notification(t,{body:b,tag:'sm-'+a.id})}}catch(e){}
  W('banner',{id:a.id,title:t,short:b,at:a.at||''});drawBanner()}
function drawBanner(){var b=S('banner',null),el=$('banner');if(!el)return;if(!b||S('banner_off','')===b.id){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;el.innerHTML='<div class="bn-t"><b>'+esc(b.title)+'</b><span>'+esc(b.short)+'</span></div><button class="bn-x" id="bnX" aria-label="Dismiss">✕</button>';
  $('bnX').onclick=function(){W('banner_off',b.id);drawBanner()}}
function checkAlerts(cb){fetch('alerts.json?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  var l=alertList(j),first=S('alerts_seen',null)===null,seen=S('alerts_seen',[]);
  var fresh=l.filter(function(a){return seen.indexOf(String(a.id))<0});
  if(first&&fresh.length>1){fresh=fresh.slice(0,1)}
  fresh.slice().reverse().forEach(function(a){showNotice(a)});
  l.forEach(function(a){if(seen.indexOf(String(a.id))<0)seen.push(String(a.id))});W('alerts_seen',seen.slice(-200));if(cb)cb(fresh.length)}).catch(function(){if(cb)cb(0)})}
function askAlerts(){try{if(window.Notification&&Notification.permission==='default')Notification.requestPermission().then(function(){accounts()})}catch(e){}}
window.addEventListener('online',function(){load();checkAlerts()});
drawBanner();$('banner').onclick=function(e){if(e.target.id!=='bnX')location.hash='approve'};load();checkAlerts();setInterval(function(){load()},5*60*1000);setInterval(function(){checkAlerts()},15*60*1000);
(function(){var y0=null,pt=$('ptr'),go=false;
  document.addEventListener('touchstart',function(e){y0=(scrollY<=0&&$('ovl').hidden)?e.touches[0].clientY:null;go=false},{passive:true});
  document.addEventListener('touchmove',function(e){if(y0==null)return;var dy=e.touches[0].clientY-y0;go=dy>80;pt.textContent=go?'Let go to refresh':'Pull to refresh';pt.className=dy>20?'show':''},{passive:true});
  document.addEventListener('touchend',function(){if(y0==null)return;y0=null;if(go){pt.textContent='Refreshing…';load(function(ok){pt.className='';toast(ok?'Up to date':'No signal. Showing the saved copy.');checkAlerts()})}else pt.className=''},{passive:true});
})();
document.addEventListener('visibilitychange',function(){if(document.hidden)commitSeen();else{load();checkAlerts()}});window.addEventListener('pagehide',commitSeen);
})();

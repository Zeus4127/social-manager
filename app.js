(function(){'use strict';
var D=null,view=document.getElementById('view');
var PN={facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube',x:'X'};
var PA={facebook:'FB',instagram:'IG',tiktok:'TT',youtube:'YT',x:'X'};
var PL=['facebook','instagram','tiktok','youtube','x'];
var DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var DOWL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var SYD_TZ='Australia/Sydney',NEEDS_ATTN='Needs a quick check before posting';
var VERIFY_GAP_MS=1050,EMPTY_READ_GAP_MS=5050,EMPTY_SPAN_MS=10000,LATE_RECHECK_1_MS=2500,LATE_RECHECK_2_MS=6500;

function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function S(k,d){try{var v=localStorage.getItem('sm.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}}
function W(k,v){try{localStorage.setItem('sm.'+k,JSON.stringify(v))}catch(e){}}
function monoNow(){return (typeof performance!=='undefined'&&typeof performance.now==='function')?performance.now():Date.now()}
function toast(m){var t=$('toast');if(!t)return;t.textContent=m;t.className='show';clearTimeout(toast.h);toast.h=setTimeout(function(){t.className=''},2800)}
function n(x){if(x==null||x==='')return '–';x=+x;return !isFinite(x)?'–':x>=1e6?(x/1e6).toFixed(1).replace('.0','')+'M':x>=1e4?Math.round(x/1e3)+'K':x>=1e3?(x/1e3).toFixed(1).replace('.0','')+'K':String(x)}
function plural(k,w){return k+' '+w+(k===1?'':'s')}
function hideSplash(){var sp=$('splash');if(sp&&!sp.classList.contains('out')){sp.classList.add('out');setTimeout(function(){if(sp.parentNode)sp.remove()},380)}}

/* ---------- STRICT SYDNEY TIME & DATE HELPERS ---------- */
function validYMD(y,m,d){if(y<2020||y>2100||m<1||m>12||d<1||d>31)return false;var dt=new Date(Date.UTC(y,m-1,d));return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d}
function sydParts(ms){
  var d=new Date(ms);
  try{
    var f=new Intl.DateTimeFormat('en-CA',{timeZone:SYD_TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    var p={};f.formatToParts(d).forEach(function(x){p[x.type]=x.value});
    return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute,y:+p.year,mo:+p.month,da:+p.day,h:+p.hour,m:+p.minute,s:+p.second};
  }catch(e){
    return {date:d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2),time:('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2),y:d.getFullYear(),mo:d.getMonth()+1,da:d.getDate(),h:d.getHours(),m:d.getMinutes(),s:d.getSeconds()};
  }
}
function today(){return sydParts(Date.now()).date}
function sydWallToMs(dateIso,timeHm){
  var dm=String(dateIso||'').match(/^(\d{4})-(\d\d)-(\d\d)$/);if(!dm)return NaN;
  var y=+dm[1],mo=+dm[2],da=+dm[3];if(!validYMD(y,mo,da))return NaN;
  var tm=String(timeHm||'00:00').match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  var hh=tm?+tm[1]:0,mm=tm?+tm[2]:0,ss=tm&&tm[3]?+tm[3]:0;if(hh>23||mm>59||ss>59)return NaN;
  var target=Date.UTC(y,mo-1,da,hh,mm,ss),guess=target-10*3600000;
  for(var i=0;i<2;i++){var sp=sydParts(guess);guess+=(target-Date.UTC(sp.y,sp.mo-1,sp.da,sp.h,sp.m,sp.s))}
  return guess;
}
function parseUpdated(s){
  if(!s||typeof s!=='string')return NaN;
  var m=s.trim().match(/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?(?:\.\d+)?)?(?:\s*(AEDT|AEST|UTC|GMT|Z|[+-]\d\d:?\d\d))?$/i);
  if(!m)return NaN;
  var y=+m[1],mo=+m[2],da=+m[3];if(!validYMD(y,mo,da))return NaN;
  var hh=m[4]?+m[4]:0,mm=m[5]?+m[5]:0,ss=m[6]?+m[6]:0;if(hh>23||mm>59||ss>59)return NaN;
  var tz=m[7]?m[7].toUpperCase():'';
  if(!tz)return sydWallToMs(m[1]+'-'+m[2]+'-'+m[3],('0'+hh).slice(-2)+':'+('0'+mm).slice(-2)+':'+('0'+ss).slice(-2));
  var off=tz==='AEDT'?'+11:00':tz==='AEST'?'+10:00':(tz==='UTC'||tz==='GMT'||tz==='Z')?'Z':(tz.length===5&&tz.indexOf(':')<0?tz.slice(0,3)+':'+tz.slice(3):tz);
  var t=Date.parse(m[1]+'-'+m[2]+'-'+m[3]+'T'+('0'+hh).slice(-2)+':'+('0'+mm).slice(-2)+':'+('0'+ss).slice(-2)+off);
  return isFinite(t)?t:NaN;
}
function parseIsoMs(s){if(!s)return NaN;if(/[Zz]$|[+-]\d\d:?\d\d$/.test(String(s).trim())){var d=Date.parse(s);if(isFinite(d))return d}var t=parseUpdated(s);return isFinite(t)?t:Date.parse(s)}
function pd(iso){var m=String(iso||'').match(/^(\d{4})-(\d\d)-(\d\d)/);return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3],12,0,0)):new Date(NaN)}
function addDays(iso,k){var d=pd(iso);d.setUTCDate(d.getUTCDate()+k);return d.getUTCFullYear()+'-'+('0'+(d.getUTCMonth()+1)).slice(-2)+'-'+('0'+d.getUTCDate()).slice(-2)}
function dow(iso){var d=pd(iso);return isNaN(d.getTime())?'':DOW[d.getUTCDay()]}
function dlabel(iso,long){var d=pd(iso);return isNaN(d.getTime())?'':(long?DOWL:DOW)[d.getUTCDay()]+' '+d.getUTCDate()+' '+MON[d.getUTCMonth()]}
function dlabelFull(iso){var d=pd(iso);return isNaN(d.getTime())?'':DOW[d.getUTCDay()]+' '+d.getUTCDate()+' '+MON[d.getUTCMonth()]+' '+d.getUTCFullYear()}
function weekStart(iso){return addDays(iso,-((pd(iso).getUTCDay()+6)%7))}
function t12(t){if(!t)return '';var m=String(t).match(/^(\d{1,2}):(\d{2})/);if(!m)return String(t);var h=+m[1],mi=m[2];return (h%12||12)+(mi!=='00'?':'+mi:'')+(h<12?' am':' pm')}
function fmtSydFull(ms){if(!isFinite(ms))return '';var p=sydParts(ms);return dlabelFull(p.date)+', '+t12(p.time)+' SYD'}
function fmtSydTime(ms){return isFinite(ms)?t12(sydParts(ms).time)+' SYD':''}
function slotMs(r){return !r?NaN:r.date&&r.time?sydWallToMs(r.date,r.time):r.date?sydWallToMs(r.date,'23:59'):NaN}
function late(s){if(!s||!s.date)return false;var ms=slotMs(s);return isFinite(ms)?ms<=Date.now():s.date<today()}
function when(r){if(!r||!r.date)return 'Day and time not set';var td=today(),day=r.date===td?'Today':r.date===addDays(td,1)?'Tomorrow':r.date===addDays(td,-1)?'Yesterday':dlabel(r.date);return day+(r.time?', '+t12(r.time)+' SYD':'')}
function whenTxt(w){var m=String(w||'').match(/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)/);if(m)return dlabel(m[1])+', '+t12(m[2])+' SYD';m=String(w||'').match(/^(\d{4}-\d\d-\d\d)$/);return m?dlabel(m[1]):w?String(w):'Day and time not set yet'}
function dshort(at){var m=String(at||'').match(/^(\d{4})-(\d\d)-(\d\d)/);return m?(+m[3])+' '+MON[+m[2]-1]:''}
function ageShort(ms){
  if(!isFinite(ms))return '';
  var diff=Date.now()-ms;if(diff<0)return 'in the future';
  var m=Math.round(diff/6e4);if(m<1)return 'just now';if(m<60)return m+' min ago';
  var h=Math.round(m/60);if(h<24)return h+(h===1?' hr ago':' hrs ago');
  var d=Math.floor(diff/864e5);return d+(d===1?' day ago':' days ago');
}

/* ---------- PLAIN-ENGLISH SANITIZER & BRAND HELPERS ---------- */
function clean(t){return String(t==null?'':t).replace(/Redgum Revival/gi,'Granite Thunder').replace(/@?redgum\.?revival/gi,'@granitethundermusic')}
function safeText(t){var s=clean(t);return (/[a-z]+_[a-z]+|[A-Z]{2}[a-z]{2,}|\b\d+\/\d+\s+(?!AM\b|PM\b|SYD\b|AEST\b|AEDT\b|UTC\b)[A-Z]{3,}\b|[A-Z]+=\d/.test(s)||/\bcoordinator\b/i.test(s))?NEEDS_ATTN:s}

var filt=S('brand','all');
function brand(id){return ((D&&D.brands)||[]).filter(function(b){return b.id===id})[0]||{name:id,colour:'#2C5A6E'}}
function bpill(id){var b=brand(id);return '<span class="pill" style="background:'+esc(b.colour)+'">'+esc(b.name)+'</span>'}
function plats(list){return '<span class="plats">'+PL.map(function(p){return '<span class="pf '+p+((list||[]).indexOf(p)<0?' off':'')+'" title="'+PN[p]+'">'+PA[p]+'</span>'}).join('')+'</span>'}
function mine(x){return filt==='all'||(x&&x.brand===filt)}
function brandsIn(){return ((D&&D.brands)||[]).filter(function(b){return filt==='all'||b.id===filt})}
function holdsMap(){return S('holds',{})}
function setHold(id,on){var h=holdsMap();if(on)h[id]={at:new Date().toISOString()};else delete h[id];W('holds',h)}
function offlineDec(){return S('offline_dec',{})}
function setOfflineDec(id,v){var d=offlineDec();if(v)d[id]=v;else delete d[id];W('offline_dec',d)}
function doneTasks(){return S('done',{})}

/* ---------- BIN CHECK, QUALITY GATE & MEDIA ---------- */
function getClipById(id){var all=(D&&D.approve_queue)||[];for(var i=0;i<all.length;i++)if(all[i]&&all[i].id===id)return all[i];return null}
function clipOf(id){var a=getClipById(id);return (a&&a.clip_id)||''}
function isBinned(a){var sb=(D&&D.binned_clip_ids)||[];return !!(a&&a.clip_id&&sb.indexOf(a.clip_id)>=0)}
function mmss(sec){sec=Math.max(0,Math.floor(+sec||0));return Math.floor(sec/60)+':'+('0'+sec%60).slice(-2)}
function soundLine(a){var s=a&&a.sound;if(!s||typeof s!=='object')return '';if(s.mode==='music_only')return (!s.song||isNaN(parseFloat(s.start_s)))?'':'Sound: music only — '+s.song+' from '+mmss(s.start_s);return s.mode==='real_sound_only'?'Sound: real camera thunder (no music)':''}
function passed(a){return !!(a&&a.gate_pass===true&&(a.kind==='still'||!!soundLine(a)))}
function resBadge(a){var w=+a.width,h=+a.height;if(!(w&&h)){var m=String((a.checks||{}).resolution||'').match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);if(m){w=+m[1];h=+m[2]}}if(!(w&&h))return '';var big=Math.max(w,h),sm=Math.min(w,h);return big>=3000||sm>=2000?'4K':sm>=700?'HD':''}
function isArchivedOrPosted(id){
  var a=getClipById(id);if(!a)return true;
  if(['posted','approved','booked','binned','set_aside','failed'].indexOf(a.status)>=0)return true;
  return !!(a.clip_id&&((D&&D.posted)||[]).some(function(p){return p&&p.clip_id===a.clip_id&&p.brand===a.brand}));
}
function isPastClip(a){
  if(!a)return true;
  var chips=slotChipsFor(a);if(chips.length)return slotSummary(chips).allPast;
  var m=String(a.slot||'').match(/\b(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d))?/);
  if(m){var ms=sydWallToMs(m[1],m[2]||'23:59');if(isFinite(ms)&&ms<=Date.now())return true}
  return false;
}
function canApprove(id){
  if(isArchivedOrPosted(id))return false;
  if(LOCAL_GUARD[id]&&LOCAL_GUARD[id].kind==='bin')return false;
  var a=getClipById(id);return !!(a&&passed(a)&&!isPastClip(a));
}
function canBin(id){if(isArchivedOrPosted(id))return false;var a=getClipById(id);return !!(a&&!isPastClip(a))}

var SHOWN={};
function seenSet(){var s=S('seen',null);if(s===null){s=[];W('seen',s)}return s}
function isNew(id){return seenSet().indexOf(id)<0}
function mark(id){if(isNew(id))SHOWN[id]=1;return isNew(id)}
function commitSeen(){var k=Object.keys(SHOWN);if(!k.length)return;var s=seenSet();k.forEach(function(x){if(s.indexOf(x)<0)s.push(x)});W('seen',s.slice(-400));SHOWN={}}
function newPill(id){return mark(id)?'<span class="newp">New</span>':''}

var GONE_FOR=864e5,OFFSITE_MEDIA=['w_b01','w_b02','w_b04','w_b06','w_comp','w_dog','w_flash','w_red','w_violet'];
function mediaKey(u){return String(u||'').replace(/[?#].*$/,'').replace(/^\.?\//,'')}
function fileGone(u){var k=mediaKey(u),m=k.match(/^media\/([\w-]+)\.\w+$/);if(m&&OFFSITE_MEDIA.indexOf(m[1])>=0)return true;var t=S('gone',{})[k];return !!t&&Date.now()-t<GONE_FOR}
function hasValidThumb(u){return !!u&&!fileGone(u)}
function hasVideo(c){return !!(c&&c.video_url)&&!fileGone(c.video_url)}
function pic(a){var u=(a&&(a.cover||a.image_url))||'';return hasValidThumb(u)?u:''}
var NOPIC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4zM4 15l4-4 4 4 3-3 5 5"/></svg>';
function noPic(cls,lbl){return '<span class="nopic'+(cls?' '+cls:'')+'"'+(lbl?' title="'+esc(lbl)+'" aria-label="'+esc(lbl)+'"':'')+'>'+NOPIC+'</span>'}
function thumb(u,cls,alt,eager){return hasValidThumb(u)?'<img'+(cls?' class="'+cls+'"':'')+' src="'+esc(u)+'" alt="'+esc(alt||'')+'" decoding="async"'+(eager?' fetchpriority="high"':' loading="lazy"')+'>':noPic(cls,'Cover image not in feed')}
document.addEventListener('error',function(e){
  var i=e.target;if(!i||i.tagName!=='IMG'||!navigator.onLine)return;
  var k=mediaKey(i.getAttribute('src'));if(!/^media\//.test(k))return;
  var g=S('gone',{});g[k]=Date.now();W('gone',g);
  var t=document.createElement('template');t.innerHTML=noPic(i.className,'Cover image unavailable');i.replaceWith(t.content);
},true);

/* ---------- FEED FRESHNESS ---------- */
var OFF=false,LOAD_ERR='',LOADING=false;
function feedInfo(){
  var raw=D&&D.updated_at;
  if(!raw)return {kind:'bad',pill:'Feed date missing',warn:'Feed date missing — refresh before relying on times.',ms:NaN};
  var ms=parseUpdated(raw);
  if(!isFinite(ms))return {kind:'bad',pill:'Feed date invalid',warn:'Could not read feed date ('+String(raw)+').',ms:NaN};
  var diff=Date.now()-ms,full=fmtSydFull(ms);
  if(diff<-15*6e4)return {kind:'bad',pill:'Feed date ahead',warn:'Feed date ('+full+') is ahead of this device clock.',ms:ms};
  if(diff>=864e5){var d=Math.floor(diff/864e5);return {kind:'bad',pill:'Updated '+ageShort(ms),warn:'Feed is '+plural(d,'day')+' old ('+full+').',ms:ms}}
  if(diff>=6*36e5)return {kind:'warn',pill:'Updated '+ageShort(ms),warn:'Feed updated '+ageShort(ms)+' ('+fmtSydTime(ms)+').',ms:ms};
  return {kind:'ok',pill:'Updated '+ageShort(ms),warn:'',ms:ms};
}

/* =====================================================================
   SIMPLE HONEST SYNC:
   1. readServer()    — the ONE function that reads from the server
   2. sendTap()       — the ONE function that sends to the server
   3. decideDisplay() — the ONE function that decides what to show
   ===================================================================== */
function fetchT(url,opts,ms){
  var ctrl=typeof AbortController!=='undefined'?new AbortController():null,timedOut=false,o=Object.assign({},opts||{});
  if(ctrl)o.signal=ctrl.signal;
  var t=ctrl?setTimeout(function(){timedOut=true;try{ctrl.abort()}catch(e){}},ms||8000):null;
  return fetch(url,o).then(function(r){if(t)clearTimeout(t);return r},function(e){if(t)clearTimeout(t);if(timedOut){var te=new Error('Timed out');te.timedOut=true;throw te}throw e});
}

var SRV={dec:{},rawDec:{},rawList:[],tasks:{},hasTasks:false,hasDecisions:false,isEmptyObj:false,binned_ids:[],binned_clip_ids:[],receivedAt:'',loaded:false,offlineCopy:false};
var LAST_SRV_COUNT=Math.max(0,+S('srv_count',0)||0);
var EMPTY_OK=!!S('empty_ok',0);
var LOCAL_GUARD=S('local_guard',{})||{};
var SYNC={phase:'idle',op:null,expectedSig:'',writeDoneAt:0,read1At:0,read2At:0,confirmedSig:'',confirmedOp:null,emptyCheck:null,confirmStep:0,confirmKind:'',previewItems:[],title:'',detail:'',needPass:false};
var REQ_SEQ=0,SYNC_TIMER=null,LATE_TIMER=null,LATE_TIMER_2=null,LAST_PULL_AT=0,LEGACY_DONE=false;

function saveLocalGuard(){W('local_guard',LOCAL_GUARD)}
function setLocalGuard(id,kind,note){if(!id)return;LOCAL_GUARD[id]={kind:kind,at:new Date().toISOString(),note:note||''};saveLocalGuard()}
function clearLocalGuard(id){if(!id||!LOCAL_GUARD[id])return;delete LOCAL_GUARD[id];saveLocalGuard()}
function clearTimers(){if(SYNC_TIMER){clearTimeout(SYNC_TIMER);SYNC_TIMER=null}if(LATE_TIMER){clearTimeout(LATE_TIMER);LATE_TIMER=null}if(LATE_TIMER_2){clearTimeout(LATE_TIMER_2);LATE_TIMER_2=null}}
function nextReqSeq(){clearTimers();return ++REQ_SEQ}
function outside(){return /^https?:/.test(D&&D.write_url||'')}
function needPass(){return outside()&&!S('pass','')}
function passHead(){var h={'Content-Type':'application/json'};if(outside()&&S('pass',''))h['X-Passcode']=S('pass','');return h}
function decListSig(list){return (list||[]).map(function(x){var ok=x.approved===true||(x.approved===undefined&&x.ryan_approved===true);return String(x.id||'').trim()+':'+(ok?'1':'0')}).sort().join('|')}

function clearLegacyPending(){
  if(LEGACY_DONE)return;LEGACY_DONE=true;
  var oldDec=S('decisions',null);
  if(oldDec&&typeof oldDec==='object'){
    var h=holdsMap(),hc=false;
    Object.keys(oldDec).forEach(function(id){if(oldDec[id]&&oldDec[id].hold&&!h[id]){h[id]={at:oldDec[id].at||new Date().toISOString()};hc=true}});
    if(hc)W('holds',h);
  }
  var oldPend=S('pending',0),oldDr=S('dirty',null);
  var hadDirty=!!(oldDr&&typeof oldDr==='object'&&(Object.keys(oldDr.dec||{}).length||Object.keys(oldDr.tasks||{}).length));
  if(oldPend||hadDirty)SYNC={phase:'legacy',op:null,expectedSig:'',writeDoneAt:0,read1At:0,read2At:0,confirmedSig:'',confirmedOp:null,emptyCheck:null,confirmStep:0,confirmKind:'',previewItems:[],title:'Not saved — earlier unsaved taps were cleared',detail:'Nothing was sent automatically. Check your list below and tap again if needed.',needPass:false};
  ['pending','dirty','sync','saveMeta','srv','binned','decisions'].forEach(function(k){try{localStorage.removeItem('sm.'+k)}catch(e){}});
}

function parseServerBody(j){
  if(!j||typeof j!=='object'||Array.isArray(j))return null;
  var hasDecisions=Array.isArray(j.decisions);
  if(!hasDecisions&&j.decisions!==undefined)return null;
  var rawList=[],decMap={},rawById={};
  if(hasDecisions){
    for(var i=0;i<j.decisions.length;i++){
      var x=j.decisions[i];
      if(!x||typeof x!=='object'||Array.isArray(x)||typeof x.id!=='string'||!x.id.trim())return null;
      if(x.approved!==undefined&&typeof x.approved!=='boolean')return null;
      var ok=x.approved===true||(x.approved===undefined&&x.ryan_approved===true),id=x.id.trim();
      var copy=Object.assign({},x,{id:id});
      rawList=rawList.filter(function(r){return r.id!==id});rawList.push(copy);
      decMap[id]={id:id,clip_id:String(x.clip_id||''),approved:ok,note:String(x.note||''),at:String(x.at||'')};
      rawById[id]=copy;
    }
  }
  var tMap={};
  if(Array.isArray(j.tasks_done))j.tasks_done.forEach(function(x){if(x&&typeof x==='object'&&typeof x.id==='string'&&x.id)tMap[x.id]=String(x.at||'')});
  else if(j.tasks_done!==undefined&&j.tasks_done!==null)return null;
  return {
    dec:decMap,rawDec:rawById,rawList:rawList,tasks:tMap,
    hasTasks:Array.isArray(j.tasks_done),hasDecisions:hasDecisions,isEmptyObj:Object.keys(j).length===0,
    binned_ids:Array.isArray(j.binned_ids)?j.binned_ids.filter(function(s){return typeof s==='string'}):[],
    binned_clip_ids:Array.isArray(j.binned_clip_ids)?j.binned_clip_ids.filter(function(s){return typeof s==='string'}):[],
    receivedAt:typeof j.received_at==='string'?j.received_at:'',loaded:true,offlineCopy:false
  };
}

function applyServerSnapshot(srv,opts){
  opts=opts||{};if(!srv||!srv.hasDecisions)return false;
  var prevKey=JSON.stringify(SRV.dec)+'|'+SRV.receivedAt+'|'+(SRV.offlineCopy?1:0);
  SRV=srv;LAST_PULL_AT=Date.now();
  W('srv_view',{decisions:srv.rawList,received_at:srv.receivedAt});
  var h=holdsMap(),hc=false;Object.keys(srv.dec).forEach(function(id){if(h[id]){delete h[id];hc=true}});if(hc)W('holds',h);
  if(srv.hasTasks&&Object.keys(srv.tasks).length){var tk=doneTasks(),tc=false;Object.keys(srv.tasks).forEach(function(id){if(!tk[id]){tk[id]=srv.tasks[id];tc=true}});if(tc)W('done',tk)}
  var cnt=srv.rawList.length;
  if(cnt>LAST_SRV_COUNT){LAST_SRV_COUNT=cnt;W('srv_count',LAST_SRV_COUNT)}
  else if(opts.fromWrite||opts.confirmed){LAST_SRV_COUNT=cnt;W('srv_count',LAST_SRV_COUNT);if(cnt===0){EMPTY_OK=true;W('empty_ok',1)}}
  return prevKey!==(JSON.stringify(SRV.dec)+'|'+SRV.receivedAt+'|0');
}
function loadOfflineSrvView(){
  if(SRV.loaded)return false;
  var p=parseServerBody(S('srv_view',null));if(!p||!p.hasDecisions)return false;
  p.offlineCopy=true;SRV=p;return true;
}
function anyLocalGuardConflict(srv){
  if(!srv||!srv.hasDecisions)return false;
  return Object.keys(LOCAL_GUARD).some(function(id){return !!(srv.dec[id]&&srv.dec[id].approved===true)});
}
function isBinnedAnywhere(srv,id){
  if(!id)return false;
  if(LOCAL_GUARD[id]&&LOCAL_GUARD[id].kind==='bin')return true;
  if(srv&&srv.hasDecisions&&srv.dec[id]&&srv.dec[id].approved===false)return true;
  if(srv&&(srv.binned_ids||[]).indexOf(id)>=0)return true;
  var cid=clipOf(id);
  if(cid&&srv&&(srv.binned_clip_ids||[]).indexOf(cid)>=0)return true;
  return false;
}
function checkOnePost(srv,op){
  if(!srv||!srv.hasDecisions||!op)return false;
  var got=op.id?srv.dec[op.id]:null,raw=op.id?srv.rawDec[op.id]:null;
  if(op.kind==='approve')return !!(got&&got.approved===true);
  if(op.kind==='bin'||op.kind==='note')return !!(got&&got.approved===false&&(raw&&raw.note!==undefined?String(raw.note||'')===String(op.note||''):true));
  if(op.kind==='undo')return !got;
  if(op.kind==='task')return !srv.hasTasks||srv.tasks[op.id]!==undefined;
  return false;
}
function describeServerPost(srv,id){
  if(!srv||!srv.hasDecisions)return 'no readable list from server';
  if(id&&srv.dec[id]){var s=srv.dec[id];return s.approved?'Approved':('Binned'+(s.note?' ('+s.note+')':''))}
  return 'Not decided ('+srv.rawList.length+' on server)';
}
function clipTitle(id){var a=getClipById(id);return a?a.title:id}
function buildNextDecisions(baseList,op,nowIso){
  var nextList=[];
  (baseList||[]).forEach(function(x){
    if(op.kind!=='task'&&x.id===op.id)return;
    var ok=x.approved===true||(x.approved===undefined&&x.ryan_approved===true);
    var lg=LOCAL_GUARD[x.id];
    /* Undo and Bin on this phone always win — never write back a stale-GET approval for an undone/binned clip */
    if(lg&&lg.kind==='undo'&&ok)return;
    if(lg&&lg.kind==='bin'&&ok){
      nextList.push({id:x.id,clip_id:x.clip_id||clipOf(x.id),approved:false,ryan_approved:false,note:lg.note||'',at:lg.at||nowIso,binned_forever:true});
      return;
    }
    nextList.push(Object.assign({},x));
  });
  if(op.kind==='approve')nextList.push({id:op.id,clip_id:clipOf(op.id),approved:true,ryan_approved:true,note:'',at:nowIso});
  else if(op.kind==='bin'||op.kind==='note')nextList.push({id:op.id,clip_id:clipOf(op.id),approved:false,ryan_approved:false,note:op.note||'',at:nowIso,binned_forever:true});
  return nextList;
}
function previewListFor(baseList,op){
  var next=buildNextDecisions(baseList,op,new Date().toISOString());
  if(!next.length)return ['No active decisions (empty server list)'];
  return next.map(function(x){
    var ok=x.approved===true||(x.approved===undefined&&x.ryan_approved===true);
    return (ok?'Approve: ':'Bin: ')+clipTitle(x.id)+' ('+x.id+')'+(!ok&&x.note?' — '+x.note:'');
  });
}
function checkReadGuard(srv){
  if(!srv)return {block:'err',reason:'odd'};
  var cnt=srv.rawList.length;
  if(!srv.hasDecisions){
    if(srv.isEmptyObj)return {block:LAST_SRV_COUNT>0?'reset_empty':'confirm_empty',reason:'empty_obj',prev:LAST_SRV_COUNT};
    return {block:'err',reason:'missing_list'};
  }
  if(cnt===0){
    if(LAST_SRV_COUNT>0)return {block:'reset_empty',reason:'unexpected_empty',prev:LAST_SRV_COUNT};
    if(!EMPTY_OK)return {block:'confirm_empty',reason:'first_use_empty',prev:0};
  }
  if(LAST_SRV_COUNT>=2&&cnt<LAST_SRV_COUNT&&(cnt*2<=LAST_SRV_COUNT||(LAST_SRV_COUNT-cnt)>=2)){
    return {block:'short',reason:'much_shorter',got:cnt,prev:LAST_SRV_COUNT};
  }
  return {block:null};
}

/* ---------- 1. THE ONE FUNCTION THAT READS ---------- */
function readServer(opts){
  opts=opts||{};
  if(!D||!D.write_url||needPass())return Promise.resolve({ok:false,srv:null,err:new Error('No server or passcode')});
  if(opts.rawOnly){
    return fetchT(D.write_url+'?t='+Date.now(),{cache:'no-store',headers:passHead()},8000)
      .then(function(r){
        if(r.status===403&&outside()){var e4=new Error('Passcode was rejected by the server.');e4.is403=true;throw e4}
        if(!r.ok)throw new Error('Server returned HTTP '+r.status+'.');
        return r.json();
      })
      .then(function(j){return {ok:true,srv:parseServerBody(j)}})
      .catch(function(err){return {ok:false,srv:null,err:err}});
  }
  if(SYNC.phase==='sending'||SYNC.phase==='checking'||SYNC.phase==='empty_wait')return Promise.resolve({ok:false,srv:null});
  if(!opts.force&&Date.now()-LAST_PULL_AT<400)return Promise.resolve({ok:false,srv:null});
  LAST_PULL_AT=Date.now();
  var seq=opts.keepSeq?REQ_SEQ:nextReqSeq();
  return readServer({rawOnly:true}).then(function(res){
    if(seq!==REQ_SEQ||SYNC.phase==='sending'||SYNC.phase==='checking'||SYNC.phase==='empty_wait')return res;
    var srv=res.srv;
    if(res.ok&&srv&&srv.hasDecisions){
      /* Ignore older/reordered snapshot */
      if(SRV.loaded&&!SRV.offlineCopy&&SRV.receivedAt&&srv.receivedAt&&parseIsoMs(srv.receivedAt)<parseIsoMs(SRV.receivedAt))return res;
      var changed=applyServerSnapshot(srv,{fromWrite:false});
      if(SYNC.phase==='saved'&&SYNC.confirmedSig){
        var stillOk=checkOnePost(srv,SYNC.confirmedOp)&&decListSig(srv.rawList)===SYNC.confirmedSig&&!anyLocalGuardConflict(srv);
        if(!stillOk){
          SYNC.phase='diff';SYNC.confirmedSig='';
          var prevOp=SYNC.confirmedOp||SYNC.op;SYNC.confirmedOp=null;
          SYNC.title=failTitleFor(prevOp);
          SYNC.detail='A later server read differed from what was saved ('+describeServerPost(srv,SYNC.op&&SYNC.op.id)+').';
          render();return res;
        }
      }else if(anyLocalGuardConflict(srv)){
        SYNC.phase='diff';SYNC.title='Not approved, check again';
        SYNC.detail='This phone undid or binned a clip that the server still shows as approved. Kept not approved here.';
        render();return res;
      }
      if(changed)render();
      return res;
    }
    if(SRV.loaded&&!SRV.offlineCopy){SRV.offlineCopy=true;render()}
    else if(loadOfflineSrvView())render();
    return res;
  });
}

/* ---------- 2. THE ONE FUNCTION THAT SENDS ---------- */
function setSync(patch){SYNC=Object.assign({},SYNC,patch)}
function resetSync(phase,title,detail,extra){
  SYNC=Object.assign({phase:phase||'idle',op:null,expectedSig:'',writeDoneAt:0,read1At:0,read2At:0,confirmedSig:'',confirmedOp:null,emptyCheck:null,confirmStep:0,confirmKind:'',previewItems:[],title:title||'',detail:detail||'',needPass:false},extra||{});
}

function startEmptyVerify(seq,op,g){
  var t0=monoNow();
  resetSync('empty_wait','Server list looks empty — checking (1 of 3)','Waiting at least 10 seconds across 3 empty reads before allowing any save. Nothing was sent.',{
    op:op,emptyCheck:{op:op,startedAt:t0,reads:1,kind:g.block,prev:g.prev||0}
  });
  render();
  function nextEmptyRead(stepNum){
    var targetAt=t0+(stepNum===2?EMPTY_READ_GAP_MS:EMPTY_SPAN_MS+100);
    var wait=Math.max(50,Math.ceil(targetAt-monoNow()));
    SYNC_TIMER=setTimeout(function(){
      SYNC_TIMER=null;if(seq!==REQ_SEQ)return;
      if(stepNum===3&&monoNow()-t0<EMPTY_SPAN_MS){nextEmptyRead(3);return}
      readServer({rawOnly:true}).then(function(res){
        if(seq!==REQ_SEQ)return;
        if(!res.ok||!res.srv){
          resetSync('err',"Can't reach your saved list. Nothing changed.",'Could not finish empty-list check ('+stepNum+' of 3). Nothing was sent.',{op:op});
          render();return;
        }
        var srv=res.srv;
        if(srv.hasDecisions&&srv.rawList.length>0){
          applyServerSnapshot(srv,{fromWrite:false});
          var ftE=failTitleFor(op);
          resetSync('diff',ftE,'Saved list came back on check '+stepNum+' of 3 ('+plural(srv.rawList.length,'decision')+'). Nothing was overwritten.');
          toast(ftE);render();return;
        }
        if(!srv.hasDecisions&&!srv.isEmptyObj){
          resetSync('err',"Can't reach your saved list. Nothing changed.",'Server returned an unreadable list. Nothing was sent.',{op:op});
          render();return;
        }
        if(stepNum===2){
          setSync({title:'Server list looks empty — checking (2 of 3)',emptyCheck:Object.assign({},SYNC.emptyCheck,{reads:2})});
          render();nextEmptyRead(3);return;
        }
        var span=monoNow()-t0;
        var prevCount=SYNC.emptyCheck?SYNC.emptyCheck.prev:LAST_SRV_COUNT;
        var kind=SYNC.emptyCheck?SYNC.emptyCheck.kind:g.block;
        resetSync('confirm','Server list was empty 3 times over 10 seconds',
          (prevCount?'This phone previously saw '+plural(prevCount,'decision')+'. Old decisions will not be sent back. ':'')+
          'Check what would be saved below. Needs two taps to send.',{
            op:op,confirmKind:kind,confirmStep:1,previewItems:previewListFor([],op),
            emptyCheck:{op:op,startedAt:t0,reads:3,spanMs:span,kind:kind,prev:prevCount}
          });
        render();
      });
    },wait);
  }
  nextEmptyRead(2);
}

function failTitleFor(op){
  var k=op&&op.kind;
  if(k==='bin'||k==='note')return 'Bin not saved, check again';
  if(k==='undo')return 'Undo not saved, check again';
  if(k==='task')return 'Update not saved, check again';
  return 'Not approved, check again';
}
function runTwoReadVerify(seq,op,expectedSig,writeDoneAt){
  setSync({phase:'checking',op:op,expectedSig:expectedSig,writeDoneAt:writeDoneAt,read1At:0,read2At:0,title:'Saving',detail:'Confirming with server…'});
  render();
  /* Read #1 starts strictly AFTER write finished */
  readServer({rawOnly:true}).then(function(r1){
    if(seq!==REQ_SEQ)return;
    var s1=r1.srv;
    var ok1=!!(r1.ok&&s1&&s1.hasDecisions&&checkOnePost(s1,op)&&decListSig(s1.rawList)===expectedSig&&!anyLocalGuardConflict(s1));
    if(!ok1){
      if(s1&&s1.hasDecisions)applyServerSnapshot(s1,{fromWrite:false});
      var ft1=failTitleFor(op);
      resetSync('diff',ft1,r1.ok&&s1?'Server differed on read 1 of 2 ('+describeServerPost(s1,op.id)+').':'Could not confirm with server on read 1 of 2.',{op:op});
      toast(ft1);render();return;
    }
    var t1=monoNow();
    applyServerSnapshot(s1,{fromWrite:false});
    setSync({phase:'checking',read1At:t1,title:'Saving',detail:'Server read 1 of 2 matched — confirming…'});
    render();
    function doRead2(){
      var rem=VERIFY_GAP_MS-(monoNow()-t1);
      if(rem>0){SYNC_TIMER=setTimeout(doRead2,Math.ceil(rem));return}
      SYNC_TIMER=null;if(seq!==REQ_SEQ)return;
      readServer({rawOnly:true}).then(function(r2){
        if(seq!==REQ_SEQ)return;
        var s2=r2.srv;
        var ok2=!!(r2.ok&&s2&&s2.hasDecisions&&checkOnePost(s2,op)&&decListSig(s2.rawList)===expectedSig&&!anyLocalGuardConflict(s2));
        if(!ok2){
          if(s2&&s2.hasDecisions)applyServerSnapshot(s2,{fromWrite:false});
          var ft2=failTitleFor(op);
          resetSync('diff',ft2,r2.ok&&s2?'Server changed before read 2 of 2 ('+describeServerPost(s2,op.id)+').':'Could not confirm with server on read 2 of 2.',{op:op});
          toast(ft2);render();return;
        }
        applyServerSnapshot(s2,{fromWrite:true,confirmed:!!(op.emptyVerified||op.shortVerified)});
        if(op.kind==='task'){var tk=doneTasks();tk[op.id]=op.at||new Date().toISOString();W('done',tk)}
        if(op.id)setHold(op.id,false);
        resetSync('saved','Saved','', {op:op,expectedSig:expectedSig,writeDoneAt:writeDoneAt,read1At:t1,read2At:monoNow(),confirmedSig:expectedSig,confirmedOp:op});
        toast(op.kind==='bin'?'Saved · Binned':op.kind==='undo'?'Saved · Undone':op.kind==='approve'?'Saved · Approved (not posted yet)':'Saved');
        render();
        /* Two quiet follow-up checks to catch late delayed writes (up to ~10s) */
        LATE_TIMER=setTimeout(function(){LATE_TIMER=null;if(seq===REQ_SEQ&&SYNC.phase==='saved')readServer({force:true,keepSeq:true})},LATE_RECHECK_1_MS);
        LATE_TIMER_2=setTimeout(function(){LATE_TIMER_2=null;if(seq===REQ_SEQ&&SYNC.phase==='saved')readServer({force:true,keepSeq:true})},LATE_RECHECK_2_MS);
      });
    }
    SYNC_TIMER=setTimeout(doRead2,VERIFY_GAP_MS);
  });
}

function sendTap(op){
  if(!D||!op)return Promise.resolve(false);
  if((SYNC.phase==='sending'||SYNC.phase==='checking')&&SYNC.op&&SYNC.op.kind===op.kind&&SYNC.op.id===op.id&&String(SYNC.op.note||'')===String(op.note||''))return Promise.resolve(false);
  if(op.kind==='approve'&&!canApprove(op.id)){toast('Cannot approve — past, posted, binned, or not in queue');return Promise.resolve(false)}
  if((op.kind==='bin'||op.kind==='note')&&!canBin(op.id)){toast('Cannot bin — past, posted, or archived');return Promise.resolve(false)}
  if(op.kind==='undo'&&isArchivedOrPosted(op.id)){toast('Already posted or archived — not sent');return Promise.resolve(false)}

  /* Undo and Bin ALWAYS win locally from the moment of the tap */
  if(op.kind==='bin'||op.kind==='note')setLocalGuard(op.id,'bin',op.note||'');
  if(op.kind==='undo')setLocalGuard(op.id,'undo','');
  if(op.id)setHold(op.id,false);

  if(needPass()){
    resetSync('err',failTitleFor(op),'Passcode needed on this device before saving.',{op:op,needPass:true});
    askPass();render();return Promise.resolve(false);
  }

  var seq=nextReqSeq();
  var beforeLoaded=SRV.loaded&&!SRV.offlineCopy,beforeSig=decListSig(SRV.rawList),beforeRecv=SRV.receivedAt;
  resetSync('sending','Saving','Saving and checking with server…',{op:op});
  toast('Saving…');render();

  return readServer({rawOnly:true}).then(function(res){
    if(seq!==REQ_SEQ)return false;
    if(!res.ok){
      var e=res.err;
      if(e&&e.is403){W('pass','');resetSync('err',failTitleFor(op),e.message,{op:op,needPass:true});askPass(1);render();return false}
      var msg=(e&&e.timedOut)?'Server timed out.':(!navigator.onLine?'Phone is offline.':'Could not reach the server.');
      resetSync('err',"Can't reach your saved list. Nothing changed.",msg,{op:op});
      toast(SYNC.title);scrollTo(0,0);render();return false;
    }
    var srv=res.srv;
    /* Reject stale/older GET snapshot */
    if(srv&&beforeLoaded&&beforeRecv&&srv.receivedAt&&parseIsoMs(srv.receivedAt)<parseIsoMs(beforeRecv)){
      resetSync('diff',failTitleFor(op),'Server returned an older list than last seen. Nothing was sent.',{op:op});
      toast(SYNC.title);scrollTo(0,0);render();return false;
    }

    /* ONE SAME GUARD FOR NORMAL TAPS + START FRESH + CONFIRM AND SAVE: NEVER revive a binned clip */
    if(op.kind==='approve'&&isBinnedAnywhere(srv,op.id)){
      if(srv&&srv.hasDecisions)applyServerSnapshot(srv,{fromWrite:false});
      resetSync('diff','Not approved, check again','This clip was binned and cannot be approved.');
      toast(SYNC.title);scrollTo(0,0);render();return false;
    }

    var g=checkReadGuard(srv);
    /* If user confirmed empty reset/first-use, verify server did NOT recover non-empty decisions */
    if(op.emptyVerified&&srv&&srv.hasDecisions&&srv.rawList.length>0){
      applyServerSnapshot(srv,{fromWrite:false});
      var ftEv=failTitleFor(op);
      resetSync('diff',ftEv,'Saved list came back on the server ('+plural(srv.rawList.length,'decision')+'). Review and tap again.');
      toast(SYNC.title);scrollTo(0,0);render();return false;
    }
    if(g.block==='err'){
      resetSync('err',"Can't reach your saved list. Nothing changed.",'Server returned an unreadable list. Nothing was sent.',{op:op});
      toast(SYNC.title);scrollTo(0,0);render();return false;
    }
    if(g.block==='reset_empty'||g.block==='confirm_empty'){
      var ev=op.emptyVerified;
      if(!(ev&&ev.reads>=3&&ev.spanMs>=EMPTY_SPAN_MS&&ev.taps>=2)){
        startEmptyVerify(seq,op,g);
        scrollTo(0,0);return false;
      }
    }
    if(g.block==='short'){
      var sv=op.shortVerified;
      if(!(sv&&sv.taps>=2)){
        resetSync('confirm','Server list is shorter than before ('+g.got+' vs '+g.prev+')',
          'Check what would be saved below. Needs two taps to send.',{
            op:op,confirmKind:'short',confirmStep:1,previewItems:previewListFor(srv.rawList,op)
          });
        scrollTo(0,0);render();return false;
      }
    }

    /* Two-phone conflict guard on Approve when server changed since last read */
    var curSig=decListSig(srv.rawList);
    var srvChanged=beforeLoaded&&srv.hasDecisions&&(curSig!==beforeSig||(beforeRecv&&srv.receivedAt&&srv.receivedAt!==beforeRecv));
    if(op.kind==='approve'&&srvChanged&&!op.isRetry&&!op.shortVerified&&!op.emptyVerified){
      applyServerSnapshot(srv,{fromWrite:false});
      resetSync('diff','Not approved, check again','The saved list changed on another phone. Review the updated list below.');
      toast(SYNC.title);scrollTo(0,0);render();return false;
    }

    /* Build exact live wire payload */
    var nowIso=new Date().toISOString();
    var nextList=buildNextDecisions(srv.rawList,op,nowIso);
    var expectedSig=decListSig(nextList);

    /* Already matches server (e.g. retry after dropped reply): verify with 2 reads >= 3s apart, 0 extra POSTs */
    if(srv.hasDecisions&&checkOnePost(srv,op)&&decListSig(srv.rawList)===expectedSig&&!anyLocalGuardConflict(srv)&&(op.kind!=='task'||(srv.hasTasks&&srv.tasks[op.id]!==undefined))){
      if(op.kind==='approve')clearLocalGuard(op.id);
      runTwoReadVerify(seq,op,expectedSig,monoNow());
      return true;
    }

    var mergedTasks=Object.assign({},doneTasks(),srv.tasks);
    if(op.kind==='task')mergedTasks[op.id]=op.at||nowIso;
    var nextTasks=Object.keys(mergedTasks).sort().map(function(k){return {id:k,at:mergedTasks[k]}});

    var bIds=[],bCids=[],appSet={},activeCids={};
    ((D&&D.approve_queue)||[]).forEach(function(a){if(a&&canBin(a.id)&&a.clip_id)activeCids[a.clip_id]=a.id});
    nextList.forEach(function(x){if(x.approved===true||(x.approved===undefined&&x.ryan_approved===true))appSet[x.id]=1});
    function pushBin(id,cid){
      if(id&&canBin(id)&&!appSet[id]&&!(op.kind==='undo'&&op.id===id)&&bIds.indexOf(id)<0)bIds.push(id);
      if(cid&&activeCids[cid]&&!appSet[activeCids[cid]]&&!(op.kind==='undo'&&op.id===activeCids[cid])&&bCids.indexOf(cid)<0)bCids.push(cid);
    }
    (srv.binned_ids||[]).forEach(function(id){pushBin(id,clipOf(id))});
    (srv.binned_clip_ids||[]).forEach(function(cid){pushBin(activeCids[cid]||'',cid)});
    nextList.forEach(function(x){if(!(x.approved===true||(x.approved===undefined&&x.ryan_approved===true)))pushBin(x.id,x.clip_id||clipOf(x.id))});

    var payload={from:'ryan-phone',sent_at:nowIso,decisions:nextList,tasks_done:nextTasks,binned_ids:bIds,binned_clip_ids:bCids};
    return fetchT(D.write_url,{method:'POST',headers:passHead(),body:JSON.stringify(payload)},8000)
      .then(function(r){
        if(r.status===403&&outside()){var e4=new Error('Passcode was rejected by the server.');e4.is403=true;throw e4}
        if(!r.ok)throw new Error('Server rejected the update (HTTP '+r.status+').');
        return r.text();
      })
      .then(function(){
        if(seq!==REQ_SEQ)return false;
        if(op.kind==='approve')clearLocalGuard(op.id);
        runTwoReadVerify(seq,op,expectedSig,monoNow());
        if(cur()==='today'&&(op.kind==='approve'||op.kind==='bin'))scrollTo(0,0);
        return true;
      })
      .catch(function(e){
        if(seq!==REQ_SEQ)return false;
        var ft=failTitleFor(op);
        if(e&&e.is403){W('pass','');resetSync('err',ft,e.message,{op:op,needPass:true});askPass(1);render();return false}
        var msg=(e&&e.timedOut)?'Server timed out.':(!navigator.onLine?'Phone is offline.':(e&&e.message&&!/failed to fetch|networkerror/i.test(e.message)?e.message:'Could not reach the server.'));
        resetSync('diff',ft,msg+' Server says: '+describeServerPost(SRV,op.id)+'.',{op:op});
        toast(ft);scrollTo(0,0);render();return false;
      });
  });
}

/* ---------- 3. THE ONE FUNCTION THAT DECIDES WHAT TO SHOW ---------- */
function decideDisplay(){
  var decisions={},h=holdsMap(),checking=(SYNC.phase==='sending'||SYNC.phase==='checking');
  if(!D||!D.write_url){
    var loc=offlineDec();
    Object.keys(loc).forEach(function(id){decisions[id]=loc[id]});
  }else{
    Object.keys(SRV.dec).forEach(function(id){
      var s=SRV.dec[id];
      decisions[id]={ok:s.approved,hold:false,ryan_approved:s.approved,note:s.note||'',at:s.at||SRV.receivedAt||''};
    });
  }
  /* Undo and Bin on this phone ALWAYS win over any server read */
  Object.keys(LOCAL_GUARD).forEach(function(id){
    var lg=LOCAL_GUARD[id];
    if(!lg)return;
    if(lg.kind==='undo'&&decisions[id]&&decisions[id].ok)delete decisions[id];
    if(lg.kind==='bin')decisions[id]={ok:false,hold:false,ryan_approved:false,note:lg.note||'',at:lg.at||'',localWin:true};
  });
  /* Pending unconfirmed tap: show Sent, checking (never Approved/Saved yet) */
  if(checking&&SYNC.op&&SYNC.op.id){
    if(SYNC.op.kind==='approve')decisions[SYNC.op.id]={ok:false,hold:false,pendingCheck:true,note:'',at:''};
    else if(SYNC.op.kind==='bin'||SYNC.op.kind==='note')decisions[SYNC.op.id]={ok:false,hold:false,pendingCheck:true,note:SYNC.op.note||'',at:''};
    else if(SYNC.op.kind==='undo')delete decisions[SYNC.op.id];
  }
  Object.keys(h).forEach(function(id){if(!decisions[id])decisions[id]={ok:false,hold:true,note:'Held for later',at:h[id].at}});

  function itemStamp(id){
    if(!D||!D.write_url){
      var loc=offlineDec()[id];
      if(loc)return {cls:'ok',label:(loc.ok?'Approved':'Binned')+' on this device — tap Send decisions to share.'};
      if(h[id])return {cls:'hold',label:'Held on this phone — not sent to server.'};
      return {cls:'',label:''};
    }
    if(checking&&SYNC.op&&SYNC.op.id===id)return {cls:'hold',label:'Saving…'};
    var lg=LOCAL_GUARD[id];
    if(lg&&lg.kind==='bin'){
      if(SRV.dec[id]&&SRV.dec[id].approved===true)return {cls:'bin',label:'Binned here — Bin not saved, check again'};
      if((SYNC.phase==='diff'||SYNC.phase==='err')&&SYNC.op&&SYNC.op.id===id)return {cls:'bin',label:'Binned on this phone (not saved on server)'};
      if(SYNC.phase==='saved'&&SYNC.confirmedOp&&SYNC.confirmedOp.id===id)return {cls:'bin',label:'Saved · Binned'};
      return {cls:'bin',label:(OFF||SRV.offlineCopy)?'Binned (offline — not checked now)':'Binned on this phone'};
    }
    var d=decisions[id];
    if(!d)return {cls:'',label:''};
    if(d.hold)return {cls:'hold',label:'Held on this phone — not sent to server.'};
    if(OFF||SRV.offlineCopy)return {cls:'hold',label:(d.ok?'Approved':'Binned')+' (last seen on server — not checked now)'};
    if(SYNC.phase==='diff')return {cls:'bin',label:SYNC.title||failTitleFor(SYNC.op)};
    if(SYNC.phase==='saved'&&SYNC.confirmedOp&&SYNC.confirmedOp.id===id){
      return {cls:d.ok?'ok':'bin',label:d.ok?'Saved · Approved (not posted yet)':'Saved · Binned'};
    }
    return {cls:d.ok?'ok':'bin',label:d.ok?'On server · Approved (not posted yet)':'On server · Binned'};
  }

  var bannerHtml='',fi=feedInfo();
  if(D&&!D.write_url){
    var dn=Object.keys(decisions).filter(function(k){return decisions[k]&&!decisions[k].hold}).length;
    if(dn)bannerHtml='<div class="sync-bar"><div class="sb-msg"><b>'+plural(dn,'decision')+' saved on this phone</b>Share or copy them to send.</div><div class="sb-act"><button type="button" class="btn brass" data-sync-now>Send '+plural(dn,'decision')+'</button></div></div>';
  }else if(D){
    var ids=Object.keys(decisions).filter(function(id){return !decisions[id].hold&&!decisions[id].pendingCheck&&!isArchivedOrPosted(id)});
    if(checking){
      bannerHtml='<div class="sync-bar sending" role="status"><div class="sb-msg"><b>Saving</b>'+esc(SYNC.detail||'Confirming with server…')+'</div></div>';
    }else if(SYNC.phase==='empty_wait'){
      bannerHtml='<div class="sync-bar sending" role="status"><div class="sb-msg"><b>'+esc(SYNC.title)+'</b>'+esc(SYNC.detail)+'</div><div class="sb-act"><button type="button" class="btn ghost" data-cancel-op>Cancel</button></div></div>';
    }else if(SYNC.phase==='confirm'){
      var listHtml='<ul class="save-preview">'+(SYNC.previewItems||[]).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>';
      var primaryLbl=SYNC.confirmStep===2?'Confirm — send now (2 of 2)':(SYNC.confirmKind==='reset_empty'?'Start fresh and save':'Confirm and save');
      var stepHint=SYNC.confirmStep===2?'Final check (tap 2 of 2): tap again to send ONLY the list above.':'Tap 1 of 2: review the list that would be saved.';
      bannerHtml='<div class="sync-bar unsent" role="alert"><div class="sb-msg"><b>'+esc(SYNC.title)+'</b><div>'+esc(SYNC.detail)+'</div><div class="small" style="margin-top:6px;font-weight:700">What would be saved:</div>'+listHtml+'<div class="small" style="margin-top:4px">'+esc(stepHint)+'</div></div><div class="sb-act"><button type="button" class="btn brass" data-confirm-save>'+esc(primaryLbl)+'</button>'+(SYNC.confirmStep===1?'<button type="button" class="btn ghost" data-sync-now>Try again</button>':'')+'<button type="button" class="btn ghost" data-cancel-op>Cancel</button></div></div>';
    }else if(SYNC.phase==='diff'){
      bannerHtml='<div class="sync-bar unsent" role="alert"><div class="sb-msg"><b>'+esc(SYNC.title||failTitleFor(SYNC.op))+'</b>'+esc(SYNC.detail||'')+'</div><div class="sb-act"><button type="button" class="btn brass" data-recheck>Check again</button>'+(SYNC.op?'<button type="button" class="btn ghost" data-sync-now>Try again</button>':'')+'<button type="button" class="btn ghost" data-cancel-op>OK</button></div></div>';
    }else if(SYNC.phase==='err'){
      var act=SYNC.needPass?'<button type="button" class="btn brass" data-pass>Enter passcode</button>':'<button type="button" class="btn brass" data-sync-now>Try again</button><button type="button" class="btn ghost" data-cancel-op>Cancel</button>';
      bannerHtml='<div class="sync-bar unsent" role="alert"><div class="sb-msg"><b>'+esc(SYNC.title)+'</b>'+esc(SYNC.detail||'')+'</div><div class="sb-act">'+act+'</div></div>';
    }else if(SYNC.phase==='legacy'){
      bannerHtml='<div class="sync-bar unsent" role="alert"><div class="sb-msg"><b>'+esc(SYNC.title)+'</b>'+esc(SYNC.detail)+'</div></div>';
    }else if(OFF||SRV.offlineCopy){
      var ageTxt=isFinite(fi.ms)?'Feed from '+fmtSydFull(fi.ms)+' ('+ageShort(fi.ms)+'). ':'';
      bannerHtml='<div class="sync-bar sending" role="alert"><div class="sb-msg"><b>Offline — showing last server list</b>'+esc(ageTxt+'Not checked right now. Tap a decision when back online.')+'</div><div class="sb-act"><button type="button" class="btn ghost" data-refresh-feed>Try again</button></div></div>';
    }else if(SYNC.phase==='saved'&&SYNC.confirmedOp){
      var co=SYNC.confirmedOp;
      if(co.kind==='undo'){
        bannerHtml='<div class="sync-bar ok" role="status"><div class="sb-msg"><b>✓ Saved · Undone</b>'+(ids.length?plural(ids.length,'decision')+' on server.':'No active decisions on server.')+'</div>'+(ids.length?'<div class="sb-act"><button type="button" class="btn ghost" data-go="approve">Review</button></div>':'')+'</div>';
      }else if(co.kind==='task'){
        bannerHtml='<div class="sync-bar ok" role="status"><div class="sb-msg"><b>✓ Saved · Job marked done</b>Confirmed by two server reads.</div></div>';
      }else if(co.id&&decisions[co.id]){
        var isApp=!!decisions[co.id].ok;
        var undoB=cur()==='today'?'<button type="button" class="btn ghost" data-undo="'+esc(co.id)+'">Undo</button>':'';
        bannerHtml='<div class="sync-bar ok" role="status"><div class="sb-msg"><b>✓ Saved · '+(isApp?'Approved':'Binned')+' ('+plural(ids.length,'decision')+' on server)</b>'+(isApp?'Not posted yet — saved for scheduled posting (or Phone posting kit for TikTok & X).':'Binned — will not be posted.')+'</div><div class="sb-act">'+undoB+'<button type="button" class="btn ghost" data-go="approve">Review</button></div></div>';
      }
    }else if(SRV.loaded&&ids.length){
      var appN=ids.filter(function(id){return decisions[id].ok}).length,binN=ids.length-appN;
      var msg=binN&&!appN?'Binned — will not be posted.':'Not posted yet — saved for scheduled posting (or Phone posting kit for TikTok & X).';
      var uBtn=(cur()==='today'&&ids.length===1)?'<button type="button" class="btn ghost" data-undo="'+esc(ids[0])+'">Undo</button>':'';
      bannerHtml='<div class="sync-bar ok" role="status"><div class="sb-msg"><b>On server · '+plural(ids.length,'decision')+'</b>'+esc(msg)+'</div><div class="sb-act">'+uBtn+'<button type="button" class="btn ghost" data-go="approve">Review</button></div></div>';
    }else{
      var heldN=Object.keys(h).filter(function(id){return !decisions[id]||decisions[id].hold}).length;
      if(heldN&&cur()==='today')bannerHtml='<div class="sync-bar sending" role="status"><div class="sb-msg"><b>'+plural(heldN,'clip')+' held on this phone</b>Not sent to server — nothing will post until you Approve.</div><div class="sb-act"><button type="button" class="btn ghost" data-go="approve">View in Approve</button></div></div>';
    }
  }

  var feedWarnHtml='';
  if(!OFF&&fi.kind==='bad'&&fi.warn){
    feedWarnHtml='<div class="oldn bad" role="status"><div><b>Old feed: </b>'+esc(fi.warn)+'</div><button type="button" class="mini-btn" data-refresh-feed>Refresh</button></div>';
  }

  var receiptHtml='';
  if(D&&D.write_url&&!OFF&&!SRV.offlineCopy&&SYNC.phase==='idle'){
    if(needPass())receiptHtml='<div class="rcpt warn"><span>Passcode is required once on this device to send Approve or Bin.</span><button type="button" class="plk" data-pass>Enter passcode</button></div>';
    else if(!SRV.loaded||!SRV.hasDecisions)receiptHtml='<div class="rcpt warn">Checking saved list…</div>';
  }

  return {decisions:decisions,itemStamp:itemStamp,bannerHtml:bannerHtml,feedWarnHtml:feedWarnHtml,receiptHtml:receiptHtml};
}

function dec(){return decideDisplay().decisions}
function liveQ(){var d=dec();return ((D&&D.approve_queue)||[]).filter(function(a){return a&&!d[a.id]&&['posted','approved','binned','set_aside','failed'].indexOf(a.status)<0&&!isBinned(a)})}
function waiting(){return liveQ().filter(passed)}
function needsCheckQ(){return liveQ().filter(function(a){return !passed(a)})}
function isCaptionOkClip(a){return !!(a&&a.needs_check&&a.check_note&&a.check_note!=='Needs a check')}
function realNeedsCheckQ(){return needsCheckQ().filter(function(a){return !isCaptionOkClip(a)})}
function captionWaitQ(){return needsCheckQ().filter(isCaptionOkClip)}
function readyNow(){return waiting().filter(function(a){return !isPastClip(a)})}
function fixingN(){return needsCheckQ().filter(mine).length}
function isSmallPreview(c){return !!(c&&c.small_preview===true&&pic(c))}
function isLibraryPlayable(c){return !!(c&&!c.small_preview&&hasVideo(c)&&(passed(c)||c.library_status==='booked'||c.library_status==='posted'))}
function isLibraryVisible(c){return isLibraryPlayable(c)||isSmallPreview(c)}
function openTasks(){var d=doneTasks();return ((D&&D.do_this_now)||[]).filter(function(t){return t&&!d[t.id]&&t.status!=='done'})}

function shareOfflineDecisions(){
  var d0=offlineDec(),q=(D&&D.approve_queue)||[];
  var ids=Object.keys(d0).filter(function(k){return d0[k]&&!d0[k].hold&&!isArchivedOrPosted(k)}).sort();
  var lines=q.filter(function(a){return ids.indexOf(a.id)>=0}).map(function(a){var x=d0[a.id];return (x.ok?'APPROVE: ':'BIN: ')+a.title+' ['+a.id+']'+(x.note?' - '+x.note:'')});
  var decs=ids.map(function(k){var ok=d0[k].ok===true,o={id:k,clip_id:clipOf(k),approved:ok,ryan_approved:ok,note:d0[k].note||'',at:d0[k].at||new Date().toISOString()};if(!ok)o.binned_forever=true;return o});
  var p0={from:'ryan-phone',sent_at:new Date().toISOString(),decisions:decs,tasks_done:Object.keys(doneTasks()).sort().map(function(k){return {id:k,at:doneTasks()[k]}}),binned_ids:decs.filter(function(x){return !x.approved}).map(function(x){return x.id}),binned_clip_ids:decs.filter(function(x){return !x.approved&&x.clip_id}).map(function(x){return x.clip_id})};
  var txt='Social Manager decisions '+fmtSydFull(Date.now())+'\n'+lines.join('\n')+'\n\n'+JSON.stringify(p0);
  if(navigator.share)navigator.share({title:'Social Manager decisions',text:txt}).catch(function(){});else copyTxt(txt,'Copied decisions');
}

function askPass(bad){
  if(document.querySelector('#passIn')&&!$('ovl').hidden)return;
  $('sheet').innerHTML='<div class="grab"></div><h2>Enter device passcode</h2><div class="muted small" style="margin:6px 0 12px">Needed once on this device so Approve and Bin can sync. Nothing is sent automatically.</div><form id="passF"><input id="passIn" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Passcode" placeholder="8 letters and numbers"><div id="passMsg" class="small" role="status">'+(bad?'That passcode was rejected. Enter the current one.':'')+'</div><button class="btn full" type="submit">Save on this device</button><button class="btn ghost full" type="button" id="passNo" style="margin-top:8px">Not now</button></form>';
  $('ovl').hidden=false;var i=$('passIn'),m=$('passMsg');i.focus();
  $('passNo').onclick=function(){$('ovl').hidden=true};
  $('passF').onsubmit=function(e){
    e.preventDefault();
    var c=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(c.length<8){m.textContent='Passcode is 8 letters and numbers.';return}
    m.textContent='Checking…';
    fetchT(D.write_url.replace(/\/+$/,'')+'/check',{method:'POST',headers:{'Content-Type':'application/json','X-Passcode':c},body:'{"decisions":[],"tasks_done":[]}'},8000)
      .then(function(r){
        if(r.status===403){m.textContent='Incorrect passcode. Check and try again.';return}
        if(!r.ok)throw new Error('HTTP '+r.status);
        W('pass',c);$('ovl').hidden=true;
        if(SYNC.needPass)setSync({needPass:false,detail:'Passcode saved — tap Try again to save.'});
        toast('Passcode saved on this device');
        readServer({force:true}).then(function(){render()});
      })
      .catch(function(){m.textContent='Could not reach the server. Try again in a moment.'});
  };
}
function copyTxt(t,msg){
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast(msg)},function(){
    var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();
    try{document.execCommand('copy');toast(msg)}catch(e){toast('Could not copy')}a.remove();
  });
}

/* ---------- 1-TAP FULL SCREEN PLAYER ---------- */
function openPlayer(url,poster){
  var old=$('player');if(old)old.remove();
  document.querySelectorAll('video').forEach(function(v){try{v.pause()}catch(e){}});
  var o=document.createElement('dialog');o.id='player';o.setAttribute('open','');
  o.innerHTML='<div class="p-topbar"><button type="button" class="p-native" id="pNative">⛶ Native Full Screen</button><button type="button" class="p-close" id="pClose">✕ Close</button></div><div class="p-stage"><video id="pVid" src="'+esc(url)+'" poster="'+esc(poster||'')+'" controls autoplay playsinline></video></div>';
  document.body.appendChild(o);
  var v=o.querySelector('#pVid');
  if(v){v.muted=false;var pr=v.play();if(pr&&pr.catch)pr.catch(function(){})}
  o.querySelector('#pClose').onclick=closePlayer;
  o.querySelector('#pNative').onclick=function(){
    if(!v)return;
    if(v.requestFullscreen)v.requestFullscreen().catch(function(){});
    else if(v.webkitEnterFullscreen)try{v.webkitEnterFullscreen()}catch(e){}
    else if(v.webkitRequestFullscreen)try{v.webkitRequestFullscreen()}catch(e){}
  };
  o.addEventListener('close',closePlayer);
  try{history.pushState({player:1},'')}catch(e){}
}
function closePlayer(){var o=$('player');if(!o)return;var v=o.querySelector('video');if(v)try{v.pause()}catch(e){}o.remove();if(history.state&&history.state.player)history.back()}
window.addEventListener('popstate',function(){var o=$('player');if(o){var v=o.querySelector('video');if(v)try{v.pause()}catch(e){}o.remove()}});
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if($('player')){closePlayer();return}if(!$('ovl').hidden)$('ovl').hidden=true});
window.addEventListener('hashchange',function(){var o=$('player');if(o)o.remove()});

/* ---------- SCHEDULE, PLAN, SLOT & VIDEO HELPERS ---------- */
function pk(p){p=String(p).toLowerCase();return p.indexOf('face')>=0?'facebook':p.indexOf('insta')>=0?'instagram':p.indexOf('tik')>=0?'tiktok':p.indexOf('you')>=0?'youtube':p==='x'||p.indexOf('twitter')>=0?'x':p}
function platName(r){var k=pk(r.platform);return PN[k]||r.platform}
function mediaDims(a){
  var w=+(a&&a.width),h=+(a&&a.height);
  if(!(w&&h)){var m=String(((a&&a.checks)||{}).resolution||'').match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);if(m){w=+m[1];h=+m[2]}}
  return (w>0&&h>0)?{w:w,h:h,land:w>h}:{w:9,h:16,land:false};
}
function vFrameAttrs(a){var dm=mediaDims(a);return 'class="vframe'+(dm.land?' is-land':'')+'" style="--ar:'+dm.w+'/'+dm.h+'"'}
function fitLoadedVideos(){
  view.querySelectorAll('.vframe video').forEach(function(v){
    var sync=function(){if(v.videoWidth>0&&v.videoHeight>0){var fr=v.parentElement;if(fr&&fr.classList.contains('vframe')){fr.style.setProperty('--ar',v.videoWidth+'/'+v.videoHeight);fr.classList.toggle('is-land',v.videoWidth>v.videoHeight)}}};
    if(v.readyState>=1)sync();v.addEventListener('loadedmetadata',sync,{once:true});
  });
}
function clipFor(r){
  var t=String(r.title||'').toLowerCase().trim();
  return ((D&&D.clips)||[]).filter(function(c){return isLibraryPlayable(c)&&((r.code&&c.code===r.code)||(r.clip_id&&(c.id===r.clip_id||c.clip_id===r.clip_id))||String(c.title||'').toLowerCase().trim()===t)})[0]||
    ((D&&D.approve_queue)||[]).filter(function(a){return hasVideo(a)&&((r.clip_id&&a.clip_id===r.clip_id)||String(a.title||'').toLowerCase().trim()===t)})[0]||null;
}
function clipAnyFor(r){
  var hd=clipFor(r);if(hd)return hd;
  var t=String((r&&r.title)||'').toLowerCase().trim();
  return ((D&&D.clips)||[]).filter(function(c){return isLibraryVisible(c)&&((r.code&&c.code===r.code)||(r.clip_id&&(c.id===r.clip_id||c.clip_id===r.clip_id))||String(c.title||'').toLowerCase().trim()===t)})[0]||null;
}
function planRowsUpcoming(){return ((D&&D.plan)||[]).filter(function(r){return r&&r.date&&r.title&&mine(r)&&!late(r)}).sort(function(a,b){return (a.date+(a.time||'')).localeCompare(b.date+(b.time||''))})}
function bookedAhead(){return planRowsUpcoming().filter(function(r){return r.status==='booked'})}
function lateOnes(){return ((D&&D.schedule)||[]).filter(function(s){return s&&mine(s)&&(s.status==='approved'||s.status==='booked')&&late(s)}).sort(function(a,b){return (a.date+(a.time||'')).localeCompare(b.date+(b.time||''))})}
var DEFT={tiktok:5,instagram:4,facebook:4,youtube:3,x:7};
function target(p){var c=(D.cadence_per_week||{})[p];if(Array.isArray(c))c=c[0];c=+c;return c>0?c:DEFT[p]}
function weekPosts(){var ws=weekStart(today()),we=addDays(ws,6);return (D.posted||[]).filter(function(p){return mine(p)&&p.date>=ws&&p.date<=we})}
function weekByPlat(){var c={};weekPosts().forEach(function(p){(p.platforms||[]).forEach(function(x){c[x]=(c[x]||0)+1})});return c}
function weekViews(){var wp=weekPosts();return wp.some(function(p){return +p.views>0})?wp.reduce(function(a,p){return a+(+p.views||0)},0):null}
function topViews(){var maxP=(D.posted||[]).filter(mine).reduce(function(a,p){return Math.max(a,+p.views||0)},0),w=D.growth&&D.growth.winner,winV=(w&&mine({brand:w.brand||'gs'}))?(+w.views||0):0;return Math.max(maxP,winV)||null}

function bestHasAds(){var w=D&&D.growth&&D.growth.winner;return !!(w&&mine({brand:w.brand||'gs'})&&/paid ads/i.test(w.why||'')&&(+w.views||0)>=(topViews()||0))}

function parseSydMinutes(str){
  if(!str)return null;
  var m=String(str).match(/T(\d{2}):(\d{2})/);if(m)return (+m[1])*60+(+m[2]);
  m=String(str).match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if(m){var h=+m[1],mi=+(m[2]||0),ap=m[3].toLowerCase();if(ap==='pm'&&h<12)h+=12;if(ap==='am'&&h===12)h=0;return h*60+mi}
  m=String(str).match(/\b(\d{1,2}):(\d{2})\b/);return m?(+m[1])*60+(+m[2]):null;
}
function classifySydWindow(mins){return (mins==null||!isFinite(mins))?'std':(mins>=1080&&mins<1260)?'dead':(mins>=1380||mins<60||(mins>=630&&mins<=780))?'viral':'std'}
function slotChipsFor(a){
  var out=[],syd=a&&a.scheduled_slots_syd;
  if(syd&&typeof syd==='object'){
    Object.keys(syd).forEach(function(k){
      var v=String(syd[k]||''),mins=parseSydMinutes(v),iso=v.match(/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)/);
      out.push({plat:pk(k),time:iso?t12(iso[2]):v,dayTime:iso?(dlabel(iso[1])+', '+t12(iso[2])+' SYD'):v,cls:classifySydWindow(mins),at:parseUpdated(v),raw:v});
    });
  }
  if(!out.length&&a&&a.clip_id){
    var pPlats=(a.platforms||[]).map(pk);
    (D.plan||[]).filter(function(r){return r&&r.clip_id===a.clip_id&&r.date&&r.time&&(!pPlats.length||pPlats.indexOf(pk(r.platform))>=0)})
      .forEach(function(r){out.push({plat:pk(r.platform),time:t12(r.time),dayTime:dlabel(r.date)+', '+t12(r.time)+' SYD',cls:classifySydWindow(parseSydMinutes(r.time)),at:sydWallToMs(r.date,r.time),raw:r.date+'T'+r.time})});
  }
  return out.sort(function(x,y){return (x.at||0)-(y.at||0)});
}
function slotSummary(chips){
  if(!chips.length)return {cls:'std',lbl:'No time set yet',allPast:false,somePast:false};
  var now=Date.now(),past=chips.filter(function(c){return isFinite(c.at)&&c.at<=now});
  if(chips.some(function(c){return c.cls==='dead'}))return {cls:'dead',lbl:'⚠ 6–9 PM SYD Dead Zone',allPast:past.length===chips.length,somePast:past.length>0};
  if(past.length===chips.length)return {cls:'std',lbl:'Scheduled time passed',allPast:true,somePast:true};
  if(past.length>0)return {cls:'std',lbl:'Some slots passed',allPast:false,somePast:true};
  var v=chips.filter(function(c){return c.cls==='viral'}).length;
  return {cls:v===chips.length?'viral':'std',lbl:v===chips.length?'✓ Good time window':v?v+' of '+chips.length+' in peak window':'Standard time',allPast:false,somePast:false};
}
function otherBookedNote(a){
  if(!a||!a.clip_id)return '';
  var pPlats=(a.platforms||[]).map(pk),others=(D.plan||[]).filter(function(r){return r&&r.clip_id===a.clip_id&&r.status==='booked'&&pPlats.indexOf(pk(r.platform))<0});
  return others.length?'Other platforms already booked: '+others.map(function(r){return (PA[pk(r.platform)]||r.platform)+' '+dlabel(r.date)+' '+t12(r.time)+(late(r)?' (passed)':'')}).join(' · '):'';
}
function dup(a){if(!a.clip_id)return '';var hit=(D.posted||[]).filter(function(p){return p.clip_id===a.clip_id&&p.brand===a.brand});return hit.length?hit.map(function(p){return dlabel(p.date)+' '+p.platforms.map(function(x){return PA[x]}).join('/')}).join(', '):''}
function qualTxt(a){var c=a.checks||{},w=+a.width,h=+a.height,rs=String(c.resolution||''),m=rs.match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);if(!(w&&h)&&m){w=+m[1];h=+m[2]}var b=resBadge(a);return (w&&h&&b)?'Sharp '+b+', '+(h>w?'vertical phone':w>h?'wide':'square'):rs}
function checks(a){
  var c=a.checks||{},d=dup(a),rows=[],q=qualTxt(a);
  if(q)rows.push('<span class="qc">✓ <em>Video</em> '+esc(q)+'</span>');
  if(c.stability)rows.push('<span class="qc">✓ <em>Steady</em> '+esc(safeText(c.stability))+'</span>');
  if(d)rows.push('<span class="qc warn">✕ <em>Already posted</em> '+esc(d)+'</span>');else if(c.double_up)rows.push('<span class="qc">✓ <em>Not a repeat</em></span>');
  return rows.length?'<div class="chk">'+rows.join('')+'</div>':'';
}
function captionsBlock(a,prefix){
  var caps=[],ps=(Array.isArray(a.posts)?a.posts:[]).filter(function(p){return p&&p.platform&&(p.caption||a.caption)});
  if(ps.length)ps.forEach(function(p){var k=pk(p.platform);caps.push({k:k,label:PN[k]||p.platform,when:p.when?whenTxt(p.when):'',text:p.caption||a.caption||''})});
  else if(a.captions&&typeof a.captions==='object')Object.keys(a.captions).forEach(function(k){if(a.captions[k])caps.push({k:pk(k),label:PN[pk(k)]||k,when:'',text:String(a.captions[k])})});
  if(!caps.length&&a.caption)caps.push({k:'all',label:'Caption',when:'',text:String(a.caption)});
  if(!caps.length)return '';
  var cid=prefix+'-'+esc(a.id);
  if(caps.length===1)return '<div class="cap-box"><div class="cap-head"><b>Caption to post</b></div><div class="cap-text">'+esc(caps[0].text)+'</div></div>';
  return '<div class="cap-box" data-capbox="'+cid+'"><div class="cap-head"><b>Captions ('+caps.length+' platforms)</b><div class="cap-tabs" role="tablist">'+
    caps.map(function(c,i){return '<button type="button" class="cap-tab'+(i===0?' on':'')+'" role="tab" aria-selected="'+(i===0?'true':'false')+'" data-captab="'+cid+'" data-capidx="'+i+'">'+esc(c.label)+'</button>'}).join('')+'</div></div>'+
    caps.map(function(c,i){return '<div class="cap-text" data-cappane="'+cid+'" data-capidx="'+i+'"'+(i===0?'':' hidden')+'>'+(c.when?'<div class="small muted" style="margin-bottom:4px">'+esc(c.when)+'</div>':'')+esc(c.text)+'</div>'}).join('')+'</div>';
}
function preflightDrawer(a){
  var chips=slotChipsFor(a),hasDead=chips.some(function(c){return c.cls==='dead'}),sum=slotSummary(chips),gateOk=a.gate_pass===true;
  var s=a.sound||{},hookTxt=s.mode==='music_only'?(esc(s.song||'Song')+' from '+mmss(s.start_s||0)):(s.mode==='real_sound_only'?'Real camera thunder':'Not confirmed yet'),c=a.checks||{};
  return '<details class="pf-drawer" data-pf="'+esc(a.id)+'"><summary class="pf-sum"><span class="pf-sum-left"><span>Checks &amp; time window</span><span class="pf-badge '+sum.cls+'">'+esc(sum.lbl)+'</span>'+(gateOk?'<span class="pf-badge viral">✓ Checks passed</span>':'<span class="pf-badge dead">Checks pending</span>')+'</span><i class="pf-chev" aria-hidden="true"></i></summary><div class="pf-body">'+
    (hasDead?'<div class="pf-warn-box">⚠ Warning: a scheduled slot falls inside the 6:00 PM–9:00 PM SYD low-reach window. Hold or move it before approving.</div>':'')+
    '<div class="pf-grid"><div class="pf-kv"><b>Quality check</b><span class="'+(gateOk?'ok':'bad')+'">'+(gateOk?'Passed (video, sound &amp; framing)':'Not passed yet')+'</span></div>'+
    '<div class="pf-kv"><b>AI disclosure</b><span class="'+(a.ai?'warn':'ok')+'">'+(a.ai?'AI label ON (required)':'No AI (real camera footage)')+'</span></div>'+
    '<div class="pf-kv"><b>Sound</b><span>'+hookTxt+'</span></div>'+(c.double_up?'<div class="pf-kv"><b>Repeat check</b><span class="ok">'+esc(safeText(c.double_up))+'</span></div>':'')+'</div>'+
    (chips.length?'<div class="pf-slots-list">'+chips.map(function(x){return '<span class="pf-slot '+x.cls+'">'+esc((PA[x.plat]||x.plat).toUpperCase())+' '+esc(x.dayTime)+'</span>'}).join('')+'</div>':'')+
    '<p class="pf-rule-foot">Best windows (SYD): <b>11:00 pm–1:00 am</b> &amp; <b>10:30 am–1:00 pm</b>. Avoid: <b>6:00 pm–9:00 pm</b>.</p></div></details>';
}
function packChecksState(){return S('packchk',{})}
function phonePackCard(a){
  var st=packChecksState()[a.id]||{},s=a.sound||{};
  var snd=s.mode==='music_only'?'Music only'+(s.song?': '+s.song+' from '+mmss(s.start_s):'')+'. Attach the track in TikTok Drafts':s.mode==='real_sound_only'?'Real camera thunder intact (no music added)':'Check sound before posting';
  var items=[['cap','Caption & hashtags copied'],['snd',snd],['ai',a.ai?'AI-generated content toggle ON':'AI toggle OFF (real storm footage)'],['win','Post time outside 6–9 pm SYD']];
  var doneN=items.filter(function(x){return !!st[x[0]]}).length;
  return '<details class="pack-card" data-pack="'+esc(a.id)+'"><summary class="pack-sum"><span class="pf-sum-left"><span>Phone posting kit · TikTok &amp; X</span><span class="pf-badge '+(doneN===items.length?'viral':'std')+'">'+doneN+'/'+items.length+' ready</span></span><i class="pf-chev" aria-hidden="true"></i></summary><div class="pack-body">'+
    '<div class="pack-acts"><button type="button" class="pack-btn primary" data-pack-copy="tiktok" data-clip-id="'+esc(a.id)+'">Copy TikTok Caption</button><button type="button" class="pack-btn primary" data-pack-copy="x" data-clip-id="'+esc(a.id)+'">Copy X Caption</button><a class="pack-btn" href="https://www.tiktok.com/upload" target="_blank" rel="noopener noreferrer">TikTok Drafts ↗</a><a class="pack-btn" href="https://x.com/compose/post" target="_blank" rel="noopener noreferrer">X Composer ↗</a></div>'+
    '<div class="pack-checks">'+items.map(function(x){var ck=!!st[x[0]];return '<label class="pack-check'+(ck?' done':'')+'"><input type="checkbox" data-pchk-clip="'+esc(a.id)+'" data-pchk-key="'+x[0]+'"'+(ck?' checked':'')+'><span>'+esc(x[1])+'</span></label>'}).join('')+'</div></div></details>';
}

/* ---------- UNIFIED CLIP REVIEW CARD (ZERO VIDEO OVERLAYS) ---------- */
/* drawn speaker, same line style as the other icons (was a coloured emoji) */
function sndIcon(off){return '<svg class="snd-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18.5v-13L7.6 9.5z"/>'+(off?'<path d="M16 9.5l5 5M21 9.5l-5 5"/>':'<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11"/>')+'</svg>'+(off?'Muted':'Sound')}
function clipReviewCard(a,opts){
  opts=opts||{};
  var prefix=opts.prefix||'aq',rb=resBadge(a),still=a.kind==='still'||!a.video_url,sl=soundLine(a);
  var chips=slotChipsFor(a),sum=slotSummary(chips),otherBk=otherBookedNote(a),vidId='vid-'+prefix+'-'+esc(a.id);
  var slotText=chips.length?chips.map(function(c){return (PN[c.plat]||c.plat)+': '+c.dayTime}).join(' · '):(a.slot?safeText(a.slot):'Day and time not set yet');
  var appDisabled=!canApprove(a.id),binDisabled=!canBin(a.id);
  return '<article class="card aq" id="c-'+prefix+'-'+esc(a.id)+'" data-aq-card="'+esc(a.id)+'">'+
    '<div class="media"><div '+vFrameAttrs(a)+'>'+(still?thumb(pic(a),'',a.title,true):'<video id="'+vidId+'" src="'+esc(a.video_url)+'" poster="'+esc(pic(a))+'" playsinline preload="none"></video>')+'</div></div>'+
    (still?'':'<div class="vprog"><i id="vp-'+prefix+'-'+esc(a.id)+'"></i></div><div class="vbar-row"><button type="button" class="play-btn" data-play-inline="'+vidId+'">▶ Play with sound</button><button type="button" class="snd-btn on" data-mute-inline="'+vidId+'" aria-label="Toggle sound">'+sndIcon(false)+'</button><button type="button" class="fs-btn" data-play-url="'+esc(a.video_url)+'" data-poster="'+esc(pic(a))+'">⛶ Full Screen</button></div>')+
    '<h2>'+esc(a.title)+'</h2>'+
      '<div class="decide-bar" role="group" aria-label="Decide on '+esc(a.title)+'"><div class="decide-main">'+
        '<button type="button" class="btn okbtn'+(appDisabled?' is-disabled':'')+'" data-ok="'+esc(a.id)+'"'+(appDisabled?' aria-disabled="true" title="Scheduled time has passed"':'')+'>'+(appDisabled?'Time passed':'✓ Approve')+'</button>'+
        '<button type="button" class="btn holdbtn" data-hold="'+esc(a.id)+'">Hold</button></div>'+
        '<div class="bin-zone"><button type="button" class="bin-trigger'+(binDisabled?' is-disabled':'')+'" data-bin-open="'+prefix+'-'+esc(a.id)+'"'+(binDisabled?' aria-disabled="true" title="Scheduled time has passed"':'')+' aria-expanded="false">Bin clip…</button>'+
          '<div class="bin-confirm" id="bc-'+prefix+'-'+esc(a.id)+'" hidden><p>'+(binDisabled?'Scheduled time has passed — this clip cannot be binned.':'Bin this clip permanently? It will not be posted.')+'</p>'+
            (binDisabled?'':'<input class="note" id="n-'+prefix+'-'+esc(a.id)+'" placeholder="Reason (3 words recommended)">')+
            '<div class="bin-confirm-acts"><button type="button" class="btn ghost" data-bin-cancel="'+prefix+'-'+esc(a.id)+'">Cancel</button><button type="button" class="btn danger-solid'+(binDisabled?' is-disabled':'')+'" data-bin-confirm="'+esc(a.id)+'" data-bin-key="'+prefix+'-'+esc(a.id)+'"'+(binDisabled?' aria-disabled="true" title="Scheduled time has passed"':'')+'>'+(binDisabled?'Time passed':'Confirm Bin')+'</button></div></div></div></div>'+
    '<div class="body">'+
      '<div class="slot-box'+(sum.allPast?' is-past':'')+'"><div class="sb-top"><span class="sb-lbl">'+(sum.allPast?'⚠ Scheduled time has passed':'Scheduled for')+'</span>'+plats(a.platforms)+'</div><div>'+esc(slotText)+'</div>'+(sum.allPast?'<div class="sb-note">This time has already passed. Refresh with a future time before approving.</div>':'')+(otherBk?'<div class="sb-note">'+esc(otherBk)+'</div>':'')+'</div>'+
      '<div class="pills-row">'+bpill(a.brand)+'<span class="pill pass">✓ Checks passed</span>'+(a.ai?'<span class="pill ai">AI label on</span>':'<span class="pill noai">Real footage</span>')+(rb?'<span class="res">'+rb+'</span>':'')+'<span class="pill dur">'+(still?'Picture':(a.seconds||'')+' s')+'</span>'+newPill(a.id)+'</div>'+
      (a.note_from_ryan?'<div class="yousaid">'+esc(clean(a.note_from_ryan))+'</div>':'')+(sl?'<div class="snd">'+esc(sl)+'</div>':'')+
      captionsBlock(a,prefix)+checks(a)+(opts.compact?'':preflightDrawer(a)+phonePackCard(a))+
    '</div></article>';
}

function wireClipCards(){
  fitLoadedVideos();
  view.querySelectorAll('[data-play-inline]').forEach(function(btn){
    btn.onclick=function(){
      var vid=$(btn.getAttribute('data-play-inline'));if(!vid)return;
      var card=btn.closest('.card.aq'),mb=card?card.querySelector('[data-mute-inline="'+vid.id+'"]'):null;
      if(vid.paused){
        view.querySelectorAll('video').forEach(function(ov){if(ov!==vid)try{ov.pause()}catch(e){}});
        vid.muted=false;if(mb){mb.innerHTML=sndIcon(false);mb.classList.add('on')}
        var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){toast('Tap again to play video')});
      }else vid.pause();
    };
  });
  view.querySelectorAll('video[id^="vid-"]').forEach(function(vid){
    var key=vid.id.replace(/^vid-/,''),pb=view.querySelector('[data-play-inline="'+vid.id+'"]'),bar=$('vp-'+key);
    vid.addEventListener('play',function(){if(pb)pb.textContent='⏸ Pause'});
    vid.addEventListener('pause',function(){if(pb)pb.textContent='▶ Play with sound'});
    vid.addEventListener('ended',function(){if(pb)pb.textContent='▶ Replay with sound'});
    vid.addEventListener('timeupdate',function(){if(bar&&vid.duration)bar.style.width=(vid.currentTime/vid.duration*100)+'%'});
  });
  view.querySelectorAll('[data-mute-inline]').forEach(function(mb){
    mb.onclick=function(){var vid=$(mb.getAttribute('data-mute-inline'));if(!vid)return;vid.muted=!vid.muted;mb.innerHTML=sndIcon(vid.muted);mb.classList.toggle('on',!vid.muted);toast(vid.muted?'Sound muted':'Sound on')};
  });
  view.querySelectorAll('[data-captab]').forEach(function(tb){
    tb.onclick=function(){
      var cid=tb.getAttribute('data-captab'),idx=tb.getAttribute('data-capidx');
      view.querySelectorAll('[data-captab="'+cid+'"]').forEach(function(b){var on=b.getAttribute('data-capidx')===idx;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false')});
      view.querySelectorAll('[data-cappane="'+cid+'"]').forEach(function(p){p.hidden=p.getAttribute('data-capidx')!==idx});
    };
  });
  view.querySelectorAll('[data-ok]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-ok');
      if(!canApprove(id)){toast('Cannot approve — past, posted, binned, or not in queue');return}
      if(!D.write_url){clearLocalGuard(id);setOfflineDec(id,{ok:true,hold:false,ryan_approved:true,note:'',at:new Date().toISOString()});setHold(id,false);toast('Approved on this phone');render();return}
      sendTap({kind:'approve',id:id,note:''});
    };
  });
  view.querySelectorAll('[data-hold]').forEach(function(b){
    b.onclick=function(){setHold(b.getAttribute('data-hold'),true);toast('Held on this phone — nothing will post');render()};
  });
  view.querySelectorAll('[data-bin-open]').forEach(function(b){
    b.onclick=function(){var key=b.getAttribute('data-bin-open'),box=$('bc-'+key);if(!box)return;var open=box.hidden;box.hidden=!open;b.setAttribute('aria-expanded',open?'true':'false');if(open){var inp=$('n-'+key);if(inp)inp.focus()}};
  });
  view.querySelectorAll('[data-bin-cancel]').forEach(function(b){
    b.onclick=function(){var key=b.getAttribute('data-bin-cancel'),box=$('bc-'+key),trig=view.querySelector('[data-bin-open="'+key+'"]');if(box)box.hidden=true;if(trig)trig.setAttribute('aria-expanded','false')};
  });
  view.querySelectorAll('[data-bin-confirm]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-bin-confirm'),key=b.getAttribute('data-bin-key'),nt=$('n-'+key);
      if(!canBin(id)){toast('Cannot bin — past, posted, or archived');return}
      var note=nt?nt.value.trim():'';
      if(!D.write_url){setLocalGuard(id,'bin',note);setOfflineDec(id,{ok:false,hold:false,ryan_approved:false,note:note,at:new Date().toISOString()});setHold(id,false);toast('Binned on this phone');render();return}
      sendTap({kind:'bin',id:id,note:note});
    };
  });
  view.querySelectorAll('[data-pack-copy]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-clip-id'),plat=b.getAttribute('data-pack-copy'),a=getClipById(id);if(!a)return;
      copyTxt((a.captions&&a.captions[plat])||a.caption||a.title||'',(plat==='x'?'X caption':'TikTok caption')+' copied');
      var st=packChecksState();st[id]=st[id]||{};st[id].cap=true;W('packchk',st);
      var cb=view.querySelector('input[data-pchk-clip="'+id+'"][data-pchk-key="cap"]');if(cb){cb.checked=true;cb.closest('.pack-check').classList.add('done')}
    };
  });
  view.querySelectorAll('[data-pchk-clip]').forEach(function(cb){
    cb.onchange=function(){
      var id=cb.getAttribute('data-pchk-clip'),k=cb.getAttribute('data-pchk-key'),st=packChecksState();st[id]=st[id]||{};st[id][k]=!!cb.checked;W('packchk',st);
      cb.closest('.pack-check').classList.toggle('done',!!cb.checked);
      var card=cb.closest('.pack-card');
      if(card){var all=card.querySelectorAll('[data-pchk-clip]'),dn=0;all.forEach(function(x){if(x.checked)dn++});var badge=card.querySelector('.pack-sum .pf-badge');if(badge){badge.textContent=dn+'/'+all.length+' ready';badge.className='pf-badge '+(dn===all.length?'viral':'std')}}
    };
  });
}

/* ---------- SHARED BLOCKS ---------- */
var ALERTS=S('alerts_cache',[]);
function bannerOn(){var b=S('banner',null);if(!b||S('banner_off','')===b.id||cur()!=='today')return null;var ms=parseUpdated(b.at||'');return (isFinite(ms)&&(Date.now()-ms>864e5||sydParts(ms).date<today()))?null:b}
function refreshNew(){var c=document.querySelector('.card.wnew');if(!c||cur()!=='today')return;var sec=c.previousElementSibling,t=document.createElement('div');t.innerHTML=whatsNew();if(sec&&sec.classList.contains('sec'))sec.remove();c.replaceWith.apply(c,Array.prototype.slice.call(t.childNodes))}
function whatsNew(){
  var bn=bannerOn(),l=(Array.isArray(ALERTS)?ALERTS:[]).filter(function(a){return a&&a.title&&!(bn&&String(a.id)===String(bn.id))}).slice(0,5);
  return '<div class="sec"><span class="stitle">What\'s new</span>'+(l.length?'<small>latest '+l.length+'</small>':'')+'</div><div class="card wnew"><div class="body">'+
    (l.map(function(a){var tt=safeText(a.title),sh=a.short?safeText(a.short):'';if(sh===tt)sh='';return '<div class="li"><div class="tm wd">'+esc(dshort(a.at))+'</div><div class="grow"><h3>'+esc(tt)+'</h3>'+(sh?'<div class="small muted">'+esc(sh)+'</div>':'')+'</div></div>'}).join('')||'<div class="empty">Nothing new yet.</div>')+'</div></div>';
}
function platChips(){
  var by=weekByPlat(),nb=brandsIn().length||1;
  return '<span class="pchips">'+PL.map(function(p){var c=by[p]||0,t=target(p)*nb;return '<span class="pchip"><b>'+PA[p]+'</b> '+c+'/'+t+'</span>'}).join('')+'</span>';
}
function pillars(up){
  var reels=up.filter(function(s){return (s.platforms||[]).some(function(p){return p!=='x'})}).length;
  var ai=(D.ai_videos||[]).filter(mine).length,songs=songCount();
  return '<div class="pil"><button type="button" data-go="calendar"><span class="k">Posts</span><b>'+up.length+' coming up</b><span class="s">'+(up.length-reels)+' on X · '+reels+' on other apps</span></button>'+
    '<button type="button" data-go="library"><span class="k">Music &amp; AI</span><b>'+ai+' AI video'+(ai===1?'':'s')+'</b><span class="s">'+(songs?plural(songs,'song'):'Song list not available here')+'</span></button></div>';
}
function isPhoneHome(){return typeof window!=='undefined'&&window.innerWidth<700}
/* Proof a post went out: one chip per app that has its real https link on record, the rest on one plain line */
function proofChips(p){
  var L=p.links||{},has=[],no=[];
  (p.platforms||[]).forEach(function(x){(/^https:\/\//i.test(L[x]||'')?has:no).push(x)});
  function nm(x){return esc(PN[x]||x)}
  var bad=(p.words_missing||[]).filter(function(x){return (p.platforms||[]).indexOf(x)>-1});
  return (has.length?'<div class="proof">'+has.map(function(x){return '<a href="'+esc(L[x])+'" target="_blank" rel="noopener noreferrer">✓ '+nm(x)+' ↗</a>'}).join('')+'</div>':'')+
    (no.length?'<div class="prf-no">'+(has.length?'Also on ':'On ')+no.map(nm).join(', ')+' · no link saved</div>':'')+
    (bad.length?'<div class="prf-bad">Went out with no words on '+bad.map(nm).join(' and ')+'</div>':'');
}
function justPosted(){
  var l=((D&&D.posted)||[]).filter(mine).slice().sort(function(a,b){return (b.date+(b.time||'')).localeCompare(a.date+(a.time||''))}).slice(0,3);
  return '<section class="jp"><div class="sec"><span class="stitle">Just posted</span><button type="button" class="linkbtn" data-jump="calendar|Posted log">Full log →</button></div><div class="card"><div class="body">'+
    (l.map(function(p){return '<div class="li">'+(p.cover?thumb(p.cover,'th',p.title):'')+'<div class="grow"><div class="bl">'+bpill(p.brand)+'<span class="small muted">'+esc((p.date===today()?'Today':dlabel(p.date))+(p.time?', '+t12(p.time):''))+'</span></div><h3 style="margin:5px 0">'+esc(p.title)+'</h3><div class="small">'+(+p.views>0?'<b>'+n(p.views)+'</b> views':'Views not read yet')+'</div>'+proofChips(p)+'</div></div>'}).join('')||'<div class="empty">Nothing posted yet.</div>')+'</div></div></section>';
}
function beingMade(){
  var l=((D&&D.making)||[]).filter(function(m){return m&&m.title&&mine(m)});
  return l.length?'<div class="sec"><span class="stitle">Being made</span><small>nothing for you to do</small></div><div class="card"><div class="body">'+l.map(function(m){return '<div class="li"><div class="grow"><div class="bl">'+bpill(m.brand)+'<span class="stt muted">'+esc(safeText(m.stage||'Being made'))+'</span></div><h3 style="margin:5px 0 0">'+esc(safeText(m.title))+'</h3></div></div>'}).join('')+'</div></div>':'';
}
function weekBand(){
  var bk=bookedAhead(),td=today(),ds=[];for(var i=0;i<7;i++)ds.push(addDays(td,i));
  var wk=bk.filter(function(r){return r.date<=addDays(td,6)});
  var inner='<section class="wkb"><h2>'+(wk.length?plural(wk.length,'post')+' booked, next 7 days':'Nothing booked for the next 7 days')+'</h2><div class="dcs">'+
    ds.map(function(d){
      var r=wk.filter(function(x){return x.date===d});
      return '<div class="dc'+(r.length?'':' nil')+'"><div class="dh"><b>'+(d===td?'Today':esc(dow(d)))+'</b><span>'+(+d.slice(8))+' '+MON[+d.slice(5,7)-1]+'</span></div>'+
        (r.length?r.map(function(x){
          var c=clipFor(x),ca=c||clipAnyFor(x),t='<span><b>'+esc(t12(x.time)+' SYD · '+platName(x))+'</b><em>'+esc(x.title)+'</em></span>';
          if(c&&pic(c))return '<button type="button" class="dr" data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"><img src="'+esc(pic(c))+'" alt="" loading="lazy" decoding="async">'+t+'</button>';
          if(ca&&pic(ca))return '<div class="dr"><img src="'+esc(pic(ca))+'" alt="" loading="lazy" decoding="async">'+t+'</div>';
          return '<div class="dr"><i class="noimg">'+esc(PA[pk(x.platform)]||'')+'</i>'+t+'</div>';
        }).join(''):'<p class="small muted">Nothing booked</p>')+'</div>';
    }).join('')+'</div><button type="button" class="wall" data-go="calendar">'+(bk.length?'See all '+bk.length+' in Calendar':'Open Calendar')+'</button></section>';
  return '<details class="mob-drawer mob-week" data-mob-drawer'+(isPhoneHome()?'':' open')+'><summary class="mob-sum"><span class="ms-main"><b>Next 7 days</b><small>'+esc(wk.length?'Next: '+when(wk[0])+' · '+platName(wk[0]):'Open Calendar for the 30-day plan')+'</small></span><span class="ms-badge">'+wk.length+' booked</span><i class="ms-chev" aria-hidden="true"></i></summary><div class="mob-body">'+inner+'</div></details>';
}
function taskCard(t){
  var k=t.button||(t.open?'open':t.save_url?'save':t.caption?'copy':'done'),tt=safeText(t.title),wh=safeText(t.why);if(wh===tt)wh='';
  var btn=k==='open'?'<a class="btn brass" href="'+esc(t.open)+'">Open '+esc(t.open_label||'link')+'</a>':k==='save'?'<a class="btn brass" href="'+esc(t.save_url)+'">Save video</a>':k==='copy'?'<button type="button" class="btn brass" data-copy="'+esc(t.caption)+'">Copy caption</button>':'<button type="button" class="btn brass" data-done="'+esc(t.id)+'">Mark done</button>';
  var tick=k!=='done'?'<button type="button" class="tick44" data-done="'+esc(t.id)+'" aria-label="Mark as done">✓<span>Done</span></button>':'';
  return '<div class="card task" id="t-'+esc(t.id)+'"><div class="body"><div class="tmeta">'+bpill(t.brand)+'<span class="mins">⏱ '+(t.minutes||5)+' min</span>'+newPill(t.id)+(t.priority==='high'?'<span class="hp">Top job</span>':'')+'</div><h2>'+esc(tt)+'</h2>'+(wh?'<div class="muted small">'+esc(wh)+'</div>':'')+(t.cover&&k==='save'?thumb(t.cover,'tcov',t.title):'')+'<div class="acts">'+btn+tick+'</div></div></div>';
}
function stageBigClean(){
  var bk=bookedAhead(),first=bk[0],r=bk.filter(clipAnyFor)[0],c=(r&&clipAnyFor(r))||(D.clips||[]).filter(function(x){return mine(x)&&isLibraryPlayable(x)})[0]||(D.clips||[]).filter(function(x){return mine(x)&&isSmallPreview(x)})[0];
  if(!c)return '';
  var skippedEarlier=!!(first&&r&&r!==first),smallP=isSmallPreview(c);
  var mediaHtml=smallP
    ?'<div class="vstage"><div '+vFrameAttrs(c)+'>'+thumb(pic(c),'',c.title,true)+'</div></div>'
    :'<div class="vstage"><div '+vFrameAttrs(c)+'><video id="vid-next-0" src="'+esc(c.video_url)+'" poster="'+esc(pic(c))+'" playsinline preload="none"></video></div></div>'+
     '<div class="vbar-row"><button type="button" class="play-btn" data-play-inline="vid-next-0">▶ Play with sound</button><button type="button" class="fs-btn" data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'">⛶ Full Screen</button></div>';
  return '<div class="nextup-clean"><div class="nt"><span>'+(r?(skippedEarlier?'Next booked clip with cover':'Next booked clip'):'From your library')+'</span>'+(r?'<i>'+esc(platName(r))+'</i>':'')+'</div>'+
    mediaHtml+
    '<div class="ncap"><strong>'+esc(r?when(r):'Latest clip')+'</strong><b>'+esc(c.title)+'</b><span class="subline">'+esc((r?platName(r)+' · ':'')+brand(c.brand).name)+'</span>'+
    (smallP?'<span class="small-prev-note" style="margin-top:8px">'+esc(c.preview_note||'Small preview (540×960) — cover shown until HD remake')+'</span>':'')+
    (skippedEarlier?'<span class="subline muted">Earlier post ('+esc(when(first)+' · '+first.title)+') has no preview stored.</span>':'')+'</div></div>';
}
function kpi(wq){
  var wp=weekPosts(),v=weekViews(),bp=topViews(),bkN=bookedAhead().length,needN=realNeedsCheckQ().filter(mine).length,capN=captionWaitQ().filter(mine).length;
  var midVal=v!=null?n(v):(bp?n(bp):bkN),midLbl=v!=null?'views on this week\'s posts':(bp?'best post views':'booked ahead');
  var qSub='to approve'+(needN?' · '+needN+' check':'')+(capN?' · '+capN+' caption OK':'');
  return '<div class="mini"><div><b>'+wp.length+'</b><span>posted this week</span></div><div><b>'+midVal+'</b><span>'+midLbl+'</span></div><div class="'+(wq||needN||capN?'amber':'')+'"><b>'+wq+'</b><span>'+esc(qSub)+'</span></div></div>';
}
function cadence(){
  var by=weekByPlat(),nb=brandsIn().length||1;
  return PL.map(function(p){var c=by[p]||0,t=target(p)*nb;return '<div class="bar"><span>'+PN[p]+'</span><span class="tr'+(c<t?' lo':'')+'"><i style="width:'+Math.min(100,c/t*100)+'%"></i></span><b>'+c+' of '+t+'</b></div>'}).join('')+
    '<div class="small muted" style="margin-top:8px">'+plural(PL.reduce(function(a,p){return a+(by[p]||0)},0),'post')+' from '+plural(weekPosts().length,'clip')+' this week (Mon–Sun).</div>';
}
function item(s){
  var st=s.status==='failed'?'<span class="stt bad">Failed</span>':(s.status==='approved'||s.status==='booked')&&late(s)?'<span class="stt nc">Not confirmed</span>':s.status==='posted'?'<span class="stt tick">Posted ✓</span>':s.status==='held'?'<span class="stt" style="color:var(--mid)">Held</span>':s.status==='approved'?'<span class="stt tick">Approved (not posted yet)</span>':s.status==='booked'?'<span class="stt tick">Booked</span>':'<span class="stt muted">Plan only</span>';
  return '<div class="li"><div class="tm">'+(s.date===today()?esc(t12(s.time)):esc(dow(s.date))+'<br>'+esc(t12(s.time)))+'</div>'+(s.cover?thumb(s.cover,'th',s.title):'')+'<div class="grow"><div class="bl">'+bpill(s.brand)+st+'</div><h3 style="margin:5px 0">'+esc(s.title)+'</h3>'+plats(s.platforms)+'</div></div>';
}

/* ---------- TODAY TAB ---------- */
function srvDoneTodayCount(){
  var td0=today(),d=dec(),c=0;
  if(D&&D.write_url&&(!SRV.loaded||SRV.offlineCopy))return 0;
  Object.keys(d).forEach(function(id){if(d[id].hold||d[id].pendingCheck||isArchivedOrPosted(id))return;var a=getClipById(id);if(a&&!mine(a))return;var ms=parseIsoMs(d[id].at||SRV.receivedAt);if(isFinite(ms)&&sydParts(ms).date===td0)c++});
  return c;
}
function doors(w){
  var td=today(),bk=bookedAhead(),mx=1,ct=[];for(var i=0;i<7;i++){var d=addDays(td,i),k=bk.filter(function(r){return r.date===d}).length;mx=Math.max(mx,k);ct.push([dow(d).slice(0,2),k])}
  var th=[];((D&&D.clips)||[]).filter(function(x){return mine(x)&&isLibraryVisible(x)}).forEach(function(c){if(th.length<4&&pic(c))th.push(pic(c))});
  var hdN=((D&&D.clips)||[]).filter(function(x){return mine(x)&&isLibraryPlayable(x)}).length,visN=((D&&D.clips)||[]).filter(function(x){return mine(x)&&isLibraryVisible(x)}).length;
  var bp=topViews(),postN=((D&&D.posted)||[]).filter(mine).length,needN=realNeedsCheckQ().filter(mine).length,capN=captionWaitQ().filter(mine).length,chkN=needN+capN;
  var appDesc=w?'Watch full screen, then approve or bin.':(capN&&needN)?(capN+' caption OK · '+needN+' needs a check.'):capN?plural(capN,'clip')+' waiting on caption OK.':needN?plural(needN,'clip')+' needs a check.':'Nothing waiting right now.';
  function dr(go,top,t,p){return '<button type="button" class="door" data-go="'+go+'"><div class="dtp">'+top+'</div><h3><svg viewBox="0 0 24 24" aria-hidden="true">'+ICON[go]+'</svg>'+t+'</h3><p>'+p+'</p></button>'}
  return '<section class="doors"><h2>Jump to</h2><div class="drs">'+
    dr('approve','<div class="two"><span><b>'+(w||chkN)+'</b>'+(w?'ready to approve':chkN?'waiting before booking':'ready to approve')+'</span></div>','Approve',appDesc)+
    dr('calendar','<div class="bars">'+ct.map(function(c){return '<i style="--h:'+Math.round(c[1]/mx*100)+'%"><b>'+(c[1]||'')+'</b><u></u><s>'+c[0]+'</s></i>'}).join('')+'</div>','Calendar',bk.length+' booked + 30-day plan.')+
    dr('library',th.length?'<div class="ths">'+th.map(function(x){return '<img src="'+esc(x)+'" alt="">'}).join('')+'</div>':'<div class="two"><span><b>'+visN+'</b>clips</span></div>','Library',plural(visN,'clip')+(visN>hdN?' ('+hdN+' HD)':'')+(songCount()?' · '+plural(songCount(),'song'):'')+'.')+
    dr('stats','<div class="two sand"><span><b>'+(bp?n(bp):postN)+'</b>'+(bp?'views on best post'+(bestHasAds()?', part paid ads':''):'posts logged')+'</span></div>','Growth','What is working &amp; best times.')+
  '</div></section>';
}
function vToday(){
  var disp=decideDisplay(),tasks=openTasks().filter(mine),wq=readyNow().filter(mine),pastW=waiting().filter(function(a){return mine(a)&&isPastClip(a)}),chkW=needsCheckQ().filter(mine),needW=realNeedsCheckQ().filter(mine),capW=captionWaitQ().filter(mine);
  var td=today(),bk=bookedAhead(),b0=bk[0],lates=lateOnes(),fi=feedInfo(),doneN=srvDoneTodayCount(),tot=doneN+tasks.length+wq.length,pct=tot?Math.round(doneN/tot*100):100;
  var nowTitle=wq.length?plural(wq.length,'clip')+' waiting for your OK':tasks.length?plural(tasks.length,'job')+' in Do this now':(capW.length&&needW.length)?(capW.length+' caption OK · '+needW.length+' needs a check'):capW.length?(capW.length===1?'1 clip waiting on caption word OK':capW.length+' clips waiting on caption OK'):needW.length?(needW.length===1?'1 waiting clip needs a check':needW.length+' waiting clips need a check'):pastW.length?plural(pastW.length,'clip')+' needs a new time':lates.length?plural(lates.length,'post')+' not confirmed':'All clear — nothing waiting';
  var nowSub=wq.length?'Play with sound, check the caption, then Approve, Hold, or Bin below.':tasks.length?'Tap Do this now below to check off finished jobs.':(capW.length&&needW.length)?'Open Approve to see the caption word question and the clip still being checked.':capW.length?'Video passed and approved in chat — waiting only on one caption word.':needW.length?'Preview and Approve unlock once checks pass. Open Approve to view details.':pastW.length?'Scheduled time already passed — refresh feed for a new slot.':'New clips appear here once checks pass.';
  var nclHtml=lates.length?'<details class="ncl-box"'+(isPhoneHome()?'':' open')+'><summary class="ncl-sum"><span>'+plural(lates.length,'past post')+' not confirmed as posted</span><em>Tap to inspect</em></summary><div class="ncl-body"><div class="ncl-head"><strong>Not confirmed yet</strong><button type="button" data-go="calendar" data-late="'+esc(lates[lates.length-1].date)+'">Open Calendar →</button></div><p class="ncl-why">Their scheduled time passed before the last feed update. Refresh or check the platform directly.</p><ul class="ncl-list">'+lates.slice(0,4).map(function(s){var pt=(s.platforms||[]).map(function(x){return PN[x]||x}).join(', ');return '<li><span>'+esc(dlabel(s.date)+' '+t12(s.time)+' SYD')+'</span>'+esc(s.title)+(pt?' · '+esc(pt):'')+'</li>'}).join('')+'</ul></div></details>':'';
  var idle=nowTitle.indexOf('All clear')===0;
  var nowAttr=(!wq.length&&tasks.length)?'data-jump="today|Do this now"':'data-go="'+(wq.length||pastW.length||chkW.length?'approve':'calendar')+'"';

  var h=disp.bannerHtml+'<div class="today-grid"><section class="hero lift"><div class="hb">'+
    '<div class="dk"><div class="dk-main"><div class="ring" style="--p:'+pct+'" aria-label="'+(tot?doneN+' of '+tot+' done today':'All clear today')+'"><div>'+(tot?'<b>'+doneN+'/'+tot+'</b>':'<b>✓</b>')+'</div></div><div><b class="st">'+(tot?doneN+' of '+tot+' done today':'Today')+'</b><div class="sub">'+esc(dlabel(td,true))+'</div></div></div><div class="syn'+(OFF?' off':fi.kind!=='ok'?' '+fi.kind:'')+'"><i></i>'+(OFF?'Offline · saved copy':esc(fi.pill))+'</div></div>'+
    disp.feedWarnHtml+
    '<h1>'+(wq.length?esc(plural(wq.length,'clip'))+' <em>ready for your OK</em>':tasks.length?esc(plural(tasks.length,'job'))+' <em>to do now</em>':(capW.length&&needW.length)?esc(plural(chkW.length,'clip'))+' <em>waiting before booking</em>':capW.length?'1 clip <em>waits on caption OK</em>':needW.length?(needW.length===1?'1 clip <em>needs a check</em>':needW.length+' clips <em>need a check</em>'):idle?'Nothing waiting <em>for you</em>':'Queue <em>clear</em>')+'</h1>'+
    nclHtml+'<div class="nn-block">'+
      (idle?'':'<button type="button" class="nn-row now" '+nowAttr+'><span class="nn-tag"><i class="nn-dot"></i>NOW</span><span class="nn-text"><strong>'+esc(nowTitle)+'</strong><small>'+esc(nowSub)+'</small></span><span class="nn-arr">→</span></button>')+
      '<button type="button" class="nn-row is-next" data-go="calendar"><span class="nn-tag">NEXT</span><span class="nn-text"><strong>'+esc(b0?b0.title:'Nothing booked ahead')+'</strong><small>'+esc(b0?when(b0)+' · '+platName(b0)+' · '+brand(b0.brand).name:'Open Calendar to check the 30-day plan.')+'</small></span><span class="nn-arr">→</span></button>'+
    '</div>'+kpi(wq.length)+'</div></section>';

  h+='<div class="deckwrap">'+(wq.length?'<div class="sec" style="margin-top:0"><span class="stitle">Ready to decide</span><small>1 of '+wq.length+'</small></div>'+clipReviewCard(wq[0],{prefix:'home',compact:true})+(wq.length>1?'<button type="button" class="more" data-go="approve">See all '+wq.length+' clips in Approve →</button>':''):stageBigClean())+'</div></div>';
  h+=justPosted()+beingMade()+doors(wq.length)+weekBand();

  var up=(D.schedule||[]).filter(function(s){return s&&mine(s)&&!late(s)}).sort(function(a,b){return (a.date+(a.time||'')).localeCompare(b.date+(b.time||''))});
  var bestPosted=(D.posted||[]).filter(function(p){return mine(p)&&+p.views>0}).sort(function(a,b){return (+b.views||0)-(+a.views||0)})[0]||null;
  var gw=(D.growth&&D.growth.winner&&D.growth.winner.title&&mine({brand:D.growth.winner.brand||'gs'}))?D.growth.winner:null;
  var best=(gw&&(!bestPosted||(+gw.views||0)>=(+bestPosted.views||0)))?gw:bestPosted;
  var tips=(D.tips||[]).filter(function(t){return t&&(filt==='all'||t.brand==='all'||t.brand===filt)});
  var mob=isPhoneHome(),wkTot=PL.reduce(function(a,p){return a+(weekByPlat()[p]||0)},0);
  var secSum=(tasks.length?plural(tasks.length,'job')+' open · ':'0 jobs · ')+up.length+' upcoming'+(tips.length?' · '+plural(tips.length,'tip'):'');
  h+='<div class="two-col home-lower"><div class="hl-col">'+
    '<details class="mob-drawer" data-mob-drawer'+(mob?'':' open')+'><summary class="mob-sum ms-stack"><div class="ms-top"><span class="ms-main"><b>Platforms this week</b></span><span class="ms-badge">'+plural(wkTot,'post')+'</span><i class="ms-chev" aria-hidden="true"></i></div>'+platChips()+'</summary><div class="mob-body"><div class="sec"><span class="stitle">Platforms this week</span><small>Mon–Sun</small></div><div class="card"><div class="body">'+cadence()+(weekViews()==null?'<div class="small muted" style="margin-top:6px">Views this week: not available here yet.</div>':'')+'</div></div></div></details>'+
    '<details class="mob-drawer" data-mob-drawer'+(!mob||tasks.length?' open':'')+'><summary class="mob-sum"><span class="ms-main"><b>Updates &amp; Do this now</b><small>'+esc(tasks.length?plural(tasks.length,'job')+' to do now':'What\'s new · Do this now')+'</small></span><span class="ms-badge">'+(tasks.length?tasks.length+' open':'Clear')+'</span><i class="ms-chev" aria-hidden="true"></i></summary><div class="mob-body">'+
      whatsNew()+'<div class="sec"><span class="stitle">Do this now</span>'+(tasks.length?'<small>'+tasks.length+' left</small>':'')+'</div>'+(tasks.length?tasks.map(taskCard).join(''):'<div class="card"><div class="empty">Nothing for you to do right now.</div></div>')+
    '</div></details></div>'+
    '<div class="hl-col"><details class="mob-drawer" data-mob-drawer'+(mob?'':' open')+'><summary class="mob-sum"><span class="ms-main"><b>Content, best post &amp; tips</b><small>'+esc(secSum)+'</small></span><span class="ms-badge">'+(tips.length?plural(tips.length,'tip'):'Overview')+'</span><i class="ms-chev" aria-hidden="true"></i></summary><div class="mob-body">'+
      '<div class="sec"><span class="stitle">Your content</span><small>today</small></div>'+pillars(up)+
      '<div class="sec"><span class="stitle">Best post so far</span></div><div class="card"><div class="body">'+(best?'<div class="li">'+(best.cover?thumb(best.cover,'th',best.title):'')+'<div class="grow">'+bpill(best.brand||'gs')+'<h3 style="margin-top:6px">'+esc(best.title)+'</h3>'+(best.date?'<div class="small muted">'+esc(dlabel(best.date))+'</div>':'')+'</div><b class="big">'+n(best.views)+'<small>'+(bestHasAds()?'views, part paid ads':'views')+'</small></b></div>':'<div class="empty">Best post stats are not available here.</div>')+'</div></div>'+
      '<div class="sec"><span class="stitle">Good to know</span>'+(tips.length?'<small>'+tips.length+'</small>':'')+'</div><div class="card"><div class="body">'+(tips.length?tips.map(function(t){return '<div class="tip"><b>'+esc(safeText(t.title))+'</b><div class="small muted">'+esc(safeText(t.text))+'</div></div>'}).join(''):'<div class="empty">Tips are not available here.</div>')+'</div></div>'+
    '</div></details></div></div>'+
    '<div class="onward"><span>Next</span><button type="button" class="play2" data-go="approve">Approve →</button></div>';
  view.innerHTML=h;wireClipCards();wireCommonButtons();
}

/* ---------- APPROVE TAB ---------- */
function needsCheckCard(a){
  var sl=soundLine(a),chips=slotChipsFor(a),sum=slotSummary(chips),capWait=isCaptionOkClip(a);
  var slotText=chips.length?chips.map(function(c){return (PN[c.plat]||c.plat)+': '+c.dayTime}).join(' · '):(a.slot?safeText(a.slot):'Day and time not set yet');
  var note=a.hold_note?safeText(a.hold_note):(capWait?'Waiting only on your yes to one caption word before booking.':'Waiting for checks to finish.');
  var lbl=a.check_note||'Needs a check';
  var btnLbl=capWait?'Waiting on caption OK':lbl;
  var btnTitle=capWait?'Waiting on caption word OK — not booked yet':'Needs a check before approving';
  var boxHtml=capWait
    ?('<div class="chk-note-box"><b>'+esc(lbl)+'</b> — '+esc(note)+'</div>')
    :('<div class="chk-note-box"><b>'+esc(lbl)+'</b> — '+esc(note)+' Video preview is locked until checks pass.</div>');
  return '<article class="card aq needs-check" id="c-chk-'+esc(a.id)+'" data-aq-card="'+esc(a.id)+'" data-needs-check="true">'+
    '<div class="body"><div class="pills-row">'+bpill(a.brand)+'<span class="pill warn">'+esc(lbl)+'</span>'+(a.ai?'<span class="pill ai">AI label on</span>':'<span class="pill noai">Real footage</span>')+(a.seconds?'<span class="pill dur">'+esc(a.seconds)+' s</span>':'')+newPill(a.id)+'</div>'+
      '<h2>'+esc(a.title)+'</h2>'+(sl?'<div class="snd">'+esc(sl)+'</div>':'')+
      '<div class="slot-box'+(sum.allPast?' is-past':'')+'"><div class="sb-top"><span class="sb-lbl">'+(sum.allPast?'⚠ Scheduled time has passed':'Planned slot (not booked)')+'</span>'+plats(a.platforms)+'</div><div>'+esc(slotText)+'</div></div>'+
      boxHtml+
      captionsBlock(a,'chk')+
      '<div class="decide-bar" role="group" aria-label="'+esc(a.title)+'"><div class="decide-main">'+
        '<button type="button" class="btn okbtn is-disabled" disabled aria-disabled="true" title="'+esc(btnTitle)+'">'+esc(btnLbl)+'</button>'+
        '<button type="button" class="btn holdbtn" data-hold="'+esc(a.id)+'">Hold</button></div></div>'+
    '</div></article>';
}
function vApprove(){
  var disp=decideDisplay(),d=disp.decisions,all=((D&&D.approve_queue)||[]).filter(mine);
  var w=waiting().filter(mine),rn=readyNow().filter(mine),chk=needsCheckQ().filter(mine),dn=all.filter(function(a){return d[a.id]});
  var capW=chk.filter(isCaptionOkClip),needW=chk.filter(function(a){return !isCaptionOkClip(a)});
  var aiN=rn.filter(function(a){return a.ai}).length,fi=feedInfo(),hiddenSa=+(D&&D.hidden_set_aside_count)||0;
  var hTitle=rn.length?esc(plural(rn.length,'clip'))+' <em>ready for your OK</em>':(capW.length&&needW.length)?esc(plural(chk.length,'clip'))+' <em>waiting before booking</em>':capW.length?(capW.length===1?'1 clip <em>waits on caption OK</em>':capW.length+' clips <em>wait on caption OK</em>'):needW.length?(needW.length===1?'1 clip <em>needs a check</em>':needW.length+' clips <em>need a check</em>'):w.length?'Time <em>passed</em>':'Queue <em>clear</em>';
  var thirdTile=capW.length?'<div class="amber"><b>'+capW.length+'</b><span>caption word OK</span></div>':'<div><b>'+aiN+' of '+rn.length+'</b><span>AI label on</span></div>';
  var h=disp.bannerHtml+'<section class="hero slim lift"><div class="hb"><div class="dk"><div><div class="eye">Approve queue</div><h1>'+hTitle+'</h1></div><div class="syn'+(OFF?' off':fi.kind!=='ok'?' '+fi.kind:'')+'"><i></i>'+(OFF?'Offline':esc(fi.pill))+'</div></div>'+
    '<div class="mini"><div><b>'+rn.length+'</b><span>ready now</span></div><div class="'+(needW.length?'amber':'')+'"><b>'+needW.length+'</b><span>needs a check</span></div>'+thirdTile+'</div></div>'+
    '</section>'+disp.receiptHtml;

  if(w.length){
    h+='<div class="aq-grid">'+w.map(function(a){return clipReviewCard(a,{prefix:'aq'})}).join('')+'</div>';
  }else if(!chk.length){
    h+='<div class="card"><div class="empty">Nothing waiting for your OK right now.</div></div>';
  }

  if(capW.length){
    h+='<div class="sec"><span class="stitle">Approved in chat — caption word to OK</span><small>'+capW.length+' not booked</small></div><div class="aq-grid">'+capW.map(needsCheckCard).join('')+'</div>';
  }
  if(needW.length){
    h+='<div class="sec"><span class="stitle">Needs a check</span><small>'+needW.length+' waiting</small></div><div class="aq-grid">'+needW.map(needsCheckCard).join('')+'</div>';
  }

  if(hiddenSa>0){
    h+='<div class="hidden-note" role="note"><b>'+esc(plural(hiddenSa,'set-aside clip'))+' hidden</b> — kept off this list so they will not post.</div>';
  }

  if(dn.length){
    h+='<div class="sec"><span class="stitle">Your decisions</span><small>'+dn.length+'</small></div><div class="card"><div class="body">'+
      dn.map(function(a){
        var x=d[a.id],si=disp.itemStamp(a.id),isHold=!!x.hold,isPending=!!x.pendingCheck;
        var canShowKit=x.ok&&!isPending&&!OFF&&!SRV.offlineCopy&&SYNC.phase!=='diff';
        return '<div class="li dec">'+(pic(a)?thumb(pic(a),'th',a.title):'')+'<div class="grow"><h3>'+esc(a.title)+'</h3><div class="stamp '+si.cls+'" style="margin-top:6px">'+esc(si.label)+(x.note&&!isHold&&!isPending?' · Reason: '+esc(x.note):'')+'</div>'+
          (canShowKit?postKit(a)+phonePackCard(a):(isHold||isPending||x.ok?'':'<div class="nrow"><input class="note" id="dn-'+esc(a.id)+'" value="'+esc(x.note||'')+'" placeholder="Reason (3 words recommended)"><button type="button" class="btn ghost" data-savenote="'+esc(a.id)+'">Save reason</button></div>'))+
        '</div><button type="button" class="btn ghost" style="min-height:48px;padding:0 14px" data-undo="'+esc(a.id)+'">Undo</button></div>';
      }).join('')+'</div></div>';
  }
  h+=weekBand()+'<div class="onward"><span>Next</span><button type="button" class="play2" data-go="calendar">Calendar →</button></div>';
  view.innerHTML=h;wireClipCards();wireCommonButtons();
  if(D&&D.write_url&&!needPass()&&!SRV.loaded)readServer({force:true});
  view.querySelectorAll('[data-savenote]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-savenote'),val=$('dn-'+id)?$('dn-'+id).value.trim():'';
      if(!canBin(id)){toast('Cannot update — past, posted, or archived');return}
      if(!D.write_url){var x=offlineDec()[id];if(x){x.note=val;x.at=new Date().toISOString();setOfflineDec(id,x)}toast('Reason saved');render();return}
      sendTap({kind:'note',id:id,note:val});
    };
  });
}
function postKit(a){
  var v=a.video_url||a.preview_url||'',raw=v?v.replace(/^\.?\//,''):'',pl=a.platforms||[];
  return '<div class="pha">'+(a.caption?'<button type="button" class="btn ghost" data-copy="'+esc(a.caption)+'">Copy caption</button>':'')+(raw?'<a class="btn ghost" href="'+esc(raw)+'" download>Save video</a>':'')+(pl.indexOf('tiktok')>=0?'<a class="btn ghost" href="https://www.tiktok.com/upload" target="_blank" rel="noopener noreferrer">TikTok ↗</a>':'')+(pl.indexOf('instagram')>=0?'<a class="btn ghost" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Instagram ↗</a>':'')+'</div>';
}

/* ---------- CALENDAR TAB ---------- */
var selDay=null,planAll=false,planOpen=null,logAll=false,rnAll=false;
var PST={booked:'Booked',planned:'Plan only (not made)',made:'Needs a check','passed checks':'Waiting for your OK',approved:'Approved (not posted yet)',proposed:'Suggested',posted:'Posted ✓',failed:'Failed'};
function planSound(r){return r.sound==='music_only'?'Music only'+(r.song?': '+r.song+(r.section?', '+r.section:''):''):r.sound==='real_sound_only'?'Real camera thunder, no music':'No sound'}
function planClipAq(r){
  if(!r||!r.clip_id)return null;
  var all=(D&&D.approve_queue)||[];
  for(var i=0;i<all.length;i++)if(all[i]&&all[i].clip_id===r.clip_id)return all[i];
  return null;
}
/* words: read back from the saved booking itself, never assumed */
function wordsNote(r){return r.words==='confirmed'?'<div class="small prf-ok">Words read back ✓</div>':r.words==='missing'?'<div class="prf-bad">Words missing on this booking</div>':'<div class="small muted">Words not read back yet</div>'}
function planRow(r){
  var st=PST[r.status]?r.status:'planned',k=pk(r.platform),isNc=(st==='booked'||st==='approved')&&late(r);
  var isCap=(st==='made'&&isCaptionOkClip(planClipAq(r)));
  var stLabel=st==='failed'?'Failed':isNc?'Not confirmed (time passed)':isCap?'Approved in chat — caption OK (not booked)':PST[st];
  var stCls=st==='failed'?' bad':isNc?' nc':(st==='booked'||st==='approved'||st==='posted'?' ok':'');
  return '<div class="li pl'+(st==='planned'||st==='proposed'?' grey':'')+'"><div class="tm">'+esc(t12(r.time))+'<small>'+esc(PN[k]||r.platform)+'</small></div><div class="grow"><div class="pmeta">'+(filt==='all'?esc(brand(r.brand).name)+' · ':'')+'<span class="pst'+stCls+'">'+esc(stLabel)+'</span></div><h3>'+esc(r.title)+'</h3>'+(r.sound==='music_only'||r.sound==='real_sound_only'?'<div class="small muted">'+esc(planSound(r))+'</div>':'')+(st==='booked'?wordsNote(r):'')+'</div></div>';
}
function planHtml(){
  var td=today(),rows=planRowsUpcoming(),by={};rows.forEach(function(r){(by[r.date]=by[r.date]||[]).push(r)});
  var days=[];for(var i=0;i<7;i++)days.push(addDays(td,i));
  var later=Object.keys(by).filter(function(d){return d>days[6]}).sort();
  if(planOpen===null){planOpen={};var f=days.filter(function(d){return by[d]})[0];if(f&&window.innerWidth>=1000)planOpen[f]=1}
  function day(d){
    var r=by[d]||[],lab=esc(dlabel(d))+(d===td?', today':'');
    if(!r.length)return '<div class="pday none"><b>'+lab+'</b><span>Nothing planned</span></div>';
    var o=!!planOpen[d],bk=r.filter(function(x){return x.status==='booked'}).length;
    var cap=r.filter(function(x){return x.status==='made'&&isCaptionOkClip(planClipAq(x))}).length;
    var mk=r.filter(function(x){return (x.status==='made'&&!isCaptionOkClip(planClipAq(x)))||x.status==='waiting'||x.status==='passed checks'}).length;
    var parts=[];if(bk)parts.push(bk+' booked');if(cap)parts.push(cap+' caption OK');if(mk)parts.push(bk||cap?(mk+' check'):'Needs a check');
    var tag=parts.length?parts.join(' · '):'Plan only';
    return '<button type="button" class="pday" data-pday="'+d+'" aria-expanded="'+o+'"><b>'+lab+'</b><em class="ptag">'+esc(tag)+'</em><span>'+plural(r.length,'slot')+'</span><i></i></button>'+(o?'<div class="pdb">'+r.map(planRow).join('')+'</div>':'');
  }
  var h='<div class="sec"><span class="stitle">Upcoming 30-day plan</span>'+(rows.length?'<small>'+plural(Object.keys(by).length,'day')+' · '+plural(rows.length,'slot')+'</small>':'')+'</div>';
  if(!rows.length)return h+'<div class="card"><div class="empty">No upcoming slots planned.</div></div>';
  return h+'<div class="card"><div class="body"><div class="pnote">Only future times (SYD) are shown here. A slot becomes Booked only after checks pass and you approve it.</div>'+days.map(day).join('')+(planAll?later.map(day).join(''):'')+'</div></div>'+(later.length?'<button type="button" class="more" id="planAll" aria-expanded="'+planAll+'">'+(planAll?'Show less':'Show all '+Object.keys(by).length+' days')+'</button>':'');
}
function vCal(){
  var disp=decideDisplay(),td=today();selDay=selDay||td;
  var days=[],ws=weekStart(td);for(var i=0;i<7;i++)days.push(addDays(ws,i));
  var ev=function(day){return (D.schedule||[]).filter(function(s){return mine(s)&&s.date===day}).concat((D.posted||[]).filter(function(p){return mine(p)&&p.date===day}).map(function(p){return {date:p.date,time:p.time||'',brand:p.brand,platforms:p.platforms,title:p.title,status:'posted',cover:p.cover}}))};
  var bk=bookedAhead(),e=ev(selDay).sort(function(a,b){return (a.time||'').localeCompare(b.time||'')});
  var pl=(D.posted||[]).filter(mine).sort(function(a,b){return (b.date+(b.time||'')).localeCompare(a.date+(a.time||''))});
  var rn=(D.ready_not_posted||[]).filter(mine);
  var h=disp.bannerHtml+'<section class="hero slim"><div class="eye">Calendar &amp; posted log</div><h1>'+(bk.length?esc(plural(bk.length,'post'))+' booked. <em>Next '+esc(when(bk[0]))+'.</em>':'Nothing booked ahead.')+'</h1><div class="pnote top-note">Times are Sydney (SYD). A slot becomes Booked only after checks pass and you approve it.</div><div class="days">'+
    days.map(function(d){return '<button type="button" class="'+(d===selDay?'on" aria-current="date':'')+'" data-day="'+d+'">'+dow(d)+'<b>'+(+d.slice(8))+'</b><i class="'+(ev(d).length?'has':'')+'"></i></button>'}).join('')+'</div></section>'+
    '<div class="card"><div class="strip">'+esc(dlabel(selDay,true))+'</div><div class="body">'+(e.map(item).join('')||'<div class="empty">'+(selDay<td?'No post log saved for this day.':'No posts booked for this day.')+'</div>')+'</div></div>'+
    planHtml()+'<div class="sec"><span class="stitle">Posted log</span><small>'+pl.length+' confirmed</small></div><div class="card"><div class="body">'+
    (pl.slice(0,logAll?pl.length:3).map(function(p){return '<div class="li"><div class="tm dt">'+esc(dlabel(p.date))+'</div><div class="grow">'+bpill(p.brand)+'<h3 style="margin:6px 0">'+esc(p.title)+'</h3>'+proofChips(p)+'</div>'+(p.views?'<b class="big">'+n(p.views)+'<small>views</small></b>':'')+'</div>'}).join('')||'<div class="empty">Nothing posted yet.</div>')+'</div></div>'+
    (pl.length>3?'<button type="button" class="more" id="logAll">'+(logAll?'Show less':'Show all '+pl.length)+'</button>':'')+
    '<div class="sec"><span class="stitle">Made, never posted</span>'+(rn.length?'<small>'+rn.length+'</small>':'')+'</div><div class="card"><div class="body">'+
    (rn.length?rn.slice(0,rnAll?rn.length:3).map(function(r){return '<div class="li"><div class="grow">'+bpill(r.brand)+'<h3 style="margin-top:6px">'+esc(r.title)+'</h3></div></div>'}).join(''):'<div class="empty">Not available here.</div>')+
    '</div></div>'+(rn.length>3?'<button type="button" class="more" id="rnAll">'+(rnAll?'Show less':'Show all '+rn.length)+'</button>':'')+
    '<div class="onward"><span>Next</span><button type="button" class="play2" data-go="library">Library →</button></div>';
  view.innerHTML=h;wireCommonButtons();
  view.querySelectorAll('[data-pday]').forEach(function(b){b.onclick=function(){var d=b.getAttribute('data-pday');planOpen[d]=!planOpen[d];keepY(vCal)}});
  var pa=$('planAll');if(pa)pa.onclick=function(){planAll=!planAll;keepY(vCal)};
  var la=$('logAll');if(la)la.onclick=function(){logAll=!logAll;keepY(vCal)};
  var ra=$('rnAll');if(ra)ra.onclick=function(){rnAll=!rnAll;keepY(vCal)};
  view.querySelectorAll('[data-day]').forEach(function(b){b.onclick=function(){selDay=b.getAttribute('data-day');vCal()}});
}

/* ---------- LIBRARY TAB (CLIPS + AI VIDEOS + MUSIC ALBUMS & SONGS) ---------- */
var songOpen=null,songAll={};
var SCLS={'Live on Spotify':'ok','Ready for Suno':'ok','Needs one more pass':'amb'};
function songList(){return (Array.isArray(D.songs)?D.songs:[]).filter(function(s){return s&&s.title&&s.album})}
function songCount(){return songList().length||((D.music||{}).songs||[]).length}
function albumSongs(a){var l=songList();if(!l.length)return a.songs||0;var k=String(a.name||'').toLowerCase();return l.filter(function(s){return String(s.album).replace(/^Album \d+:\s*/,'').toLowerCase()===k}).length||a.songs||0}
function albumCount(){var a={};songList().forEach(function(s){if(!/^Parked/.test(s.album))a[s.album]=1});return Object.keys(a).length||((D.music||{}).albums||[]).filter(function(x){return !/^Parked/.test(x.name||'')}).length}
function songsHtml(){
  var l=songList(),names=[],by={};
  if(!l.length)return '<div class="sec"><span class="stitle">Songs</span></div><div class="card"><div class="empty">Song catalog is not available here.</div></div>';
  l.forEach(function(s){if(!by[s.album]){by[s.album]=[];names.push(s.album)}by[s.album].push(s)});
  if(songOpen===null){songOpen={};if(D.songs_open_album)songOpen[D.songs_open_album]=1}
  names.sort(function(a,b){return (/^Parked/.test(a)?1:0)-(/^Parked/.test(b)?1:0)});
  return '<div class="sec"><span class="stitle">Songs</span><small>'+l.length+'</small></div><div class="card"><div class="body">'+names.map(function(nm,i){
    var r=by[nm],o=!!songOpen[nm];
    return '<button type="button" class="pday alb" data-album="'+i+'" aria-expanded="'+o+'"><div class="grow"><b>'+esc(clean(nm))+'</b><em>'+plural(r.length,'song')+'</em></div><i></i></button>'+(o?'<div class="pdb">'+r.slice(0,songAll[nm]||r.length<=5?r.length:5).map(function(s){
      var sc=s.score!=null&&s.score!==''&&!isNaN(+s.score);
      var sCls=/^Out now\b/i.test(s.status||'')?'ok':(SCLS[s.status]||'');
      return '<div class="li"><div class="grow"><h3>'+esc(clean(s.title))+'</h3><div class="small sst '+sCls+'">'+esc(clean(s.status||''))+'</div></div>'+(sc?'<b class="big">'+(+s.score)+'<small>/ 100</small></b>':'')+(s.link?'<a class="btn ghost" style="min-height:44px;padding:0 12px" href="'+esc(s.link)+'" target="_blank" rel="noopener noreferrer">Open</a>':'')+'</div>';
    }).join('')+(r.length>5?'<button type="button" class="btn ghost full" style="margin-top:8px" data-songall="'+i+'">'+(songAll[nm]?'Show fewer':'Show all '+r.length)+'</button>':'')+'</div>':'');
  }).join('')+'</div></div>';
}
function vTile(c,sub){var at=' data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"',im=pic(c)?thumb(pic(c),'',c.title):noPic('','No cover image');return '<div class="vtile'+(mediaDims(c).land?' is-land':'')+'"><button type="button" class="vthumb"'+at+' aria-label="Watch '+esc(c.title)+' full screen">'+im+'</button><div class="vinfo"><b>'+esc(clean(c.title))+'</b><i>'+esc(sub)+'</i><button type="button" class="fs-mini"'+at+'>⛶ Watch Clip</button></div></div>'}
function vTileSmall(c,sub){var im=pic(c)?thumb(pic(c),'',c.title):noPic('','No cover image'),note=c.preview_note||'Small preview (540×960) — cover shown until HD remake';return '<div class="vtile'+(mediaDims(c).land?' is-land':'')+'"><div class="vthumb is-cover">'+im+'</div><div class="vinfo"><b>'+esc(clean(c.title))+'</b><i>'+esc(sub)+'</i><span class="small-prev-note">'+esc(note)+'</span></div></div>'}
function vLib(){
  var disp=decideDisplay(),m=D.music||{},av=D.ai_videos||[],nsongs=songCount(),nal=albumCount();
  var playable=(D.clips||[]).filter(function(x){return mine(x)&&isLibraryPlayable(x)});
  var smallPrevs=(D.clips||[]).filter(function(x){return mine(x)&&isSmallPreview(x)});
  var allClips=playable.concat(smallPrevs);
  var lh=D.library_hidden,hidTot=lh&&+lh.total?+lh.total:0,hidSa=lh&&+lh.held_off?+lh.held_off:0,hidChk=lh&&+lh.checking?+lh.checking:0;
  var names=songList().map(function(s){return s.album}).filter(function(x,i,a){return a.indexOf(x)===i}).sort(function(a,b){return (/^Parked/.test(a)?1:0)-(/^Parked/.test(b)?1:0)});
  var clipSub=smallPrevs.length?(playable.length+' HD · '+smallPrevs.length+' small preview'):plural(playable.length,'clip');
  var h=disp.bannerHtml+'<section class="hero slim lift"><div class="hb"><div class="eye">Library</div><h1>Videos made, <em>music ready</em></h1><div class="mini"><div><b>'+allClips.length+'</b><span>'+(smallPrevs.length?esc(clipSub):'playable clips')+'</span></div><div><b>'+(nal?nal:'–')+'</b><span>albums</span></div><div><b>'+(nsongs?nsongs:'–')+'</b><span>songs</span></div></div></div></section>';
  h+=allClips.length?'<div class="sec"><span class="stitle">Library clips</span><small>'+esc(clipSub)+'</small></div><div class="gal-grid">'+allClips.map(function(c){var stLbl=c.library_status==='booked'?'Booked':c.library_status==='posted'?'Posted':'Passed checks',sub=brand(c.brand).name+(c.seconds?' · '+c.seconds+' s':'')+(c.ai?' · AI':'')+' · '+stLbl;return isSmallPreview(c)?vTileSmall(c,sub):vTile(c,sub)}).join('')+'</div>':'<div class="card"><div class="empty">No clips in this filter right now.</div></div>';
  if(hidTot>0){
    var whyParts=[];if(hidSa>0)whyParts.push(hidSa+' set aside or do-not-post');if(hidChk>0)whyParts.push(hidChk+' waiting on checks or caption OK');
    h+='<div class="hidden-note" role="note"><b>'+esc(plural(hidTot,'clip'))+' hidden from Library</b>'+(whyParts.length?' — '+esc(whyParts.join(', and '))+'.':'.')+'</div>';
  }
  if(filt!=='gs'){
    if(av.length){
      h+='<div class="sec"><span class="stitle">AI videos</span><small>'+av.length+'</small></div><div class="card"><div class="body">'+av.map(function(v){return '<div class="li">'+(v.cover?thumb(v.cover,'th',v.title):'')+'<div class="grow"><h3>'+esc(v.title)+'</h3><div class="small muted">AI clip'+(v.seconds?' · '+esc(v.seconds)+' s':'')+'</div></div></div>'}).join('')+'</div></div>';
    }
    var albs=Array.isArray(m.albums)?m.albums:[];
    h+='<div class="sec"><span class="stitle">Albums</span>'+(nal?'<small>'+nal+'</small>':'')+'</div>';
    h+=albs.length?albs.map(function(a){return '<div class="card"><div class="body"><h2>'+esc(clean(a.name))+'</h2><div class="muted small">'+albumSongs(a)+' songs · '+esc(clean(a.status||''))+'</div>'+(a.next?'<div class="small" style="margin-top:8px"><b>Next:</b> '+esc(clean(a.next))+'</div>':'')+'</div></div>'}).join(''):'<div class="card"><div class="empty">Album details are not available here.</div></div>';
    h+=songsHtml();
  }else{
    h+='<div class="card"><div class="body"><div class="small muted">'+(nsongs?plural(nsongs,'song')+' and albums are':'Music library is')+' under Granite Thunder. <button type="button" class="lkb" data-brand="rr">Show Granite Thunder</button></div></div></div>';
  }
  h+='<div class="onward"><span>Next</span><button type="button" class="play2" data-go="stats">Growth →</button></div>';
  view.innerHTML=h;wireCommonButtons();
  view.querySelectorAll('[data-album]').forEach(function(b){b.onclick=function(){var nm=names[+b.getAttribute('data-album')];songOpen[nm]=!songOpen[nm];keepY(vLib)}});
  view.querySelectorAll('[data-songall]').forEach(function(b){b.onclick=function(){var nm=names[+b.getAttribute('data-songall')];songAll[nm]=!songAll[nm];keepY(vLib)}});
}

/* ---------- GROWTH TAB (WINNER + HEATMAP + FACES TEST + VIEWS BY ACCOUNT + FOLLOWERS) ---------- */
var faceAll=false;
function isNum(v){return v!==null&&v!==''&&v!==undefined&&!isNaN(+v)}
function f1(v){return isNum(v)?String(Math.round(+v*10)/10):'–'}
function faceCard(){
  var f=D.face_test,hd='<div class="sec"><span class="stitle">Faces vs no faces test</span></div>';
  if(filt==='gs')return '';
  if(!f||typeof f!=='object'||!Array.isArray(f.rows)||!f.rows.length){
    return hd+'<div class="card"><div class="empty">Faces test data is not available here.</div></div>';
  }
  if(filt!=='all'&&f.brand&&filt!==f.brand)return '';
  var stn={'not started':'Not started','running':'Running','finished':'Finished'},st=stn[f.state]?f.state:'not started',rows=f.rows.filter(function(r){return r&&typeof r==='object'});
  var vd=f.verdict||(st==='not started'?'Starts when all 12 clips pass checks.':'Running.');
  var h=hd+'<div class="card"><div class="body"><div class="fst"><span class="fstate s-'+st.replace(' ','-')+'">'+stn[st]+'</span></div><div class="fverd">'+esc(clean(vd))+'</div><div class="fexp">Six face clips vs six back-view clips over two weeks to measure which gets more reach.</div>';
  if(faceAll)h+='<table class="ft"><thead><tr><th>Day</th><th>Arm</th><th>Reach</th><th>3s</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><th>Day '+esc(r.day)+'</th><td class="l">'+(r.arm==='face'?'Faces':'No faces')+'</td><td>'+(isNum(r.reach)?n(+r.reach):'–')+'</td><td>'+(isNum(r.hold_3s_pct)?f1(r.hold_3s_pct)+'%':'–')+'</td></tr>'}).join('')+'</tbody></table>';
  return h+'<button type="button" class="btn ghost full fbtn" id="faceAll">'+(faceAll?'Hide clips':'See '+rows.length+' planned clips')+'</button></div></div>';
}
function buildHeatmapHtml(){
  var DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  var WINDOWS=[
    {id:'late',lbl:'Late Peak',sub:'11 pm–1 am',kind:'viral',match:function(m){return m>=1380||m<60}},
    {id:'morn',lbl:'Morning',sub:'7–10:30 am',kind:'std',match:function(m){return m>=420&&m<630}},
    {id:'mid',lbl:'Midday Peak',sub:'10:30–1 pm',kind:'viral',match:function(m){return m>=630&&m<=780}},
    {id:'aft',lbl:'Afternoon',sub:'1–6 pm',kind:'std',match:function(m){return m>780&&m<1080}},
    {id:'dead',lbl:'Avoid',sub:'6–9 pm',kind:'dead',match:function(m){return m>=1080&&m<1260}},
    {id:'off',lbl:'Off-hours',sub:'9–11 pm, 1–7 am',kind:'std',match:function(){return true}}
  ];
  var buckets={},hasHourly=false,maxAvg=1,placed=0;
  var ledger=Array.isArray(D.performance_ledger)?D.performance_ledger:(D.performance_ledger&&Array.isArray(D.performance_ledger.entries)?D.performance_ledger.entries:[]);
  var srcRows=ledger.filter(mine).concat((D.posted||[]).filter(function(p){return mine(p)&&(p.posted_at||p.time)&&isNum(p.views)}));
  srcRows.forEach(function(r){
    var ts=r.posted_at||(r.date&&r.time?r.date+'T'+r.time:'');
    var mins=parseSydMinutes(ts);if(mins==null||!isNum(r.views))return;
    var dtStr=String(r.date||ts.slice(0,10)),jsDay=pd(dtStr).getUTCDay();if(isNaN(jsDay))return;
    var monIdx=(jsDay+6)%7;
    for(var wi=0;wi<WINDOWS.length;wi++){
      if(WINDOWS[wi].match(mins)){
        var key=wi+'-'+monIdx;buckets[key]=buckets[key]||{sum:0,cnt:0};
        buckets[key].sum+=+r.views;buckets[key].cnt++;placed++;hasHourly=true;break;
      }
    }
  });
  if(hasHourly)Object.keys(buckets).forEach(function(k){var avg=buckets[k].sum/buckets[k].cnt;if(avg>maxAvg)maxAvg=avg});
  var dv=[0,0,0,0,0,0,0],dc=[0,0,0,0,0,0,0],anyViews=false;
  (D.posted||[]).filter(mine).forEach(function(p){
    if(!p.date)return;var d=pd(p.date).getUTCDay();if(isNaN(d))return;
    var monIdx=(d+6)%7;dc[monIdx]++;if(+p.views>0){dv[monIdx]+=+p.views;anyViews=true}
  });
  var hasLedger=ledger.filter(mine).length>0;
  var banner=hasLedger
    ?'<div class="hm-banner"><b>Live metrics active</b> — cells show real average views per Sydney window.</div>'
    :hasHourly
      ?'<div class="hm-banner"><b>Target Sydney windows</b> + '+placed+' logged posts with timestamps and views. No made-up numbers.</div>'
      :'<div class="hm-banner"><b>Target Sydney windows</b> — hourly view breakdown is not available here yet (showing locked 11 pm–1 am / 10:30 am–1 pm peak &amp; 6–9 pm avoid windows only).</div>';
  var base=((THEMES[S('theme','hull')]||THEMES.hull).v.deep.match(/[0-9a-f]{2}/gi)||[]).map(function(h){return parseInt(h,16)});
  var tbl='<div class="hm-scroll"><table class="hm-table" aria-label="Best-time Sydney heatmap"><thead><tr><th class="hm-row-lbl">SYD Window</th>'+DAYS.map(function(d){return '<th scope="col">'+d+'</th>'}).join('')+'</tr></thead><tbody>'+
    WINDOWS.map(function(w,wi){
      return '<tr><th scope="row" class="hm-row-lbl">'+esc(w.lbl)+'<small>'+esc(w.sub)+'</small></th>'+DAYS.map(function(d,di){
        var b=buckets[wi+'-'+di];
        if(hasHourly&&b){
          var avg=Math.round(b.sum/b.cnt),alpha=+(0.22+(avg/maxAvg)*0.68).toFixed(2);
          var rgb=w.kind==='dead'?[255,130,104]:w.kind==='viral'?[141,245,181]:[168,200,216],mix=rgb.map(function(c,i){return Math.round(c*alpha+base[i]*(1-alpha))}),bg='rgb('+mix.join(',')+')';
          var lum=mix.reduce(function(t,c,i){c=c/255;return t+[0.2126,0.7152,0.0722][i]*(c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4))},0),fg=(lum+.05)/.05>1.05/(lum+.05)?'#000000':'#ffffff';
          return '<td class="hm-cell" style="background:'+bg+';color:'+fg+'" title="'+esc(d+' '+w.sub+': '+n(avg)+' avg views ('+b.cnt+' posts)')+'">'+n(avg)+'<small>'+b.cnt+'p</small></td>';
        }
        var cls=w.kind==='viral'?'is-viral':w.kind==='dead'?'is-dead':'';
        return '<td class="hm-cell '+cls+'">'+(w.kind==='viral'?'★':w.kind==='dead'?'⊘':'–')+'</td>';
      }).join('')+'</tr>';
    }).join('')+'</tbody></table></div>';
  var legend='<div class="hm-legend"><span><i class="hm-sw viral"></i>Best windows (11 pm–1 am / 10:30 am–1 pm SYD)</span><span><i class="hm-sw dead"></i>Avoid (6–9 pm SYD)</span><span><i class="hm-sw std"></i>Other hours</span></div>';
  var dayStrip='<div class="small muted" style="margin-top:10px;font-weight:600">'+(anyViews?'Real posted views &amp; counts by day':'Posted history by day')+'</div><div class="hm-daystrip">'+DAYS.map(function(d,i){
    return '<div class="hm-day-box"><b>'+d+'</b><span class="hm-day-v">'+(anyViews?(dv[i]?n(dv[i]):'–'):dc[i])+'</span><span class="hm-day-p">'+(anyViews?(dc[i]+'p'):'posts')+'</span></div>';
  }).join('')+'</div>';
  return '<div class="sec"><span class="stitle">Best times to post</span><small>SYD time</small></div><div class="card"><div class="body">'+banner+tbl+legend+dayStrip+'</div></div>';
}
function parseStatsAsOf(raw){
  if(!raw||typeof raw!=='string')return NaN;
  var t=parseUpdated(raw);if(isFinite(t))return t;
  var m=raw.trim().match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})\s*(am|pm))?/i);
  if(!m)return NaN;
  var da=+m[1],mo=-1,yr=+m[3];
  for(var i=0;i<MON.length;i++)if(MON[i].toLowerCase()===m[2].slice(0,3).toLowerCase()){mo=i+1;break}
  if(mo<1||!validYMD(yr,mo,da))return NaN;
  var hh=0,mm=0;
  if(m[4]){hh=+m[4];mm=+m[5];var ap=(m[6]||'').toLowerCase();if(ap==='pm'&&hh<12)hh+=12;if(ap==='am'&&hh===12)hh=0}
  return sydWallToMs(yr+'-'+('0'+mo).slice(-2)+'-'+('0'+da).slice(-2),('0'+hh).slice(-2)+':'+('0'+mm).slice(-2));
}
function statsAgeInfo(){
  var st=(D&&D.stats)||{},rawAsOf=st.as_of||'',ms=parseStatsAsOf(rawAsOf),label=rawAsOf;
  if(!isFinite(ms)&&st.window&&st.window.end_date){var wms=sydWallToMs(st.window.end_date,'23:59');if(isFinite(wms)){ms=wms;label=dshort(st.window.end_date)}}
  var hasStatsData=!!(rawAsOf||(st.window&&st.window.end_date)||(Array.isArray(st.by_account)&&st.by_account.length)||(D&&D.followers&&Object.keys(D.followers).length)||((D&&D.posted)||[]).some(function(p){return p&&+p.views>0})||(D&&D.growth&&D.growth.winner&&D.growth.winner.title));
  if(!hasStatsData)return {kind:'warn',pill:'Figures not available',warn:'',shortDate:'',ms:NaN};
  var fi=feedInfo();
  if(!isFinite(ms)&&isFinite(fi.ms)){ms=fi.ms;label=fmtSydFull(ms)}
  if(!isFinite(ms))return {kind:'bad',pill:'Figures date unavailable',warn:'Could not read when these figures were pulled.',shortDate:'',ms:NaN};
  var diff=Date.now()-ms,age=ageShort(ms),sp=sydParts(ms),sd=(+sp.date.slice(8))+' '+MON[+sp.date.slice(5,7)-1];
  if(diff<-15*6e4)return {kind:'bad',pill:'Figures date ahead',warn:'Figures date ('+(label||fmtSydFull(ms))+') is ahead of this device clock.',shortDate:sd,ms:ms};
  if(diff>=864e5){var days=Math.floor(diff/864e5);return {kind:'bad',pill:'Figures '+age,warn:'These figures are '+plural(days,'day')+' old (as of '+(label||fmtSydFull(ms))+'). Refresh when online for newer numbers.',shortDate:sd,ms:ms}}
  if(diff>=6*36e5)return {kind:'warn',pill:'Figures '+age,warn:'Figures pulled '+age+' ('+(label||fmtSydFull(ms))+').',shortDate:sd,ms:ms};
  return {kind:'ok',pill:'Figures '+age,warn:'',shortDate:sd,ms:ms};
}
function vStats(){
  var disp=decideDisplay(),fi=feedInfo(),sf=statsAgeInfo();
  var st=D.stats||{},rows=(st.by_account||[]).filter(mine),cm=(D.comments_inbox||[]).filter(mine);
  var top=(D.posted||[]).filter(function(p){return mine(p)&&+p.views>0}).sort(function(a,b){return (+b.views||0)-(+a.views||0)});
  var g=D.growth||{},wkp=weekPosts(),wv=weekViews(),bp=topViews();
  var fo=D.followers||{},fs=0,hasF=false;
  brandsIn().forEach(function(b){var f=fo[b.id];if(f&&typeof f==='object'){Object.keys(f).forEach(function(k){if(isNum(f[k])){hasF=true;fs+=+f[k]}})}});
  var winLabel=(st.window&&st.window.start_date&&st.window.end_date)?(dshort(st.window.start_date)+'–'+dshort(st.window.end_date)):(st.as_of||'recent window');
  var pc={};(D.posted||[]).filter(mine).forEach(function(p){(p.platforms||[]).forEach(function(x){pc[x]=(pc[x]||0)+1})});
  var pmx=Math.max.apply(null,PL.map(function(x){return pc[x]||0}).concat([1]));
  var fDate=sf.shortDate;
  var followersLbl=hasF?(fDate?'followers · as of '+fDate:'followers (date unavailable)'):'followers (not available here)';
  var statsOldHtml='';
  if(!OFF&&(sf.kind==='bad'||fi.kind==='bad')){
    var oldMsg=sf.kind==='bad'?sf.warn:fi.warn;
    statsOldHtml='<div class="oldn bad" role="status"><div><b>Old figures: </b>'+esc(oldMsg)+'</div><button type="button" class="mini-btn" data-refresh-feed>Refresh</button></div>';
  }

  var h=disp.bannerHtml+'<section class="hero slim"><div class="dk"><div><div class="eye">Growth</div><h1>What\'s working, <em>and what\'s next</em></h1></div><div class="syn'+(OFF?' off':sf.kind!=='ok'?' '+sf.kind:'')+'"><i></i>'+(OFF?'Offline · saved copy':esc(sf.pill))+'</div></div>'+
    statsOldHtml+
    '<div class="mini">'+
    '<div><b>'+(wv!=null?n(wv):(bp?n(bp):'–'))+'</b><span>'+(wv!=null?'views on this week\'s posts':(bp?'best post views':'views (not available here)'))+'</span></div>'+
    '<div><b>'+wkp.length+'</b><span>posted this week</span></div>'+
    '<div><b>'+(hasF?n(fs):'–')+'</b><span>'+esc(followersLbl)+'</span></div></div>'+
    '<div class="sublinks" role="navigation" aria-label="Growth sections"><button type="button" data-jump="stats|Best times">Best times</button>'+(filt!=='gs'?'<button type="button" data-jump="stats|Faces vs">Faces test</button>':'')+'<button type="button" data-jump="stats|Views by">Views by account</button><button type="button" data-jump="stats|Posts by platform">Platforms</button><button type="button" data-jump="stats|Comments">Comments</button></div></section>';

  var gw=(g.winner&&g.winner.title&&mine({brand:g.winner.brand||'gs'}))?g.winner:null;
  var wp=top[0]||null;
  var best=(gw&&(!wp||(+gw.views||0)>=(+wp.views||0)))?gw:wp;
  var wc=best&&(best.cover||(wp&&wp.title===best.title&&wp.cover));
  h+='<div class="sec"><span class="stitle">Your winner</span></div><div class="card"><div class="body">'+
    (best?'<div class="win">'+(wc?thumb(wc,'',best.title):'')+'<div class="grow">'+bpill(best.brand||'gs')+'<h3 style="margin:6px 0 4px">'+esc(best.title)+'</h3><div class="small"><b>'+n(best.views)+' views.</b> '+esc(safeText(best.why||'Breakdown updates Mondays.'))+'</div></div></div>':'<div class="empty">Top post stats are not available here.</div>')+
    '</div></div>';

  h+='<div class="two-col"><div>'+buildHeatmapHtml()+faceCard()+'</div><div>'+
    '<div class="sec"><span class="stitle">Views by account</span>'+(rows.length?'<small>'+esc(winLabel)+'</small>':'')+'</div><div class="card"><div class="body">'+
    (brandsIn().map(function(b){
      var hasRow=rows.some(function(x){return x.brand===b.id});
      return '<div style="margin-bottom:12px">'+bpill(b.id)+(hasRow?'<div class="tiles">'+PL.map(function(p){var r=rows.filter(function(x){return x.brand===b.id&&x.platform===p})[0];return '<div class="tile"><span class="pf '+p+'">'+PA[p]+'</span><b>'+n(r&&(r.plays_window!=null?r.plays_window:r.views_7d))+'</b></div>'}).join('')+'</div>':'<div class="small muted" style="margin-top:6px">Views by account are not available here.</div>')+'</div>';
    }).join('')||'<div class="empty">Views by account are not available here.</div>')+'</div></div>'+
    '<div class="sec"><span class="stitle">Posts by platform</span><small>all time</small></div><div class="card"><div class="body">'+PL.map(function(x){return '<div class="bar"><span>'+PN[x]+'</span><span class="tr"><i style="width:'+((pc[x]||0)/pmx*100)+'%"></i></span><b>'+(pc[x]||0)+'</b></div>'}).join('')+'</div></div>'+
    '<div class="sec"><span class="stitle">Comments waiting</span><small>'+cm.length+'</small></div><div class="card"><div class="body">'+(cm.map(function(c){return '<div class="li"><div class="grow">'+bpill(c.brand)+' <span class="pf '+c.platform+'">'+PA[c.platform]+'</span><h3 style="margin-top:6px">'+esc(c.who)+'</h3><div class="small">'+esc(c.text)+'</div>'+(c.suggested_reply?'<button type="button" class="btn ghost" style="min-height:44px;margin-top:6px;padding:0 12px" data-copy="'+esc(c.suggested_reply)+'">Copy reply</button>':'')+'</div></div>'}).join('')||'<div class="empty">No comments waiting.</div>')+'</div></div>'+
    '</div></div><div class="onward"><span>Next</span><button type="button" class="play2" data-go="today">Today →</button></div>';
  view.innerHTML=h;wireCommonButtons();
  var fa=$('faceAll');if(fa)fa.onclick=function(){faceAll=!faceAll;keepY(vStats)};
}

function wireCommonButtons(){
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Copied')}});
  view.querySelectorAll('[data-done]').forEach(function(b){
    b.onclick=function(){var id=b.getAttribute('data-done'),at=new Date().toISOString();if(!D.write_url){var d=doneTasks();d[id]=at;W('done',d);toast('Ticked off');render();return}sendTap({kind:'task',id:id,at:at})};
  });
  view.querySelectorAll('[data-undo]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-undo'),was=dec()[id];
      if(was&&was.hold){setHold(id,false);resetSync('idle');toast('Undone');render();readServer({force:true});return}
      if(!D.write_url){setLocalGuard(id,'undo','');setOfflineDec(id,null);setHold(id,false);toast('Undone');render();return}
      if(isArchivedOrPosted(id)){toast('Already posted or archived — not sent');return}
      sendTap({kind:'undo',id:id});
    };
  });
  view.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-go')}});
  view.querySelectorAll('[data-sync-now]').forEach(function(b){
    b.onclick=function(){
      if(!D.write_url){shareOfflineDecisions();return}
      if(SYNC.op)sendTap(Object.assign({},SYNC.op,{isRetry:true}));
      else readServer({force:true});
    };
  });
  view.querySelectorAll('[data-recheck]').forEach(function(b){
    b.onclick=function(){resetSync('idle');render();readServer({force:true})};
  });
  view.querySelectorAll('[data-confirm-save]').forEach(function(b){
    b.onclick=function(){
      if(SYNC.phase!=='confirm'||!SYNC.op)return;
      if(SYNC.confirmStep===1){
        /* Deliberate Tap 1 of 2: sends 0 POSTs, advances to Tap 2 with the exact same list */
        setSync({confirmStep:2});render();return;
      }
      /* Deliberate Tap 2 of 2: enters the ONE same sendTap() path and ONE same guard */
      var op=Object.assign({},SYNC.op,{isRetry:true});
      if(SYNC.confirmKind==='short')op.shortVerified={taps:2};
      else op.emptyVerified={reads:(SYNC.emptyCheck&&SYNC.emptyCheck.reads)||0,spanMs:(SYNC.emptyCheck&&SYNC.emptyCheck.spanMs)||0,taps:2};
      sendTap(op);
    };
  });
  view.querySelectorAll('[data-cancel-op]').forEach(function(b){b.onclick=function(){nextReqSeq();resetSync('idle');render()}});
  view.querySelectorAll('[data-refresh-feed]').forEach(function(b){b.onclick=function(){triggerRefresh()}});
}

/* ---------- DESIGN OPTIONS & ACCOUNTS SHEETS ---------- */
var THEMES={
  hull:{n:'Hull Teal + Gold',v:{bg:'#0c5770',deep:'#093647',panel:'#0e4a60',panel2:'#135c76',acc:'#f2c230',acc2:'#bfe0f2',grad:'linear-gradient(180deg,#f5cb45,#ecb92a)'}},
  steel:{n:'Slate + Copper',v:{bg:'#2c343c',deep:'#232a31',panel:'#36404a',panel2:'#43505c',acc:'#edb673',acc2:'#a9c6d8',grad:'linear-gradient(180deg,#edb673,#dd9f57)'}},
  carbon:{n:'Carbon + Lime',v:{bg:'#11161a',deep:'#0b0f12',panel:'#182026',panel2:'#212c34',acc:'#e2f25c',acc2:'#7df0d2'}},
  lagoon:{n:'Lagoon + Lime',v:{bg:'#0f5260',deep:'#062a32',panel:'#115763',panel2:'#15616f',acc:'#e2f25c',acc2:'#7df0d2'}},
  teal:{n:'Deep Teal + Mint',v:{bg:'#0b3640',deep:'#07242b',panel:'#104652',panel2:'#165867',acc:'#8df5b5',acc2:'#a8d8ff'}},
  graphite:{n:'Graphite + Sky',v:{bg:'#1d2228',deep:'#13171b',panel:'#262d35',panel2:'#303943',acc:'#6ab8ff',acc2:'#7df0d2'}}
};
function applyTheme(k){
  var t=THEMES[k]||THEMES.hull,r=document.documentElement.style;
  r.removeProperty('--grad');
  Object.keys(t.v).forEach(function(x){r.setProperty('--'+x,t.v[x])});
  r.setProperty('--fs',S('textsize','normal')==='large'?'18px':'16px');
  r.setProperty('--r',S('radius','round')==='soft'?'12px':'18px');
  var m=document.querySelector('meta[name=theme-color]');if(m)m.content=t.v.bg;
}
applyTheme(S('theme','hull'));
function designSheet(){
  var c=S('theme','hull'),sz=S('textsize','normal'),rad=S('radius','round');
  var h='<div class="grab"></div><h2>Design options</h2><div class="muted small" style="margin:4px 0 12px">Saved on this device.</div><div class="small" style="font-weight:700;color:var(--acc);margin-bottom:6px">COLOUR THEME</div><div class="themes">'+
    Object.keys(THEMES).map(function(k){var v=THEMES[k].v;return '<button type="button" class="'+(k===c?'on':'')+'" data-theme="'+k+'"><i><b style="background:'+v.bg+'"></b><b style="background:'+v.panel2+'"></b><b style="background:'+v.acc+'"></b><b style="background:'+v.acc2+'"></b></i>'+THEMES[k].n+'</button>'}).join('')+'</div>'+
    '<div class="small" style="font-weight:700;color:var(--acc);margin:10px 0 6px">TEXT SIZE</div><div class="themes"><button type="button" class="'+(sz==='normal'?'on':'')+'" data-sz="normal">Normal (16px)</button><button type="button" class="'+(sz==='large'?'on':'')+'" data-sz="large">Large (18px)</button></div>'+
    '<div class="small" style="font-weight:700;color:var(--acc);margin:10px 0 6px">CARD CORNERS</div><div class="themes"><button type="button" class="'+(rad==='round'?'on':'')+'" data-rad="round">Round (18px)</button><button type="button" class="'+(rad==='soft'?'on':'')+'" data-rad="soft">Soft (12px)</button></div><button type="button" class="btn full" id="closeD" style="margin-top:8px">Done</button>';
  $('sheet').innerHTML=h;$('ovl').hidden=false;$('closeD').onclick=function(){$('ovl').hidden=true};
  $('sheet').querySelectorAll('[data-theme]').forEach(function(b){b.onclick=function(){W('theme',b.getAttribute('data-theme'));applyTheme(b.getAttribute('data-theme'));designSheet()}});
  $('sheet').querySelectorAll('[data-sz]').forEach(function(b){b.onclick=function(){W('textsize',b.getAttribute('data-sz'));applyTheme(S('theme','hull'));designSheet()}});
  $('sheet').querySelectorAll('[data-rad]').forEach(function(b){b.onclick=function(){W('radius',b.getAttribute('data-rad'));applyTheme(S('theme','hull'));designSheet()}});
}
function accounts(){
  var b=(D&&D.brands)||[],max=D&&D.max_brands,h='<div class="grab"></div><h2>Your accounts</h2><div class="muted small" style="margin:4px 0 12px">'+(max?(b.length+' of '+max+' brands set up.'):(plural(b.length,'brand')+' shown.'))+'</div>'+
    b.map(function(x){var hasAcc=x.accounts&&Object.keys(x.accounts).length;return '<div class="acc"><div><span class="pill" style="background:'+esc(x.colour)+'">'+esc(x.name)+'</span><div class="small muted" style="margin-top:4px">'+esc(x.kind||'')+'</div></div>'+(hasAcc?PL.map(function(p){var hd=(x.accounts||{})[p];return '<span class="pf '+p+(hd?'':' off')+'" title="'+esc(hd||'not set up')+'">'+PA[p]+'</span>'}).join(''):'')+'</div>'}).join('');
  if(outside())h+='<h3 style="margin-top:16px">Device passcode</h3><div class="small muted" style="margin-top:4px">'+(S('pass','')?'Saved on this device. Approve and Bin can sync.':'Needed once on this device to send Approve and Bin.')+'</div><button class="btn ghost full" type="button" data-pass style="margin-top:8px">'+(S('pass','')?'Change passcode':'Enter passcode')+'</button>';
  h+='<button class="btn ghost full" type="button" id="openDesignFromAcc" style="margin-top:10px">Design options</button><button class="btn full" type="button" id="closeS" style="margin-top:10px">Close</button>';
  $('sheet').innerHTML=h;$('ovl').hidden=false;$('closeS').onclick=function(){$('ovl').hidden=true};$('openDesignFromAcc').onclick=designSheet;
}
$('ovl').onclick=function(e){if(e.target===$('ovl'))$('ovl').hidden=true};
$('accBtn').onclick=accounts;$('designBtn').onclick=designSheet;$('homeLogo').onclick=function(){location.hash='today'};$('refreshBtn').onclick=function(){triggerRefresh()};
if($('nextBtn'))$('nextBtn').onclick=function(){
  var go=readyNow().length?'approve':'calendar';if(cur()!==go){location.hash=go;return}
  var c=[].slice.call(view.querySelectorAll(go==='approve'?'.card.aq':'.sec')).filter(function(e){return e.getBoundingClientRect().top>180})[0];
  scrollTo({top:c?c.getBoundingClientRect().top+scrollY-110:0,behavior:'smooth'});
};
function triggerRefresh(){var rb=$('refreshBtn');if(rb)rb.classList.add('spinning');load(function(ok){if(rb)rb.classList.remove('spinning');toast(ok?'Feed updated':'Could not reach latest feed');checkAlerts()})}

document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-play-url]');if(b){e.preventDefault();openPlayer(b.getAttribute('data-play-url'),b.getAttribute('data-poster'));return}
  var br=e.target.closest&&e.target.closest('[data-brand]');if(br){filt=br.getAttribute('data-brand');W('brand',filt);render();scrollTo(0,0);return}
  var lt=e.target.closest&&e.target.closest('[data-late]');if(lt)selDay=lt.getAttribute('data-late');
  var jp=e.target.closest&&e.target.closest('[data-jump]');if(jp){var p=jp.getAttribute('data-jump').split('|');jump(p[0],p[1]||'');return}
  if(e.target.closest&&e.target.closest('[data-pass]'))askPass();
});

/* ---------- SHELL & NAVIGATION ---------- */
var ICON={today:'<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',approve:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M10 9.5v5l4-2.5z"/>',calendar:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',library:'<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',stats:'<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'};
var TABS=[['today','Today',vToday],['approve','Approve',vApprove],['calendar','Calendar',vCal],['library','Library',vLib],['stats','Growth',vStats]];
var SIDE=[
  ['today','Today',[]],
  ['approve','Approve',[]],
  ['calendar','Calendar',[['Upcoming 30-day','30-day plan'],['Posted log','Posted log'],['Made, never','Made, never posted']]],
  ['library','Library',[['Library clips','Clips'],['AI videos','AI videos'],['Albums','Albums'],['Songs','Songs']]],
  ['stats','Growth',[['Best times','Best times'],['Faces vs','Faces test'],['Views by','Views by account'],['Posts by platform','Platforms'],['Comments','Comments']]]
];
var SUB='',JT=0,JY=-1e9;
function cur(){var h=location.hash.slice(1);return TABS.some(function(t){return t[0]===h})?h:'today'}
function secOf(k){return k?[].filter.call(view.querySelectorAll('.sec'),function(e){return e.textContent.trim().indexOf(k)===0})[0]:null}
function keepY(fn){var y=window.scrollY;fn();window.scrollTo(0,y)}
function jump(t,k){
  var f=function(){
    var e=secOf(k),of=filt;
    if(!e&&k&&of!=='all'){filt='all';render();e=secOf(k);if(e){W('brand',filt);toast('Showing all accounts')}else{filt=of;render()}}
    if(e){var h=document.querySelector('.hd').offsetHeight;JY=Math.min(document.documentElement.scrollHeight-innerHeight,Math.max(0,e.getBoundingClientRect().top+scrollY-h-14));scrollTo(0,JY)}else scrollTo(0,0);
    SUB=e?k:'';JT=Date.now();side();
  };
  if(cur()!==t){location.hash=t;setTimeout(f,60)}else f();
}
addEventListener('scroll',function(){
  if(Date.now()-JT<500||innerWidth<1000||!D||(SUB&&Math.abs(scrollY-JY)<120))return;
  JY=-1e9;var c=cur(),best='',bt=-1e9;
  SIDE.forEach(function(g){if(g[0]===c)g[2].forEach(function(x){var e=secOf(x[0]);if(e){var t=e.getBoundingClientRect().top;if(t<240&&t>bt){bt=t;best=x[0]}}})});
  if(best!==SUB){SUB=best;side()}
},{passive:true});
function side(){
  var el=$('side');
  if(!el){
    el=document.createElement('nav');el.id='side';el.setAttribute('aria-label','Pages');document.body.appendChild(el);
    el.onclick=function(e){var b=e.target.closest('[data-side]');if(!b)return;var v=b.getAttribute('data-side');if(v==='acc'){accounts();return}if(v==='design'){designSheet();return}var p=v.split('|');jump(p[0],p[1]||'')};
  }
  var c=cur(),w=readyNow().length;
  el.innerHTML='<div class="sb"><span class="logo"><svg viewBox="0 0 24 24"><path d="M5 17V7l7 5-7 5zM13 17V7l7 5-7 5z"/></svg></span><b>Social Manager</b></div>'+
    SIDE.map(function(g){
      var a=g[0]===c;
      function bt(k,l,cl,ic){var on=a&&SUB===k;return '<button type="button" data-side="'+g[0]+'|'+k+'" class="'+cl+(on?' on':'')+'"'+(on?' aria-current="page"':'')+'>'+ic+l+(g[0]==='approve'&&!k&&w?'<em>'+w+'</em>':'')+'</button>'}
      return '<div class="grp'+(a?' act':'')+'">'+bt('',g[1],'mn','<svg viewBox="0 0 24 24">'+ICON[g[0]]+'</svg>')+g[2].map(function(x){return bt(x[0],x[1],'sbp','')}).join('')+'</div>';
    }).join('')+'<div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--line)"><button type="button" data-side="design"><svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>Design options</button><button type="button" data-side="acc"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5"/></svg>Accounts &amp; Passcode</button></div>';
}
function render(){
  view.setAttribute('data-tab',cur());hideSplash();if(!D)return;
  side();drawBanner();
  if($('nextBtn'))$('nextBtn').hidden=!(cur()==='approve'&&readyNow().filter(mine).length>1);
  var c=cur(),wq=readyNow().length,tk=openTasks().length;
  $('tabbar').innerHTML=TABS.map(function(t){var bd=t[0]==='approve'&&wq?wq:t[0]==='today'&&tk?tk:0;return '<button type="button" class="'+(t[0]===c?'on" aria-current="page':'')+'" data-t="'+t[0]+'"><svg viewBox="0 0 24 24">'+ICON[t[0]]+'</svg>'+t[1]+(bd?'<span class="bd">'+bd+'</span>':'')+'</button>'}).join('');
  $('tabbar').querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-t')}});
  $('seg').innerHTML=[['all','All']].concat((D.brands||[]).map(function(b){return [b.id,b.name]})).map(function(x){return '<button type="button" role="tab" aria-selected="'+(x[0]===filt?'true':'false')+'" class="'+(x[0]===filt?'on':'')+'" data-b="'+x[0]+'">'+esc(x[1])+'</button>'}).join('');
  $('seg').querySelectorAll('[data-b]').forEach(function(b){b.onclick=function(){filt=b.getAttribute('data-b');W('brand',filt);render()}});
  TABS.filter(function(t){return t[0]===c})[0][2]();fitClips();
  if(render.last!==c){view.classList.remove('enter');void view.offsetWidth;view.classList.add('enter');render.last=c}
}
/* Size each waiting clip so its buttons end just above the bottom bar (or the bottom of a computer window).
   The clip is only ever made smaller or larger as a whole: never cropped, never covered. */
function pageY(e){var y=0;while(e){y+=e.offsetTop;e=e.offsetParent}return y}
function fitClips(){
  var cards=view.querySelectorAll('.card.aq:not(.needs-check)'),phone=window.innerWidth<700,home=cur()==='today';
  var barY=document.documentElement.clientHeight-$('tabbar').offsetHeight;
  cards.forEach(function(card){card.style.removeProperty('--fit')});
  if(!phone){
    var all=999;cards.forEach(function(card,n){var fr=card.querySelector('.vframe:not(.is-land)'),b=card.querySelector('.bin-trigger');if(fr&&b&&(!n||pageY(card)===pageY(cards[0])))all=Math.min(all,fr.offsetHeight+barY-pageY(b)-b.offsetHeight-13)});
    if(all>=200&&all<270)cards.forEach(function(card){card.style.setProperty('--fit',Math.round(all)+'px')});
    return;
  }
  cards.forEach(function(card,n){
    var fr=card.querySelector('.vframe');if(!fr)return;
    var land=fr.classList.contains('is-land'),top=pageY(card),room=barY-(n?110:top),now=fr.offsetHeight;
    var wide=card.clientWidth-24,max=land?wide*fr.offsetHeight/fr.offsetWidth:(wide-163)*16/9,low=land?110:150,good=land?130:232;
    function end(q){var e=card.querySelector(q);return e?pageY(e)+e.offsetHeight-top:null}
    function set(h){card.style.setProperty('--fit',Math.round(h)+'px')}
    var pick=null;
    (home?['.vbar-row','.decide-main','.bin-trigger','.slot-box']:['.decide-main','.bin-trigger','.slot-box','.pills-row','.snd','.cap-box']).forEach(function(q,i){
      var e=end(q);if(e==null)return;var h=now+room-e-13;if(h>=(i>(home?0:1)?good:low))pick=Math.min(h,max);
    });
    if(pick!=null)set(pick);
    /* a button still cut by the bar (bigger phone text): move the fold to the gap above it */
    if(!n)card.querySelectorAll('.vbar-row button,.decide-main .btn,.bin-trigger').forEach(function(b){
      var y=pageY(b)-top;if(y<room&&y+b.offsetHeight>room){var h=fr.offsetHeight+room-y+5;if(h<=max)set(h)}
    });
  });
}
/* keep page content clear of the bottom dock when large text makes it taller */
function fitDock(){var h=$('tabbar').offsetHeight,r=document.documentElement.style;if(h)r.setProperty('--dock',h+'px');else r.removeProperty('--dock')}
if(window.ResizeObserver)new ResizeObserver(fitDock).observe($('tabbar'));
window.addEventListener('resize',fitDock);
var fitW=window.innerWidth;window.addEventListener('resize',function(){if(window.innerWidth!==fitW||scrollY<5){fitW=window.innerWidth;fitClips()}});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(D)fitClips()});
window.addEventListener('hashchange',function(){SUB='';$('ovl').hidden=true;commitSeen();render();scrollTo(0,0);readServer()});
if(window.matchMedia){var mqMob=window.matchMedia('(max-width:699px)');if(mqMob.addEventListener)mqMob.addEventListener('change',function(e){if(!e.matches)document.querySelectorAll('[data-mob-drawer]').forEach(function(d){d.open=true})})}

/* ---------- DATA NORMALISATION & FEED LOADING ---------- */
function norm(j){
  if(!j||typeof j!=='object')return null;
  var bmap={'Granite Storms':'gs','Redgum Revival':'rr','Granite Thunder':'rr','gt':'rr'};
  ['do_this_now','approve_queue','schedule','posted','ready_not_posted','comments_inbox','plan','clips','tips','making'].forEach(function(k){
    if(j[k]&&!Array.isArray(j[k]))j[k]=[];
    (j[k]||[]).forEach(function(x){
      if(!x)return;
      if(bmap[x.brand])x.brand=bmap[x.brand];
      if(x.preview_url&&!x.video_url)x.video_url=x.preview_url;
      if(x.thumb_url&&!x.cover)x.cover=x.thumb_url;
      if(x.platforms)x.platforms=x.platforms.map(pk);
      ['title','caption','why','text','song','note_from_ryan'].forEach(function(f){if(typeof x[f]==='string')x[f]=clean(x[f])});
    });
  });
  (j.brands||[]).forEach(function(b){
    if(typeof b.name==='string')b.name=clean(b.name);
    Object.keys(b.accounts||{}).forEach(function(k){b.accounts[k]=clean(b.accounts[k])});
  });
  var m=j.music||{};if(m.artist)m.artist=clean(m.artist);
  if(j.songs&&!Array.isArray(j.songs))j.songs=[];
  if(j.face_test&&typeof j.face_test!=='object')j.face_test=null;
  return j;
}
function renderLoadFailure(errTxt){
  hideSplash();
  var msg=String(errTxt||'Check your connection and try again').trim().replace(/[.!?]*$/,'')+'.';
  view.innerHTML='<section class="hero"><h1>Could not load <em>post list</em></h1><div class="oldn bad" role="alert"><div><b>Feed unavailable.</b> '+esc(msg)+' No cached copy is saved on this device yet.</div><button type="button" class="mini-btn" id="retryLoad">Try again</button></div></section>';
  var rb=$('retryLoad');if(rb)rb.onclick=function(){triggerRefresh()};
}
function validFeed(j){return !!(j&&typeof j==='object'&&!Array.isArray(j)&&(j.updated_at||Array.isArray(j.brands)||Array.isArray(j.approve_queue)||Array.isArray(j.schedule)||Array.isArray(j.plan)))}
function load(cb){
  if(LOADING){if(cb)cb(false);return}
  LOADING=true;
  fetchT('social_state.json?t='+Date.now(),{cache:'no-store'},5000)
    .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
    .then(function(j){
      if(!validFeed(j))throw new Error('Empty or invalid feed');
      LOADING=false;OFF=false;LOAD_ERR='';W('synced',Date.now());D=norm(j);W('cache',j);clearLegacyPending();render();
      if(D.write_url&&!needPass())readServer({force:true});
      if(cb)cb(true);
    })
    .catch(function(err){
      LOADING=false;OFF=true;LOAD_ERR=err&&err.timedOut?'Feed timed out':(err&&err.message?err.message:'No connection');
      if(!D){var c=S('cache',null);if(validFeed(c))D=norm(c)}
      if(D){clearLegacyPending();loadOfflineSrvView();render()}else renderLoadFailure(LOAD_ERR);
      if(cb)cb(false);
    });
}

/* ---------- ALERTS BANNER ---------- */
function alertList(j){
  var l=Array.isArray(j)?j:(j&&typeof j==='object'?(Array.isArray(j.alerts)?j.alerts:(j.id?[j]:[]).concat(Array.isArray(j.history)?j.history:[])):[]);
  var seen={},out=[];l.forEach(function(a){if(a&&a.id!=null&&!seen[a.id]){seen[a.id]=1;out.push(a)}});
  return out.sort(function(a,b){return String(b.at||'').localeCompare(String(a.at||''))});
}
function drawBanner(){
  var b=bannerOn(),el=$('banner');if(!el)return;
  if(!b){el.hidden=true;el.innerHTML='';return}
  var ms=parseUpdated(b.at||''),meta=isFinite(ms)?('From '+dlabel(sydParts(ms).date)+', '+t12(sydParts(ms).time)+' SYD'):'',tt=safeText(b.title),sh=safeText(b.short);if(sh===tt)sh='';
  el.hidden=false;el.innerHTML='<div class="bn-t">'+(meta?'<span class="bn-meta">'+esc(meta)+'</span>':'')+'<b>'+esc(tt)+'</b>'+(sh?'<span>'+esc(sh)+'</span>':'')+'</div><button type="button" class="bn-x" id="bnX" aria-label="Dismiss notice">✕</button>';
  $('bnX').onclick=function(e){if(e)e.stopPropagation();W('banner_off',b.id);drawBanner();refreshNew()};
}
function checkAlerts(cb){
  fetchT('alerts.json?t='+Date.now(),{cache:'no-store'},5000).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    var l=alertList(j),first=S('alerts_seen',null)===null,seen=S('alerts_seen',[]);ALERTS=l.slice(0,20);W('alerts_cache',ALERTS);
    var fresh=l.filter(function(a){return seen.indexOf(String(a.id))<0&&!a.quiet});if(first&&fresh.length>1)fresh=fresh.slice(0,1);
    fresh.slice().reverse().forEach(function(a){W('banner',{id:String(a.id),title:safeText(a.title||'Update'),short:safeText(a.short||a.text||''),at:a.at||''});drawBanner();refreshNew()});
    l.forEach(function(a){if(seen.indexOf(String(a.id))<0)seen.push(String(a.id))});W('alerts_seen',seen.slice(-200));if(cb)cb(fresh.length);
  }).catch(function(){if(cb)cb(0)});
}

if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(function(){});
window.addEventListener('online',function(){load();checkAlerts()});
drawBanner();
if($('banner'))$('banner').onclick=function(e){if(!e.target.closest||!e.target.closest('#bnX'))location.hash='approve'};
load();checkAlerts();
setInterval(load,5*60*1000);setInterval(checkAlerts,15*60*1000);
(function(){
  var y0=null,pt=$('ptr'),go=false;
  document.addEventListener('touchstart',function(e){y0=(scrollY<=0&&$('ovl').hidden)?e.touches[0].clientY:null;go=false},{passive:true});
  document.addEventListener('touchmove',function(e){if(y0==null)return;var dy=e.touches[0].clientY-y0;go=dy>80;pt.textContent=go?'Let go to refresh':'Pull to refresh';pt.className=dy>20?'show':''},{passive:true});
  document.addEventListener('touchend',function(){if(y0==null)return;y0=null;if(go){pt.textContent='Refreshing…';load(function(ok){pt.className='';toast(ok?'Feed updated':'Offline · saved copy');checkAlerts()})}else pt.className=''},{passive:true});
})();
document.addEventListener('visibilitychange',function(){if(document.hidden)commitSeen();else{load();checkAlerts()}});
window.addEventListener('pagehide',commitSeen);
})();

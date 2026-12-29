(function(){'use strict';
var D=null,view=document.getElementById('view');
var PN={facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube',x:'X'},PA={facebook:'FB',instagram:'IG',tiktok:'TT',youtube:'YT',x:'X'},PL=['facebook','instagram','tiktok','youtube','x'];
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function S(k,d){try{var v=localStorage.getItem('sm.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}}
function W(k,v){try{localStorage.setItem('sm.'+k,JSON.stringify(v))}catch(e){}}
function toast(m){var t=$('toast');t.textContent=m;t.className='show';clearTimeout(toast.h);toast.h=setTimeout(function(){t.className=''},2400)}
function n(x){if(x==null||x==='')return '–';x=+x;return x>=1e6?(x/1e6).toFixed(1).replace('.0','')+'M':x>=1e4?Math.round(x/1e3)+'K':x>=1e3?(x/1e3).toFixed(1).replace('.0','')+'K':String(x)}
function brand(id){return (D.brands||[]).filter(function(b){return b.id===id})[0]||{name:id,colour:'#2C5A6E'}}
function bpill(id){var b=brand(id);return '<span class="pill" style="background:'+esc(b.colour)+'">'+esc(b.name)+'</span>'}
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
/* Holds stay on this phone: they are never sent, so they never count as a decision to sync. */
function sentIds(){var d=dec();return Object.keys(d).filter(function(k){return !d[k].hold})}
function setDec(id,v){var d=dec();if(v)d[id]=v;else delete d[id];W('decisions',d)}
function doneTasks(){return S('done',{})}

/* Gate & persistent bin tracking */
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
function pic(a){var u=(a&&(a.cover||a.image_url))||'';return hasValidThumb(u)?u:''}
function whenTxt(w){var m=String(w||'').match(/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)/);if(m)return dlabel(m[1])+', '+t12(m[2]);m=String(w||'').match(/^(\d{4}-\d\d-\d\d)$/);if(m)return dlabel(m[1]);return w?String(w):'Day and time not set yet'}
function resBadge(a){var w=+a.width,h=+a.height;if(!(w&&h)){var m=String((a.checks||{}).resolution||'').match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);if(m){w=+m[1];h=+m[2]}}
  if(!(w&&h))return '';var big=Math.max(w,h),sm=Math.min(w,h);return big>=3000||sm>=2000?'4K':sm>=700?'HD':''}
function liveQ(){var d=dec();return (D.approve_queue||[]).filter(function(a){return !d[a.id]&&['posted','approved','binned','set_aside'].indexOf(a.status)<0&&!isBinned(a)})}
function waiting(){return liveQ().filter(passed)}
function aiChk(){return liveQ().filter(function(a){return !passed(a)&&mine(a)&&a.ai&&a.video_url}).length}
function fixingN(){return liveQ().filter(function(a){return !passed(a)&&mine(a)}).length}
function openTasks(){var d=doneTasks();return (D.do_this_now||[]).filter(function(t){return !d[t.id]&&t.status!=='done'})}

/* Seen / New markers */
var SHOWN={};
function seenSet(){var s=S('seen',null);if(s===null){s=[];if(S('synced',0)||Object.keys(S('decisions',{})).length)s=['aq-01','aq-02','aq-03','aq-04','aq-05','task-001','task-002','task-003'];W('seen',s)}return s}
function isNew(id){return seenSet().indexOf(id)<0}
function mark(id){if(isNew(id))SHOWN[id]=1;return isNew(id)}
function commitSeen(){var k=Object.keys(SHOWN);if(!k.length)return;var s=seenSet();k.forEach(function(x){if(s.indexOf(x)<0)s.push(x)});W('seen',s.slice(-400));SHOWN={}}
function newPill(id){return mark(id)?'<span class="newp">New</span>':''}
function newCounts(){var wq=waiting().filter(mine).filter(function(a){return isNew(a.id)}).length,tk=openTasks().filter(mine).filter(function(t){return isNew(t.id)}).length;return {approve:wq,today:tk}}
function clean(t){return String(t==null?'':t).replace(/Redgum Revival/gi,'Granite Thunder').replace(/@?redgum\.?revival/gi,'@granitethundermusic')}
function dshort(at){var m=String(at||'').match(/^(\d{4})-(\d\d)-(\d\d)/);return m?(+m[3])+' '+MON[+m[2]-1]:''}
function plural(k,w){return k+' '+w+(k===1?'':'s')}

var ALERTS=S('alerts_cache',[]);
function refreshNew(){var c=document.querySelector('.card.wnew');if(!c||cur()!=='today')return;var sec=c.previousElementSibling,t=document.createElement('div');t.innerHTML=whatsNew();if(sec&&sec.classList.contains('sec'))sec.remove();c.replaceWith.apply(c,Array.prototype.slice.call(t.childNodes))}
function bannerOn(){var b=S('banner',null);return b&&S('banner_off','')!==b.id&&cur()==='today'?b:null}
function whatsNew(){var bn=bannerOn(),l=(Array.isArray(ALERTS)?ALERTS:[]).filter(function(a){return a&&a.title&&!(bn&&String(a.id)===String(bn.id))}).slice(0,5);
  return '<div class="sec"><span class="stitle">What\'s new</span>'+(l.length?'<small>latest '+l.length+'</small>':'')+'</div><div class="card wnew"><div class="body">'+(l.map(function(a){return '<div class="li"><div class="tm wd">'+esc(dshort(a.at))+'</div><div class="grow"><h3>'+esc(clean(a.title))+'</h3>'+(a.short?'<div class="small muted">'+esc(clean(a.short))+'</div>':'')+'</div></div>'}).join('')||'<div class="empty">Nothing new yet.</div>')+'</div></div>'}

/* ---------- 1-TAP FULL SCREEN PLAYER (CLEAN VIDEO STAGE) ---------- */
function openPlayer(url,poster){
  var old=document.getElementById('player');if(old)old.remove();
  var o=document.createElement('dialog');
  o.id='player';o.setAttribute('open','');
  o.innerHTML='<div class="p-topbar"><button type="button" class="p-native" id="pNative">⛶ Native Full Screen</button><button type="button" class="p-close" id="pClose">✕ Close</button></div><div class="p-stage"><video id="pVid" src="'+esc(url)+'" poster="'+esc(poster||'')+'" controls autoplay playsinline></video></div>';
  document.body.appendChild(o);
  var v=o.querySelector('#pVid');
  if(v){v.muted=false;var pr=v.play();if(pr&&pr.catch)pr.catch(function(){});}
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
function closePlayer(){
  var o=document.getElementById('player');if(!o)return;
  var v=o.querySelector('video');if(v)try{v.pause()}catch(e){}
  o.remove();
  if(history.state&&history.state.player)history.back();
}
window.addEventListener('popstate',function(){var o=document.getElementById('player');if(o){var v=o.querySelector('video');if(v)try{v.pause()}catch(e){}o.remove()}});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closePlayer()});
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-play-url]');
  if(b){e.preventDefault();openPlayer(b.getAttribute('data-play-url'),b.getAttribute('data-poster'));return}
  var br=e.target.closest&&e.target.closest('[data-brand]');
  if(br){filt=br.getAttribute('data-brand');W('brand',filt);render();scrollTo(0,0);return}
  var lt=e.target.closest&&e.target.closest('[data-late]');
  if(lt)selDay=lt.getAttribute('data-late');
});
window.addEventListener('hashchange',function(){var o=document.getElementById('player');if(o)o.remove()});

/* ---------- SHARED HELPERS ---------- */
var UNDO=[];
function clipFor(r){var t=String(r.title||'').toLowerCase().trim();return (D.clips||[]).filter(function(c){return hasVideo(c)&&((r.code&&c.code===r.code)||String(c.title||'').toLowerCase().trim()===t)})[0]||(D.approve_queue||[]).filter(function(a){return hasVideo(a)&&((r.clip_id&&a.clip_id===r.clip_id)||String(a.title||'').toLowerCase().trim()===t)})[0]||null}
function bookedAhead(){var now=new Date();return planRows().filter(function(r){return r.status==='booked'&&r.time&&new Date(r.date+'T'+r.time)>now})}
function when(r){return (r.date===today()?'Today':r.date===addDays(today(),1)?'Tomorrow':dow(r.date)+' '+(+r.date.slice(8)))+', '+t12(r.time)}
function platName(r){var k=pk(r.platform);return PN[k]||r.platform}
function late(s){var t=today();return !!s.date&&(s.date<t||(s.date===t&&!!s.time&&new Date(s.date+'T'+s.time)<=new Date()))}
function parseUpdated(s){
  if(!s)return NaN;
  var str=String(s).trim();
  var m=str.match(/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)(?::(\d\d))?(?:\.\d+)?(?:\s*(AEDT|AEST|UTC|GMT|Z|[+-]\d\d:?\d\d))?$/i);
  if(m){
    var tz=m[4]?m[4].toUpperCase():'';
    var off=tz==='AEDT'?'+11:00':tz==='AEST'?'+10:00':(tz==='UTC'||tz==='GMT'||tz==='Z')?'Z':(tz?tz:'');
    var t=Date.parse(m[1]+'T'+m[2]+':'+(m[3]||'00')+off);
    if(!isNaN(t))return t;
  }
  var t2=Date.parse(str);
  return isNaN(t2)?NaN:t2;
}
function mediaDims(a){
  var w=+(a&&a.width),h=+(a&&a.height);
  if(!(w&&h)){
    var rs=String(((a&&a.checks)||{}).resolution||'');
    var m=rs.match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);
    if(m){w=+m[1];h=+m[2]}
  }
  return (w>0&&h>0)?{w:w,h:h,land:w>h}:{w:9,h:16,land:false};
}
function vFrameAttrs(a){
  var dm=mediaDims(a);
  return 'class="vframe'+(dm.land?' is-land':'')+'" style="--ar:'+dm.w+'/'+dm.h+'"';
}
function fitLoadedVideos(){
  view.querySelectorAll('.vframe video').forEach(function(v){
    var sync=function(){
      if(v.videoWidth>0&&v.videoHeight>0){
        var fr=v.parentElement;
        if(fr&&fr.classList.contains('vframe')){
          fr.style.setProperty('--ar',v.videoWidth+'/'+v.videoHeight);
          fr.classList.toggle('is-land',v.videoWidth>v.videoHeight);
        }
      }
    };
    if(v.readyState>=1)sync();
    v.addEventListener('loadedmetadata',sync,{once:true});
  });
}
function oldDays(){var t=parseUpdated(D&&D.updated_at);if(!isFinite(t))return 0;var d=Math.floor((Date.now()-t)/864e5);return isFinite(d)&&d>0?d:0}
function oldNote(){var n=oldDays();if(!isFinite(n)||n<1)return '';var raw=String((D&&D.updated_at)||''),dm=raw.match(/^(\d{4}-\d\d-\d\d)/),tm=raw.match(/(\d\d:\d\d)/);var w=(dm?dow(dm[1]):'')+(tm?' '+t12(tm[1]):'');return '<div class="oldn"><b>This post list is '+(n===1?'over a day':'over '+n+' days')+' old.</b>'+(w?' Updated '+w.trim()+'.':'')+'</div>'}
function stale(){var t=parseUpdated(D&&D.updated_at);return isFinite(t)&&Date.now()-t>216e5}
function lateOnes(){return (D.schedule||[]).filter(function(s){return mine(s)&&(s.status==='approved'||s.status==='booked')&&s.date>=addDays([today(),String(D.updated_at||today()).slice(0,10)].sort()[0],-1)&&late(s)})}
var DEFT={tiktok:5,instagram:4,facebook:4,youtube:3,x:7};
function target(p){var c=(D.cadence_per_week||{})[p];if(Array.isArray(c))c=c[0];c=+c;return c>0?c:DEFT[p]}
function weekPosts(){var ws=weekStart(today()),we=addDays(ws,6);return (D.posted||[]).filter(function(p){return mine(p)&&p.date>=ws&&p.date<=we})}
function weekByPlat(){var c={};weekPosts().forEach(function(p){(p.platforms||[]).forEach(function(x){c[x]=(c[x]||0)+1})});return c}
function weekViews(){var wp=weekPosts(),has=wp.some(function(p){return +p.views>0});return has?wp.reduce(function(a,p){return a+(+p.views||0)},0):null}
function topViews(){return (D.posted||[]).filter(mine).reduce(function(a,p){return Math.max(a,+p.views||0)},0)||null}
function brandsIn(){return (D.brands||[]).filter(function(b){return filt==='all'||b.id===filt})}
function ago(t){var m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
function kpi(wq){var wp=weekPosts(),v=weekViews(),bp=topViews(),fx=fixingN();
  return '<div class="mini"><div><b>'+wp.length+'</b><span>posted this week</span></div><div><b>'+(v==null?(bp?n(bp):'–'):n(v))+'</b><span>'+(v==null?(bp?'best post views':'views, none yet'):'views this week')+'</span></div><div class="'+(wq?'amber':'')+'"><b>'+wq+'</b><span>to approve'+(fx?' · '+fx+' checking':'')+'</span></div></div>'}
function cadence(){var by=weekByPlat(),nb=brandsIn().length||1;
  return PL.map(function(p){var c=by[p]||0,t=target(p)*nb;return '<div class="bar"><span>'+PN[p]+'</span><span class="tr'+(c<t?' lo':'')+'"><i style="width:'+Math.min(100,c/t*100)+'%"></i></span><b>'+c+' of '+t+'</b></div>'}).join('')+'<div class="small muted" style="margin-top:8px">'+plural(PL.reduce(function(a,p){return a+(by[p]||0)},0),'post')+' from '+plural(weekPosts().length,'clip')+' this week (Mon–Sun) against goal.</div>'}
/* Clip files the feed still names but which are no longer in media/ (cover + video). Never requested, so no 404s.
   Anything else that turns out to be missing is caught once by the image error handler below and remembered for a day. */
var NOT_IN_REPO=["q_g11_01","q_g11_02","q_g11_03","q_g11_04","q_g11_05","q_g11_06","q_g11_yt","q_g12_03","q_g15_t2_buildingtowers","w_b01","w_b02","w_b04","w_b06","w_comp","w_dog","w_flash","w_red","w_violet"];
var GONE_FOR=864e5;
function mediaKey(u){return String(u||'').replace(/[?#].*$/,'').replace(/^\.?\//,'')}
function fileGone(u){var k=mediaKey(u),m=k.match(/^media\/([\w-]+)\.\w+$/);if(m&&NOT_IN_REPO.indexOf(m[1])>=0)return true;var t=S('gone',{})[k];return !!t&&Date.now()-t<GONE_FOR}
function hasValidThumb(u){return !!u&&!fileGone(u)}
function hasVideo(c){return !!(c&&c.video_url)&&!fileGone(c.video_url)}
var NOPIC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4zM4 15l4-4 4 4 3-3 5 5"/></svg>';
function noPic(cls){return '<span class="nopic'+(cls?' '+cls:'')+'">'+NOPIC+'</span>'}
function thumb(u,cls,alt){return hasValidThumb(u)?'<img'+(cls?' class="'+cls+'"':'')+' src="'+esc(u)+'" alt="'+esc(alt||'')+'">':noPic(cls)}
document.addEventListener('error',function(e){var i=e.target;if(!i||i.tagName!=='IMG'||!navigator.onLine)return;
  var k=mediaKey(i.getAttribute('src'));if(!/^media\//.test(k))return;
  var g=S('gone',{});g[k]=Date.now();W('gone',g);var t=document.createElement('template');t.innerHTML=noPic(i.className);i.replaceWith(t.content)},true);
function item(s){var st=(s.status==='approved'||s.status==='booked')&&late(s)?'<span class="stt nc">Not confirmed</span>':s.status==='posted'?'<span class="stt tick">Posted ✓</span>':s.status==='held'?'<span class="stt" style="color:var(--mid)">Waiting for OK</span>':s.status==='approved'?'<span class="stt tick">Approved</span>':s.status==='booked'?'<span class="stt tick">Booked</span>':'<span class="stt muted">Planned</span>';
  return '<div class="li"><div class="tm">'+(s.date===today()?esc(t12(s.time)):esc(dow(s.date))+'<br>'+esc(t12(s.time)))+'</div>'+(s.cover?thumb(s.cover,'th'):'')+'<div class="grow"><div class="bl">'+bpill(s.brand)+st+'</div><h3 style="margin:6px 0">'+esc(s.title)+'</h3>'+plats(s.platforms)+'</div></div>'}

/* ---------- TODAY (Dark Card + Crisp NOW/NEXT + Clean Video Deck) ---------- */
function deckCard(a){
  var sl=soundLine(a),still=a.kind==='still'||!a.video_url,rb=resBadge(a);
  return '<div class="cd" id="deck" data-id="'+esc(a.id)+'">'+
    '<div class="vstage"'+(still?'':' data-play-url="'+esc(a.video_url)+'" data-poster="'+esc(pic(a))+'"')+'>'+
      '<div '+vFrameAttrs(a)+'>'+
      (still?'<img src="'+esc(pic(a))+'" alt="'+esc(a.title)+'">':'<video src="'+esc(a.video_url)+'" poster="'+esc(pic(a))+'" muted autoplay loop playsinline preload="metadata"></video>')+
      '</div>'+
    '</div>'+
    '<div class="vprog"><i></i></div>'+
    (still?'':'<div class="vbar-row"><button type="button" class="fs-btn" data-play-url="'+esc(a.video_url)+'" data-poster="'+esc(pic(a))+'">⛶ Full Screen</button><button type="button" class="snd-btn" id="deckMute" aria-label="Toggle sound">🔇 Sound</button></div>')+
    '<div class="vmeta">'+
      '<div class="pills-row">'+bpill(a.brand)+'<span class="pill pass">✓ Passed checks</span>'+(a.ai?'<span class="pill ai">AI label on</span>':'<span class="pill noai">Real footage</span>')+(rb?'<span class="res">'+rb+'</span>':'')+'<span class="pill dur">'+(still?'Picture':(a.seconds||'')+' s')+'</span>'+newPill(a.id)+'</div>'+
      '<h3>'+esc(a.title)+'</h3>'+
      (sl?'<div class="snd">'+esc(sl)+'</div>':'')+
      '<div class="subline">'+plats(a.platforms)+'</div>'+
    '</div>'+
  '</div>';
}

function stageBigClean(){
  var r=bookedAhead().filter(clipFor)[0],c=r&&clipFor(r);
  if(!c)c=(D.clips||[]).filter(function(x){return mine(x)&&hasVideo(x)})[0];
  if(!c)return '';
  var w=r?when(r):'Latest clip';
  return '<div class="nextup-clean"><div class="nt"><span>'+(r?'Next booked clip':'From your library')+'</span>'+(r?'<i>'+esc(platName(r))+'</i>':'')+'</div>'+
    '<div class="vstage" data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"><div '+vFrameAttrs(c)+'><video src="'+esc(c.video_url)+'" poster="'+esc(pic(c))+'" muted autoplay loop playsinline preload="metadata"></video></div></div>'+
    '<div class="vbar-row"><button type="button" class="fs-btn" data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'">⛶ Watch Full Screen</button></div>'+
    '<div class="ncap"><strong>'+esc(w)+'</strong><b>'+esc(c.title)+'</b><span class="subline">'+esc((r?platName(r)+' · ':'')+brand(c.brand).name)+'</span></div></div>';
}

function vTile(c,sub){
  var play=hasVideo(c),at=' data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"',im=pic(c)?thumb(pic(c),'',c.title):noPic();
  return '<div class="vtile">'+
    (play?'<button type="button" class="vthumb"'+at+' aria-label="Watch '+esc(c.title)+' full screen">'+im+'</button>':'<div class="vthumb is-gone">'+im+'</div>')+
    '<div class="vinfo"><b>'+esc(clean(c.title))+'</b><i>'+esc(sub)+'</i>'+(play?'<button type="button" class="fs-mini"'+at+'>⛶ Full Screen</button>':'<span class="nofile">Preview no longer stored here</span>')+'</div>'+
  '</div>';
}

function isPhoneHome(){return typeof window!=='undefined'&&window.innerWidth<=700}
function platChips(){var by=weekByPlat(),nb=brandsIn().length||1;
  return '<span class="pchips">'+PL.map(function(p){var c=by[p]||0,t=target(p)*nb;return '<span class="pchip"><b>'+PA[p]+'</b> '+c+'/'+t+'</span>'}).join('')+'</span>'}
function weekBand(){
  var bk=bookedAhead(),td=today(),ds=[];for(var i=0;i<7;i++)ds.push(addDays(td,i));
  var wk=bk.filter(function(r){return r.date<=addDays(td,7)});
  var head=wk.length?plural(wk.length,'post')+' booked, next 7 days':'Nothing booked for the next 7 days';
  var sub=wk.length?'Next: '+when(wk[0])+' · '+platName(wk[0]):'Open Calendar to view 30-day plan';
  var inner='<section class="wkb"><h2>'+head+'</h2><div class="dcs">'+
    ds.map(function(d){var r=wk.filter(function(x){return x.date===d});
      return '<div class="dc'+(r.length?'':' nil')+'"><div class="dh"><b>'+(d===td?'Today':esc(dow(d)))+'</b><span>'+(+d.slice(8))+' '+MON[+d.slice(5,7)-1]+'</span></div>'+
        (r.length?r.map(function(x){var c=clipFor(x),t='<span><b>'+esc(t12(x.time)+' · '+platName(x))+'</b><em>'+esc(x.title)+'</em></span>';
          return (c&&pic(c))?'<button class="dr" data-play-url="'+esc(c.video_url)+'" data-poster="'+esc(pic(c))+'"><img src="'+esc(pic(c))+'" alt="">'+t+'</button>':'<div class="dr"><i class="noimg">'+esc(PA[pk(x.platform)]||'')+'</i>'+t+'</div>'}).join(''):'<p class="small muted">Nothing booked</p>')+'</div>'}).join('')+
    '</div><button class="wall" data-go="calendar">'+(bk.length?'See all '+bk.length+' in Calendar':'Open Calendar')+'</button></section>';
  return '<details class="mob-drawer mob-week" data-mob-drawer'+(isPhoneHome()?'':' open')+'><summary class="mob-sum"><span class="ms-main"><b>Next 7 days</b><small>'+esc(sub)+'</small></span><span class="ms-badge">'+(wk.length?wk.length+' booked':'0 booked')+'</span><i class="ms-chev" aria-hidden="true"></i></summary><div class="mob-body">'+inner+'</div></details>';
}

function doors(w){
  var td=today(),bk=bookedAhead(),mx=1,ct=[];for(var i=0;i<7;i++){var d=addDays(td,i),k=bk.filter(function(r){return r.date===d}).length;mx=Math.max(mx,k);ct.push([dow(d).slice(0,2),k])}
  var th=[];(D.clips||[]).filter(mine).forEach(function(c){if(th.length<4&&pic(c))th.push(pic(c))});
  var best=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views})[0];
  function dr(go,top,t,p){return '<button class="door" data-go="'+go+'"><div class="dtp">'+top+'</div><h3>'+t+'</h3><p>'+p+'</p></button>'}
  return '<section class="doors"><h2>Jump to</h2><div class="drs">'+
    dr('approve','<div class="two"><span><b>'+(w||fixingN())+'</b>'+(w?'ready to approve':'being checked')+'</span></div>','Approve',w?'Watch full screen, then approve or bin.':'Nothing waiting right now.')+
    dr('calendar','<div class="bars">'+ct.map(function(c){return '<i style="--h:'+Math.round(c[1]/mx*100)+'%"><b>'+(c[1]||'')+'</b><u></u><s>'+c[0]+'</s></i>'}).join('')+'</div>','Calendar',bk.length+' booked + 30-day plan.')+
    dr('library','<div class="ths">'+th.map(function(x){return '<img src="'+esc(x)+'" alt="">'}).join('')+'</div>','Library',songCount()+' songs & all storm/AI clips.')+
    dr('stats','<div class="two sand"><span><b>'+(best?n(best.views):(D.posted||[]).filter(mine).length)+'</b>'+(best?'views on best post':'posts out')+'</span></div>','Growth','What is working & best days.')+
  '</div></section>';
}

function taskKind(t){return t.button||(t.open?'open':t.save_url?'save':t.caption?'copy':'done')}
function taskCard(t){var k=taskKind(t),btn='',tick='';
  if(k==='open')btn='<a class="btn brass" href="'+esc(t.open)+'">Open '+esc(t.open_label||'link')+'</a>';
  else if(k==='save')btn='<a class="btn brass" href="'+esc(t.save_url)+'">Save video</a>';
  else if(k==='copy')btn='<button class="btn brass" data-copy="'+esc(t.caption)+'">Copy caption</button>';
  else btn='<button class="btn brass" data-done="'+esc(t.id)+'">Done</button>';
  if(k!=='done')tick='<button class="tick44" data-done="'+esc(t.id)+'" aria-label="Mark as done">✓<span>Done</span></button>';
  return '<div class="card task" id="t-'+esc(t.id)+'"><div class="body"><div class="tmeta">'+bpill(t.brand)+'<span class="mins">⏱ '+(t.minutes||5)+' min</span>'+newPill(t.id)+(t.priority==='high'?'<span class="hp">Top job</span>':'')+'</div><h2>'+esc(t.title)+'</h2><div class="muted small">'+esc(t.why)+'</div>'+(t.cover&&k==='save'?thumb(t.cover,'tcov'):'')+'<div class="acts">'+btn+tick+'</div></div></div>'}

function pillars(up){
  var reels=up.filter(function(s){return (s.platforms||[]).some(function(p){return p!=='x'})}).length,ai=(D.ai_videos||[]).filter(mine).length,songs=songCount();
  return '<div class="pil"><button data-go="calendar"><span class="k">Posts</span><b>'+up.length+' coming up</b><span class="s">'+(up.length-reels)+' on X · '+reels+' on other apps</span></button>'+
  '<button data-go="library"><span class="k">Music &amp; AI</span><b>'+ai+' AI video'+(ai===1?'':'s')+'</b><span class="s">'+(aiChk()?aiChk()+' checking · ':'')+songs+' songs</span></button></div>'}

function vToday(){
  var tasks=openTasks().filter(mine),wq=waiting().filter(mine),td=today(),allq=(D.approve_queue||[]).filter(mine),dc=dec();
  var up=(D.schedule||[]).filter(function(s){return mine(s)&&(s.date>td||(s.date===td&&(!s.time||new Date(s.date+'T'+s.time)>new Date())))}).sort(function(a,b){return (a.date+a.time).localeCompare(b.date+b.time)});
  var dt=doneTasks(),doneN=Object.keys(dt).filter(function(k){return String(dt[k]).slice(0,10)===td}).length+Object.keys(dc).filter(function(k){return String(dc[k].at||'').slice(0,10)===td}).length;
  var tot=doneN+tasks.length+wq.length,pct=tot?Math.round(doneN/tot*100):100;
  var bk=bookedAhead(),b0=bk[0],need=tasks.length+wq.length,lateN=lateOnes().length;

  var nowTitle=wq.length?plural(wq.length,'clip')+' waiting for your OK':tasks.length?plural(tasks.length,'job')+' to finish':lateN?plural(lateN,'post')+' to confirm':'All clear — nothing waiting';
  var nowSub=wq.length?'Tap any clip to watch clean full screen, then Approve or Bin.':tasks.length?'Quick jobs ready below.':'New clips show up automatically once they pass checks.';
  var nextTitle=b0?b0.title:'Open 30-day plan';
  var nextSub=b0?when(b0)+' · '+platName(b0)+' · '+brand(b0.brand).name:'See upcoming slots & booked posts.';

  var lates=lateOnes();
  var nclHtml=lates.length?'<button class="ncl" data-go="calendar" data-late="'+esc(lates[lates.length-1].date)+'"><span>'+plural(lates.length,'post')+' not confirmed</span><em>See '+(lates.length===1?'it':'them')+' in Calendar →</em></button>':'';
  var h='<div class="today-grid"><section class="hero">'+
    '<div class="dk"><div class="ring" style="--p:'+pct+'"><div>'+(tot?'<b>'+doneN+'/'+tot+'</b>':'<b>✓</b>')+'</div></div><div><b class="st">'+(tot?doneN+' of '+tot+' done today':'All clear')+'</b><div class="sub">'+esc(dlabel(td,true))+'</div></div><div class="syn'+(OFF||stale()?' off':'')+'"><i></i>'+updTxt()+'</div></div>'+
    oldNote()+
    '<h1>'+(need?esc(plural(wq.length||tasks.length,wq.length?'clip':'job'))+' <em>ready for you</em>':'Everything <em>on track</em>')+'</h1>'+
    nclHtml+
    '<div class="nn-block">'+
      '<button class="nn-row now" data-go="'+(wq.length?'approve':'calendar')+'"><span class="nn-tag"><i class="nn-dot"></i>NOW</span><span class="nn-text"><strong>'+esc(nowTitle)+'</strong><small>'+esc(nowSub)+'</small></span><span class="nn-arr">→</span></button>'+
      '<button class="nn-row is-next" data-go="calendar"><span class="nn-tag">NEXT</span><span class="nn-text"><strong>'+esc(nextTitle)+'</strong><small>'+esc(nextSub)+'</small></span><span class="nn-arr">→</span></button>'+
    '</div>'+
    kpi(wq.length)+
  '</section>';

  /* Right column on desktop / directly below on phone: Clean Swipe Deck or Next Booked Clip */
  h+='<div class="deckwrap">';
  if(wq.length){
    var a0=wq[0];
    h+='<div class="lab">Quick decide<small>1 of '+wq.length+'</small></div><div class="swipe-hint" id="swHint"></div>'+deckCard(a0)+
    '<div class="dacts"><button class="no" data-sw="bin" aria-label="Bin">✕</button><button class="un" data-sw="undo" aria-label="Undo"'+(UNDO.length?'':' disabled')+'>↺</button><button class="yes" data-sw="ok" aria-label="Approve">✓</button></div>'+
    '<button class="dlink" data-go-aq="'+esc(a0.id)+'">See full details &amp; captions in Approve</button>';
  }else{
    if(UNDO.length)h+='<div class="dacts"><button class="un" data-sw="undo" aria-label="Undo">↺</button></div><div class="small muted" style="text-align:center;margin-bottom:10px">All decided. Tap ↺ to undo.</div>';
    h+=stageBigClean();
  }
  h+='</div>';
  h+=doors(wq.length)+'</div>';

  var dn=sentIds().filter(function(k){return allq.some(function(a){return a.id===k})}).length;
  if(dn)h+='<div class="sendline">'+(D.write_url?(S('sent_at','')?'✓ '+dn+' decision'+(dn>1?'s':'')+' synced':'Syncing your decisions…'):'<button class="btn brass full" id="sendDec2">Send '+dn+' decision'+(dn>1?'s':'')+'</button>')+'</div>';

  h+=weekBand();

  var best=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views})[0];
  var tips=(D.tips||[]).filter(function(t){return filt==='all'||t.brand==='all'||t.brand===filt});
  var mob=isPhoneHome(),wkTot=PL.reduce(function(a,p){return a+(weekByPlat()[p]||0)},0);

  /* Balanced 2-column desktop grid (ZERO empty dark void left of Platforms this week) + compact expandable drawers on phone (<= 700px) */
  h+='<div class="two-col home-lower"><div class="hl-col">';
  h+='<details class="mob-drawer" data-mob-drawer'+(mob?'':' open')+'><summary class="mob-sum ms-stack"><div class="ms-top"><span class="ms-main"><b>Platforms this week</b></span><span class="ms-badge">'+plural(wkTot,'post')+'</span><i class="ms-chev" aria-hidden="true"></i></div>'+platChips()+'</summary><div class="mob-body">';
  h+='<div class="sec"><span class="stitle">Platforms this week</span><small>Mon–Sun</small></div><div class="card"><div class="body">'+cadence()+(weekViews()==null?'<div class="small muted">Views this week: no numbers yet.</div>':'')+'</div></div>';
  h+='</div></details>';

  var secSum=(tasks.length?plural(tasks.length,'task')+' open · ':'0 tasks · ')+up.length+' upcoming'+(tips.length?' · '+plural(tips.length,'tip'):'');
  h+='<details class="mob-drawer" data-mob-drawer'+(!mob||tasks.length?' open':'')+'><summary class="mob-sum"><span class="ms-main"><b>Updates &amp; tasks</b><small>'+esc(tasks.length?plural(tasks.length,'job')+' to finish':'What\'s new · Do this now')+'</small></span><span class="ms-badge">'+(tasks.length?tasks.length+' open':'All clear')+'</span><i class="ms-chev" aria-hidden="true"></i></summary><div class="mob-body">';
  h+=whatsNew();
  h+='<div class="sec"><span class="stitle">Do this now</span>'+(tasks.length?'<small>'+tasks.length+' left</small>':'')+'</div>';
  h+=tasks.length?tasks.map(taskCard).join(''):'<div class="card"><div class="empty">Nothing for you to do right now.</div></div>';
  h+='</div></details>';
  h+='</div><div class="hl-col">';

  h+='<details class="mob-drawer" data-mob-drawer'+(mob?'':' open')+'><summary class="mob-sum"><span class="ms-main"><b>Content, best post &amp; tips</b><small>'+esc(secSum)+'</small></span><span class="ms-badge">'+(tips.length?tips.length+' tips':'Overview')+'</span><i class="ms-chev" aria-hidden="true"></i></summary><div class="mob-body">';
  h+='<div class="sec"><span class="stitle">Your content</span><small>today</small></div>'+pillars(up);
  if(best)h+='<div class="sec"><span class="stitle">Best post so far</span></div><div class="card"><div class="body"><div class="li">'+(best.cover?thumb(best.cover,'th'):'')+'<div class="grow">'+bpill(best.brand)+'<h3 style="margin-top:6px">'+esc(best.title)+'</h3><div class="small muted">'+esc(dlabel(best.date))+'</div></div><b class="big">'+n(best.views)+'<small>views</small></b></div></div></div>';
  if(tips.length)h+='<div class="sec"><span class="stitle">Good to know</span><small>'+tips.length+'</small></div><div class="card"><div class="body">'+tips.map(function(t){return '<div class="tip"><b>'+esc(t.title)+'</b><div class="small muted">'+esc(t.text)+'</div></div>'}).join('')+'</div></div>';
  h+='</div></details>';
  h+='</div></div>';

  h+='<div class="onward"><span>Next</span><button class="play2" data-go="approve">Approve →</button></div>';
  view.innerHTML=h;
  fitLoadedVideos();
  deckWire();
  var sd2=$('sendDec2');if(sd2)sd2.onclick=sendDecisions;
  view.querySelectorAll('[data-go-aq]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-go-aq');location.hash='approve';setTimeout(function(){var c=$('c-'+id);if(c)c.scrollIntoView({block:'start'});scrollBy(0,-110)},60)}});
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Caption copied')}});
  view.querySelectorAll('[data-done]').forEach(function(b){b.onclick=function(){var d=doneTasks();d[b.getAttribute('data-done')]=new Date().toISOString();W('done',d);if(D.write_url)sendDecisions();else toast('Ticked off');render()}});
}

function decide(id,ok){try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}setDec(id,{ok:ok,note:'',at:new Date().toISOString()});if(!ok)addBinned(id);UNDO.push(id);if(D.write_url)sendDecisions();toast(ok?'Approved':'Binned — add a reason in Approve if needed.');render()}
function deckWire(){
  view.querySelectorAll('[data-sw]').forEach(function(b){b.onclick=function(){var k=b.getAttribute('data-sw'),c=$('deck');
    if(k==='undo'){var id=UNDO.pop();if(id){setDec(id,null);delBinned(id);if(D.write_url)sendDecisions();toast('Undone');render()}return}
    if(!c)return;fly(c,k==='ok')}});
  var c=$('deck');if(!c)return;
  var v=c.querySelector('video'),hint=$('swHint'),x0=null,dx=0;
  var mb=$('deckMute');
  if(mb&&v){mb.onclick=function(){v.muted=!v.muted;mb.textContent=v.muted?'🔇 Sound':'🔊 Sound On';toast(v.muted?'Sound off':'Sound on')}}
  if(v){v.addEventListener('timeupdate',function(){var i=c.querySelector('.vprog i');if(i&&v.duration)i.style.width=(v.currentTime/v.duration*100)+'%'});}
  c.addEventListener('touchstart',function(e){if(e.target.closest('button'))return;x0=e.touches[0].clientX;dx=0;c.style.transition='none'},{passive:true});
  c.addEventListener('touchmove',function(e){if(x0==null)return;dx=e.touches[0].clientX-x0;c.style.transform='translateX('+dx+'px) rotate('+(dx/28)+'deg)';
    if(hint){if(dx>45){hint.className='swipe-hint ok';hint.textContent='✓ RELEASE TO APPROVE'}else if(dx<-45){hint.className='swipe-hint bin';hint.textContent='✕ RELEASE TO BIN'}else{hint.className='swipe-hint';hint.textContent=''}}},{passive:true});
  c.addEventListener('touchend',function(){if(x0==null)return;x0=null;c.style.transition='';if(hint){hint.className='swipe-hint';hint.textContent=''}
    if(Math.abs(dx)>100)fly(c,dx>0);else c.style.transform=''});
}
function fly(c,ok){c.style.transition='transform .26s ease, opacity .26s';c.style.transform='translateX('+(ok?460:-460)+'px) rotate('+(ok?16:-16)+'deg)';c.style.opacity=0;setTimeout(function(){decide(c.getAttribute('data-id'),ok)},220)}

/* ---------- APPROVE (CLEAN FRAMED VIDEO + 1-TAP FULL SCREEN) ---------- */
function fixNote(){var f=fixingN();return f?'<div class="sub">'+(f===1?'1 clip is':f+' clips are')+' still being checked and will appear here once passed.</div>':''}
function postsHtml(a){
  var ps=(Array.isArray(a.posts)?a.posts:[]).filter(function(p){return p&&p.platform});
  if(!ps.length){
    var cap=String(a.caption||'').trim(),long=cap.length>95;
    return '<div class="meta-inline">'+plats(a.platforms)+'<span class="nodt">'+slotDayLine(a)+'</span></div>'+
      (cap?'<div class="cap-wrap"><div class="cap'+(long?' clamp':'')+'" id="cap-'+esc(a.id)+'">'+esc(cap)+'</div>'+(long?'<button type="button" class="cap-tog" data-cap="'+esc(a.id)+'" aria-expanded="false">Show full caption</button>':'')+'</div>':'');
  }
  return '<div class="plst">'+ps.map(function(p,i){var k=pk(p.platform),id=esc(a.id)+'-'+i;
    return '<div class="prow"><div class="prh"><span class="pf '+k+'">'+(PA[k]||'')+'</span><div class="grow"><b>'+esc(PN[k]||p.platform)+'</b><span class="when">'+esc(whenTxt(p.when))+'</span></div><button class="btn ghost shw" data-showcap="'+id+'" aria-expanded="false">Show caption</button></div><div class="pcap" id="pc-'+id+'" hidden>'+esc(p.caption||a.caption||'')+'</div></div>'}).join('')+'</div>'}
function planFor(a){if(!a.clip_id)return [];return (D.plan||[]).filter(function(r){return r&&r.clip_id===a.clip_id&&r.date&&r.time}).sort(function(x,y){return (x.date+x.time).localeCompare(y.date+y.time)})}
function plannedLine(a){var ps=planFor(a);if(!ps.length)return '';var r=ps[0],k=pk(r.platform);return '<div class="pfor">Planned for '+esc(whenTxt(r.date+'T'+r.time))+', '+esc(PN[k]||r.platform)+(ps.length>1?', then '+(ps.length-1)+' more':'')+'</div>'}
function qualTxt(a){var c=a.checks||{},w=+a.width,h=+a.height,rs=String(c.resolution||''),m=rs.match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);if(!(w&&h)&&m){w=+m[1];h=+m[2]}
  var b=resBadge(a);if(!(w&&h&&b))return rs;return 'Sharp '+b+', '+(h>w?'tall phone shape':w>h?'wide screen shape':'square shape')}
function checks(a){var c=a.checks||{},d=dup(a),rows=[],q=qualTxt(a);
  function b(lbl,val,bad){return '<span class="qc'+(bad?' warn':'')+'">'+(bad?'✕ ':'✓ ')+'<em>'+lbl+'</em> '+esc(val)+'</span>'}
  if(q)rows.push(b('Quality',q));if(c.stability)rows.push(b('Steady',c.stability));
  if(d)rows.push('<span class="qc warn">✕ <em>Already posted</em> '+esc(d)+'</span>');else if(c.double_up)rows.push('<span class="qc">✓ <em>Not posted before</em></span>');
  return rows.length?'<div class="chk">'+rows.join('')+'</div>':''}
function dup(a){if(!a.clip_id)return '';var hit=(D.posted||[]).filter(function(p){return p.clip_id===a.clip_id&&p.brand===a.brand});return hit.length?hit.map(function(p){return dlabel(p.date)+' '+p.platforms.map(function(x){return PA[x]}).join('/')}).join(', '):''}

/* ---------- PRE-FLIGHT WINDOW INSPECTOR, PHONE PACK & HEATMAP HELPERS (WAVE 14M) ---------- */
function getClipById(id){
  var all=(D.approve_queue||[]).concat(D.joined_hidden||[]);
  for(var i=0;i<all.length;i++)if(all[i]&&all[i].id===id)return all[i];
  return null;
}
function parseSydMinutes(str){
  if(!str)return null;
  var iso=String(str).match(/T(\d{2}):(\d{2})/);
  if(iso)return (+iso[1])*60+(+iso[2]);
  var ampm=String(str).match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if(ampm){
    var h=+ampm[1],m=+(ampm[2]||0),ap=ampm[3].toLowerCase();
    if(ap==='pm'&&h<12)h+=12;
    if(ap==='am'&&h===12)h=0;
    return h*60+m;
  }
  var hm=String(str).match(/\b(\d{1,2}):(\d{2})\b/);
  if(hm)return (+hm[1])*60+(+hm[2]);
  return null;
}
function classifySydWindow(mins){
  if(mins==null||!isFinite(mins))return 'std';
  if(mins>=1080&&mins<1260)return 'dead'; // 6:00 PM - 9:00 PM SYD hard dead zone
  if(mins>=1380||mins<60)return 'viral';  // 11:00 PM - 1:00 AM SYD viral window
  if(mins>=630&&mins<=780)return 'viral'; // 10:30 AM - 1:00 PM SYD viral window
  return 'std';
}
function slotChipsFor(a){
  var out=[],syd=a.scheduled_slots_syd;
  if(syd&&typeof syd==='object'){
    Object.keys(syd).forEach(function(k){
      var v=syd[k],mins=parseSydMinutes(v),cls=classifySydWindow(mins),iso=String(v||'').match(/T(\d{2}:\d{2})/);
      out.push({plat:k,time:iso?t12(iso[1]):String(v),cls:cls,at:Date.parse(v),raw:String(v||'')});
    });
  }
  if(!out.length){
    planFor(a).forEach(function(r){
      var mins=parseSydMinutes(r.time),cls=classifySydWindow(mins);
      out.push({plat:pk(r.platform),time:t12(r.time),cls:cls,at:new Date(r.date+'T'+r.time).getTime(),raw:r.date+'T'+r.time});
    });
  }
  return out;
}
/* Badge wording. "Locked viral slot" needs a real slot for EVERY platform inside a viral window, and still ahead of us. */
function slotSummary(chips){
  if(!chips.length)return {cls:'std',lbl:'No time set yet'};
  if(chips.some(function(c){return c.cls==='dead'}))return {cls:'dead',lbl:'⚠ 6–9 PM SYD Dead Zone'};
  if(chips.some(function(c){return isFinite(c.at)&&c.at<=Date.now()}))return {cls:'std',lbl:chips.every(function(c){return isFinite(c.at)&&c.at<=Date.now()})?'Slot has passed':'Some slots have passed'};
  var v=chips.filter(function(c){return c.cls==='viral'}).length;
  if(v===chips.length)return {cls:'viral',lbl:'✓ Locked Viral Slot'};
  return {cls:'std',lbl:v?v+' of '+chips.length+' in viral window':'Outside viral window'};
}
function slotDayLine(a){
  var c=slotChipsFor(a).filter(function(x){return /^\d{4}-\d\d-\d\dT/.test(x.raw)}).sort(function(x,y){return x.at-y.at});
  if(!c.length)return 'Day &amp; time not set yet';
  return 'Planned from '+esc(whenTxt(c[0].raw))+' SYD'+(c[c.length-1].at<=Date.now()?' (time has passed)':'');
}
function preflightDrawer(a){
  var chips=slotChipsFor(a),hasDead=chips.some(function(c){return c.cls==='dead'}),sum=slotSummary(chips);
  var gateOk=a.gate_pass===true;
  var aiTxt=a.ai?'AI Label ON (mandatory)':'No AI (100% real camera footage)';
  var s=a.sound||{},hookTxt=s.mode==='music_only'?(esc(s.song||'Song')+' @ '+mmss(s.start_s||0)):(s.label?esc(s.label):s.mode==='real_sound_only'?'Real camera thunder':'Not confirmed yet');
  var c=a.checks||{};
  return '<details class="pf-drawer" data-pf="'+esc(a.id)+'">'+
    '<summary class="pf-sum"><span class="pf-sum-left"><span>Pre-Flight Inspector</span><span class="pf-badge '+sum.cls+'">'+sum.lbl+'</span>'+(gateOk?'<span class="pf-badge viral">✓ zero_flaw_gate</span>':'<span class="pf-badge dead">Gate pending</span>')+'</span><i class="pf-chev" aria-hidden="true"></i></summary>'+
    '<div class="pf-body">'+
      (hasDead?'<div class="pf-warn-box">⚠ HARD WARNING: At least one scheduled slot falls inside the 6:00 PM–9:00 PM SYD dead zone. Hold or reschedule into 11:00 PM–1:00 AM or 10:30 AM–1:00 PM SYD before approving.</div>':'')+
      '<div class="pf-grid">'+
        '<div class="pf-kv"><b>zero_flaw_gate</b><span class="'+(gateOk?'ok':'bad')+'">'+(gateOk?'PASS (1080p + audio + Eyes/Ears)':'Not passed yet')+'</span></div>'+
        '<div class="pf-kv"><b>AI Compliance</b><span class="'+(a.ai?'warn':'ok')+'">'+esc(aiTxt)+'</span></div>'+
        '<div class="pf-kv"><b>Audio / Hook</b><span>'+hookTxt+'</span></div>'+
        (c.double_up?'<div class="pf-kv"><b>Duplicate Guard</b><span class="ok">'+esc(c.double_up)+'</span></div>':'')+
      '</div>'+
      (chips.length?'<div class="pf-slots-list">'+chips.map(function(x){return '<span class="pf-slot '+x.cls+'">'+esc((PA[x.plat]||x.plat).toUpperCase())+' '+esc(x.time)+' SYD'+(x.cls==='dead'?' ⚠':x.cls==='viral'?' ★':'')+'</span>'}).join('')+'</div>':'')+
      '<p class="pf-rule-foot">Locked green viral windows: <b>11:00 PM–1:00 AM</b> &amp; <b>10:30 AM–1:00 PM SYD</b>. Hard avoid: <b>6:00 PM–9:00 PM SYD</b>.</p>'+
    '</div></details>';
}
function packChecksState(){return S('packchk',{})}
function phonePackCard(a){
  var st=packChecksState()[a.id]||{};
  /* What the clip itself says decides the sound step, never the brand: Storms clips can carry an AI song too. */
  var s=a.sound||{},snd=s.mode==='music_only'
    ?'AI song only'+(s.song?': '+s.song+' from '+mmss(s.start_s):'')+'. Attach the DistroKid sound in TikTok Drafts'
    :s.mode==='real_sound_only'?'Real camera thunder intact (no music added)':'Sound not confirmed yet. Check it before posting';
  var items=[
    ['cap','Caption & hashtags copied'],
    ['snd',snd],
    ['ai',a.ai?'Native AI-generated content toggle switched ON':'Native AI toggle kept OFF (real storm footage)'],
    ['win','Post time confirmed outside 6–9 PM SYD dead zone']
  ];
  var doneN=items.filter(function(x){return !!st[x[0]]}).length;
  return '<details class="pack-card" data-pack="'+esc(a.id)+'">'+
    '<summary class="pack-sum"><span class="pf-sum-left"><span>1-Tap Phone Pack · TikTok Drafts &amp; X</span><span class="pf-badge '+(doneN===items.length?'viral':'std')+'">'+doneN+'/'+items.length+' ready</span></span><i class="pf-chev" aria-hidden="true"></i></summary>'+
    '<div class="pack-body">'+
      '<div class="pack-acts">'+
        '<button type="button" class="pack-btn primary" data-pack-copy="tiktok" data-clip-id="'+esc(a.id)+'">Copy TikTok Caption + Tags</button>'+
        '<button type="button" class="pack-btn primary" data-pack-copy="x" data-clip-id="'+esc(a.id)+'">Copy X Post-Kit</button>'+
        '<a class="pack-btn" href="https://www.tiktok.com/upload" target="_blank" rel="noopener noreferrer">TikTok Drafts ↗</a>'+
        '<a class="pack-btn" href="https://x.com/compose/post" target="_blank" rel="noopener noreferrer">X Composer ↗</a>'+
      '</div>'+
      '<div class="pack-checks">'+items.map(function(x){
        var ck=!!st[x[0]];
        return '<label class="pack-check'+(ck?' done':'')+'"><input type="checkbox" data-pchk-clip="'+esc(a.id)+'" data-pchk-key="'+x[0]+'"'+(ck?' checked':'')+'><span>'+esc(x[1])+'</span></label>';
      }).join('')+'</div>'+
    '</div></details>';
}
function wirePackAndPreflight(){
  view.querySelectorAll('[data-pack-copy]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-clip-id'),plat=b.getAttribute('data-pack-copy'),a=getClipById(id);
      if(!a)return;
      var txt=(a.captions&&a.captions[plat])||a.caption||a.title||'';
      copyTxt(txt,(plat==='x'?'X Post-Kit':'TikTok caption + hashtags')+' copied');
      var st=packChecksState();st[id]=st[id]||{};st[id].cap=true;W('packchk',st);
      var cb=view.querySelector('input[data-pchk-clip="'+id+'"][data-pchk-key="cap"]');
      if(cb){cb.checked=true;cb.closest('.pack-check').classList.add('done')}
    };
  });
  view.querySelectorAll('[data-pchk-clip]').forEach(function(cb){
    cb.onchange=function(){
      var id=cb.getAttribute('data-pchk-clip'),k=cb.getAttribute('data-pchk-key');
      var st=packChecksState();st[id]=st[id]||{};st[id][k]=!!cb.checked;W('packchk',st);
      cb.closest('.pack-check').classList.toggle('done',!!cb.checked);
      var card=cb.closest('.pack-card');
      if(card){
        var all=card.querySelectorAll('[data-pchk-clip]'),dn=0;
        all.forEach(function(x){if(x.checked)dn++});
        var badge=card.querySelector('.pack-sum .pf-badge');
        if(badge){badge.textContent=dn+'/'+all.length+' ready';badge.className='pf-badge '+(dn===all.length?'viral':'std')}
      }
    };
  });
}

var activeApproveId='';
function vApprove(){
  var d=dec(),all=(D.approve_queue||[]).filter(mine),w=waiting().filter(mine),dn=all.filter(function(a){return d[a.id]});
  if(w.length&&!w.some(function(a){return a.id===activeApproveId}))activeApproveId=w[0].id;
  if(!w.length)activeApproveId='';
  var ai=w.filter(function(a){return a.ai}).length,nw=w.filter(function(a){return isNew(a.id)}).length,fx=fixingN();
  var h='<section class="hero"><div class="eye">Approve queue</div><h1>'+(w.length?w.length+' ready <em>for your OK</em>':fx?'Nothing to approve <em>yet</em>':'Queue clear. <em>All checked.</em>')+'</h1>'+
    (w.length?'<div class="mini"><div><b>'+w.length+'</b><span>passed checks</span></div><div class="'+(nw?'amber':'')+'"><b>'+nw+'</b><span>new clips</span></div><div><b>'+ai+' of '+w.length+'</b><span>AI label on</span></div></div><div class="sub">Tap <b>Full Screen</b> on any clip to watch edge-to-edge — zero overlays over video. Use the sticky Approve / Hold / Bin dock below for one-handed review.</div>':'')+
    '<div style="margin-top:10px"><span class="syn'+(OFF||stale()?' off':'')+'"><i></i>'+updTxt()+'</span></div>'+fixNote()+'</section>';

  h+='<div id="rcptSlot"></div>';

  if(w.length){
    h+='<div class="sec"><span class="stitle">Clips to decide</span><small>'+w.length+' ready</small></div><div class="aq-grid">';
    h+=w.map(function(a){
      var rb=resBadge(a),still=a.kind==='still'||!a.video_url,sl=soundLine(a),isAct=a.id===activeApproveId;
      return '<div class="card aq'+(isAct?' is-active-clip':'')+'" id="c-'+esc(a.id)+'" data-aq-card="'+esc(a.id)+'">'+
        '<div class="media"><div '+vFrameAttrs(a)+'>'+(still?'<img src="'+esc(pic(a))+'" alt="'+esc(a.title)+'">':'<video src="'+esc(a.video_url)+'" poster="'+esc(pic(a))+'" controls playsinline preload="metadata"></video>')+'</div></div>'+
        (still?'':'<div class="vbar-row"><button type="button" class="fs-btn" data-play-url="'+esc(a.video_url)+'" data-poster="'+esc(pic(a))+'">⛶ Watch Full Screen</button></div>')+
        '<div class="body">'+
          '<div class="pills-row">'+bpill(a.brand)+(a.ai?'<span class="pill ai">AI label on</span>':'<span class="pill noai">Real footage</span>')+(rb?'<span class="res">'+rb+'</span>':'')+'<span class="pill dur">'+(still?'Picture':(a.seconds||'')+' s')+'</span>'+newPill(a.id)+'</div>'+
          '<h2>'+esc(a.title)+'</h2>'+
          (a.note_from_ryan?'<div class="yousaid">'+esc(a.note_from_ryan)+'</div>':'')+
          (sl?'<div class="snd">'+esc(sl)+'</div>':'')+
          plannedLine(a)+checks(a)+
          (a.slot?'<div class="small muted" style="margin-top:6px">'+esc(a.slot)+'</div>':'')+
          preflightDrawer(a)+
          phonePackCard(a)+
          postsHtml(a)+
          '<div class="acts thumb-dock" role="group" aria-label="Clip decision dock"><button type="button" class="btn danger" data-bin="'+esc(a.id)+'">Bin</button><button type="button" class="btn holdbtn" data-hold="'+esc(a.id)+'">Hold</button><button type="button" class="btn okbtn" data-ok="'+esc(a.id)+'">Approve</button></div>'+
          '<input class="note" id="n-'+esc(a.id)+'" placeholder="One line: why bin it? (then tap Bin again)">'+
        '</div></div>';
    }).join('');
    h+='</div>';
  }else{
    h+='<div class="card"><div class="empty">Nothing waiting for your OK. Clips appear here as soon as they pass checks.</div></div>';
  }

  if(dn.length){
    h+='<div class="sec"><span class="stitle">You decided</span><small>'+dn.length+'</small></div><div class="card"><div class="body">'+
      dn.map(function(a){
        var x=d[a.id],isHold=!!x.hold;
        var stCls=x.ok?'ok':isHold?'hold':'bin';
        var stTxt=x.ok?'Approved to send':isHold?'Held for later':('Binned'+(x.note?': '+esc(x.note):''));
        return '<div class="li dec">'+(pic(a)?'<img class="th" src="'+esc(pic(a))+'" alt="">':'')+'<div class="grow"><h3>'+esc(a.title)+'</h3><div class="stamp '+stCls+'" style="margin-top:6px">'+stTxt+'</div>'+(x.ok?postKit(a)+phonePackCard(a):isHold?'<div class="small muted" style="margin-top:6px">No post scheduled until you Approve.</div>':'<div class="nrow"><input class="note show" id="dn-'+esc(a.id)+'" value="'+esc(x.note||'')+'" placeholder="Add a reason (optional)"><button class="btn ghost" data-savenote="'+esc(a.id)+'">Save reason</button></div>')+'</div><button class="btn ghost" style="min-height:48px;padding:0 12px" data-undo="'+esc(a.id)+'">Undo</button></div>';
      }).join('')+
    '</div></div>'+(sentIds().length?'<button class="more" id="sendDec">Sync my decisions now</button>':'');
  }

  var chk=liveQ().filter(function(x){return !passed(x)&&mine(x)&&x.video_url});
  if(chk.length){
    h+='<div class="sec"><span class="stitle">Being checked now</span><small>'+chk.length+' · preview locked until gate pass</small></div><div class="card"><div class="body">'+
      chk.map(function(c){return '<div class="li"><div class="grow"><div class="bl">'+bpill(c.brand)+'<span class="pill dur">'+(c.seconds?c.seconds+' s':'Clip')+'</span></div><h3 style="margin:6px 0 2px">'+esc(clean(c.title))+'</h3><div class="small muted">Running Quality Gate v2 + Eyes/Ears QA — preview unlocks after pass.</div></div></div>'}).join('')+
    '</div></div>';
  }

  h+=weekBand();
  h+='<div class="onward"><span>Next</span><button class="play2" data-go="calendar">Calendar →</button></div>';
  view.innerHTML=h;
  fitLoadedVideos();
  receipt();
  wirePackAndPreflight();
  function doApprove(id){setDec(id,{ok:true,hold:false,ryan_approved:true,note:'',at:new Date().toISOString()});if(D.write_url)sendDecisions();else toast('Approved');render()}
  function doHold(id){setDec(id,{ok:false,hold:true,ryan_approved:false,note:'Held for later',at:new Date().toISOString()});toast('Held — nothing will post');render()}
  function doBin(id){var nt=$('n-'+id);if(nt&&!nt.classList.contains('show')){nt.classList.add('show');nt.focus();return}setDec(id,{ok:false,hold:false,ryan_approved:false,note:nt?nt.value.trim():'',at:new Date().toISOString()});addBinned(id);if(D.write_url)sendDecisions();else toast('Binned');render()}
  view.querySelectorAll('[data-cap]').forEach(function(b){b.onclick=function(){var el=$('cap-'+b.getAttribute('data-cap'));if(!el)return;var open=el.classList.toggle('clamp');b.setAttribute('aria-expanded',open?'false':'true');b.textContent=open?'Show full caption':'Hide caption'}});
  view.querySelectorAll('[data-showcap]').forEach(function(b){b.onclick=function(){var el=$('pc-'+b.getAttribute('data-showcap')),o=el.hidden;el.hidden=!o;b.setAttribute('aria-expanded',o?'true':'false');b.textContent=o?'Hide caption':'Show caption'}});
  view.querySelectorAll('[data-ok]').forEach(function(b){b.onclick=function(){doApprove(b.getAttribute('data-ok'))}});
  view.querySelectorAll('[data-hold]').forEach(function(b){b.onclick=function(){doHold(b.getAttribute('data-hold'))}});
  view.querySelectorAll('[data-bin]').forEach(function(b){b.onclick=function(){doBin(b.getAttribute('data-bin'))}});
  view.querySelectorAll('[data-undo]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-undo');setDec(id,null);delBinned(id);if(D.write_url)sendDecisions();render()}});
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Caption copied')}});
  view.querySelectorAll('[data-savenote]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-savenote'),x=dec()[id];if(!x)return;x.note=$('dn-'+id).value.trim();setDec(id,x);if(D.write_url)sendDecisions();else toast('Reason saved');render()}});
  var sd=$('sendDec');if(sd)sd.onclick=sendDecisions;
}

/* ---------- PASSCODE & WRITE-BACK SYNC (100% INTACT) ---------- */
function receipt(){if(!D.write_url)return;var slot=$('rcptSlot');if(!slot)return;
  var el=document.createElement('div');el.className='rcpt';el.textContent='Checking your decisions arrived…';slot.appendChild(el);
  if(needPass()){el.className='rcpt warn';el.innerHTML='Approve and Bin need your passcode once on this device. <button type="button" class="plk" data-pass>Type it in</button>';return}
  fetch(D.write_url+'?t='+Date.now(),{cache:'no-store',headers:passHead()}).then(function(r){return r.json()}).then(function(j){var n=(j.decisions||[]).length,t=j.received_at?new Date(j.received_at):null;
    if(!t){el.textContent=sentIds().length?'Your taps are not sent yet.':'Nothing from you waiting to send.';return}
    var m=sentIds().length,ok=n>=m;if(!m){el.className='rcpt ok';el.textContent='✓ Synced — nothing waiting to send.';return}
    el.className='rcpt '+(ok?'ok':'warn');
    el.textContent=(ok?'✓ Your '+plural(m,'decision')+' arrived':n+' of your '+plural(m,'decision')+' arrived')+' · last one '+t.toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})+' '+t.toLocaleDateString('en-AU',{weekday:'short'})+(ok?'':'. Tap Sync to resend.')}).catch(function(){el.className='rcpt warn';el.textContent='Offline right now. Your decisions are saved and will send automatically when back online.'})}

function postKit(a){var v=a.video_url||a.preview_url||'',raw=v?(/^https?:/.test(v)?v:'https://raw.githubusercontent.com/Zeus4127/social-manager/main/'+v.replace(/^\.?\//,'')):'',pl=a.platforms||[];
  return '<div class="pha">'+(a.caption?'<button class="btn ghost" data-copy="'+esc(a.caption)+'">Copy caption</button>':'')+(raw?'<a class="btn ghost" href="'+esc(raw)+'">Save video</a>':'')+(pl.indexOf('tiktok')>=0?'<a class="btn ghost" href="https://www.tiktok.com/upload">TikTok</a>':'')+(pl.indexOf('instagram')>=0?'<a class="btn ghost" href="https://www.instagram.com/">Instagram</a>':'')+'</div>'}

function copyTxt(t,msg){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast(msg)},function(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast(msg)}catch(e){toast('Couldn\'t copy')}a.remove()})}
function outside(){return /^https?:/.test(D&&D.write_url||'')}
function needPass(){return outside()&&!S('pass','')}
function passHead(){var h={'Content-Type':'application/json'};if(outside()&&S('pass',''))h['X-Passcode']=S('pass','');return h}
function askPass(bad){if(document.querySelector('#passIn')&&!$('ovl').hidden)return;
  $('sheet').innerHTML='<div class="grab"></div><h2>Type your passcode</h2><div class="muted small" style="margin:6px 0 12px">You only do this once on this device. Your taps stay saved and sync automatically once verified.</div><form id="passF"><input id="passIn" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Passcode" placeholder="8 letters and numbers"><div id="passMsg" class="small" role="status">'+(bad?'That passcode is not right any more. Type the new one.':'')+'</div><button class="btn full" type="submit">Save on this device</button><button class="btn ghost full" type="button" id="passNo" style="margin-top:8px">Not now</button></form>';
  $('ovl').hidden=false;var i=$('passIn'),m=$('passMsg');i.focus();$('passNo').onclick=function(){$('ovl').hidden=true};
  $('passF').onsubmit=function(e){e.preventDefault();var c=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length<8){m.textContent='It is 8 letters and numbers.';return}m.textContent='Checking…';
    fetch(D.write_url.replace(/\/+$/,'')+'/check',{method:'POST',headers:{'Content-Type':'application/json','X-Passcode':c},body:'{"decisions":[],"tasks_done":[]}'}).then(function(r){
      if(r.status===403){m.textContent='That is not right. Check it and try again.';return}if(!r.ok)throw 0;
      W('pass',c);$('ovl').hidden=true;toast('Saved on this device');if(S('pending',0))sendDecisions();render()}).catch(function(){m.textContent='No signal. Try again in a moment.'})}}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-pass]'))askPass()});
function buildPayload(){var d=dec(),tk=doneTasks(),bn=binned();
  return {from:'ryan-phone',sent_at:new Date().toISOString(),
    decisions:sentIds().map(function(k){var ok=d[k].ok===true;var o={id:k,clip_id:clipOf(k),approved:ok,ryan_approved:ok,note:d[k].note||'',at:d[k].at};if(!ok)o.binned_forever=true;return o}),
    tasks_done:Object.keys(tk).map(function(k){return {id:k,at:tk[k]}}),
    binned_ids:bn.ids,binned_clip_ids:bn.clip_ids}}
function sendDecisions(){var d=dec(),q=(D.approve_queue||[]).concat(D.joined_hidden||[]),lines=q.filter(function(a){return d[a.id]&&!d[a.id].hold}).map(function(a){var x=d[a.id];return (x.ok?'SEND: ':'BIN: ')+a.title+' ['+a.id+']'+(x.note?' - '+x.note:'')});
  var payload=buildPayload();
  if(D.write_url){W('pending',1);if(needPass()){askPass();return}fetch(D.write_url,{method:'POST',headers:passHead(),body:JSON.stringify(payload)}).then(function(r){if(r.status===403&&outside()){W('pass','');askPass(1);return}if(!r.ok)throw 0;W('sent_at',payload.sent_at);W('pending',0);toast('Sent')}).catch(function(){toast('No signal. Choices saved and will send when online.')});return}
  var txt='Ryan\'s decisions '+new Date().toLocaleString('en-AU')+'\n'+lines.join('\n')+'\n\n'+JSON.stringify(payload);
  if(navigator.share)navigator.share({title:'Decisions',text:txt}).catch(function(){});else copyTxt(txt,'Copied')}

function keepY(fn){var y=window.scrollY;fn();window.scrollTo(0,y)}

/* ---------- CALENDAR ---------- */
var selDay=null,planAll=false,planOpen=null,logAll=false,rnAll=false;
var PST={booked:'Booked',planned:'Not made yet',made:'Made, not checked','passed checks':'Passed checks',approved:'Approved',proposed:'Suggested',posted:'Posted'};
function planRows(){var td=today();return (D.plan||[]).filter(function(r){return r&&r.date&&r.title&&mine(r)&&r.date>=td}).sort(function(a,b){return (a.date+(a.time||'')).localeCompare(b.date+(b.time||''))})}
function planSound(r){return r.sound==='music_only'?'Music only'+(r.song?': '+r.song+(r.section?', '+r.section:''):''):r.sound==='real_sound_only'?'Real thunder, no music':'No sound'}
function planRow(r){var st=PST[r.status]?r.status:'planned',g=st==='planned'||st==='proposed',k=pk(r.platform);
  return '<div class="li pl'+(g?' grey':'')+'"><div class="tm">'+esc(t12(r.time))+'<small>'+esc(PN[k]||r.platform)+'</small></div><div class="grow"><div class="pmeta">'+(filt==='all'?esc(brand(r.brand).name)+' · ':'')+'<span class="pst'+(st==='passed checks'||st==='approved'||st==='posted'?' ok':'')+'">'+((st==='booked'||st==='approved')&&late(r)?'Not confirmed':PST[st])+'</span></div><h3>'+esc(r.title)+'</h3>'+(r.sound==='music_only'||r.sound==='real_sound_only'?'<div class="small muted">'+esc(planSound(r))+'</div>':'')+'</div></div>'}
function planHtml(){var td=today(),rows=planRows(),by={},h='';
  rows.forEach(function(r){(by[r.date]=by[r.date]||[]).push(r)});
  var days=[];for(var i=0;i<7;i++)days.push(addDays(td,i));
  var later=Object.keys(by).filter(function(d){return d>days[6]}).sort();
  if(planOpen===null){planOpen={};var f=days.filter(function(d){return by[d]})[0];if(f&&window.innerWidth>=1000)planOpen[f]=1}
  function day(d){var r=by[d]||[],lab=esc(dlabel(d))+(d===td?', today':'');
    if(!r.length)return '<div class="pday none"><b>'+lab+'</b><span>Nothing planned</span></div>';
    var o=!!planOpen[d],bk=r.filter(function(x){return x.status==='booked'&&!late(x)}).length;
    return '<button class="pday" data-pday="'+d+'" aria-expanded="'+o+'"><b>'+lab+'</b><em class="ptag">'+(bk?bk+' booked':'Plan only')+'</em><span>'+plural(r.length,'post')+'</span><i></i></button>'+(o?'<div class="pdb">'+r.map(planRow).join('')+'</div>':'')}
  h+='<div class="sec"><span class="stitle">30-day plan</span>'+(rows.length?'<small>'+plural(Object.keys(by).length,'day')+' · '+plural(rows.length,'post')+'</small>':'')+'</div>';
  if(!rows.length)return h+'<div class="card"><div class="empty">No plan yet.</div></div>';
  h+='<div class="card"><div class="body"><div class="pnote">Side-marked rows are plans only. A post is booked once its clip passes checks and you approve it.</div>'+days.map(day).join('')+(planAll?later.map(day).join(''):'')+'</div></div>';
  if(later.length)h+='<button class="more" id="planAll" aria-expanded="'+planAll+'">'+(planAll?'Show less':'Show all '+Object.keys(by).length+' days left')+'</button>';
  return h}
function vCal(){
  var td=today();selDay=selDay||td;var days=[],ws=weekStart(td);for(var i=0;i<7;i++)days.push(addDays(ws,i));
  var ev=function(day){return (D.schedule||[]).filter(function(s){return mine(s)&&s.date===day}).concat((D.posted||[]).filter(function(p){return mine(p)&&p.date===day}).map(function(p){return {date:p.date,time:p.time||'',brand:p.brand,platforms:p.platforms,title:p.title,status:'posted',cover:p.cover}}))};
  var bk=bookedAhead();
  var h='<section class="hero"><div class="eye">Calendar &amp; posted log</div><h1>'+(bk.length?plural(bk.length,'post')+' booked. <em>Next '+when(bk[0])+'.</em>':'Nothing booked yet.')+'</h1><div class="days">'+days.map(function(d){return '<button class="'+(d===selDay?'on" aria-current="date':'')+'" data-day="'+d+'">'+dow(d)+'<b>'+(+d.slice(8))+'</b><i class="'+(ev(d).length?'has':'')+'"></i></button>'}).join('')+'</div>'+oldNote()+'</section>';
  var e=ev(selDay).sort(function(a,b){return (a.time||'').localeCompare(b.time||'')});
  h+='<div class="card"><div class="strip">'+esc(dlabel(selDay,true))+'</div><div class="body">'+(e.map(item).join('')||'<div class="empty">'+(selDay<td?'No post log saved for this day.':'No posts booked yet.')+'</div>')+'</div></div>';
  h+=planHtml();
  var pl=(D.posted||[]).filter(mine).sort(function(a,b){return b.date.localeCompare(a.date)});
  h+='<div class="sec"><span class="stitle">Posted log</span><small>'+pl.length+' total</small></div><div class="card"><div class="body">'+(pl.slice(0,logAll?pl.length:3).map(function(p){return '<div class="li"><div class="tm dt">'+esc(dlabel(p.date))+'</div><div class="grow">'+bpill(p.brand)+'<h3 style="margin:6px 0">'+esc(p.title)+'</h3>'+plats(p.platforms)+'</div>'+(p.views?'<b class="big">'+n(p.views)+'<small>views</small></b>':'')+'</div>'}).join('')||'<div class="empty">Nothing posted yet.</div>')+'</div></div>'+(pl.length>3?'<button class="more" id="logAll">'+(logAll?'Show less':'Show all '+pl.length)+'</button>':'');
  var rn=(D.ready_not_posted||[]).filter(mine);
  if(rn.length)h+='<div class="sec"><span class="stitle">Made, never posted</span><small>'+rn.length+'</small></div><div class="card"><div class="body">'+rn.slice(0,rnAll?rn.length:3).map(function(r){return '<div class="li"><div class="grow">'+bpill(r.brand)+'<h3 style="margin-top:6px">'+esc(r.title)+'</h3></div></div>'}).join('')+'</div></div>'+(rn.length>3?'<button class="more" id="rnAll">'+(rnAll?'Show less':'Show all '+rn.length)+'</button>':'');
  h+='<div class="onward"><span>Next</span><button class="play2" data-go="library">Library →</button></div>';
  view.innerHTML=h;
  view.querySelectorAll('[data-pday]').forEach(function(b){b.onclick=function(){var d=b.getAttribute('data-pday');planOpen[d]=!planOpen[d];keepY(vCal)}});
  var pa=$('planAll');if(pa)pa.onclick=function(){planAll=!planAll;keepY(vCal)};
  var la=$('logAll');if(la)la.onclick=function(){logAll=!logAll;keepY(vCal)};
  var ra=$('rnAll');if(ra)ra.onclick=function(){rnAll=!rnAll;keepY(vCal)};
  view.querySelectorAll('[data-day]').forEach(function(b){b.onclick=function(){selDay=b.getAttribute('data-day');vCal()}});
}

/* ---------- LIBRARY (CLEAN THUMBS + 1-TAP FULL SCREEN) ---------- */
var songOpen=null,songAll={};
function songList(){return (Array.isArray(D.songs)?D.songs:[]).filter(function(s){return s&&s.title&&s.album})}
function songCount(){return songList().length||((D.music||{}).songs||[]).length}
function albumSongs(a){var l=songList();if(!l.length)return a.songs;var k=String(a.name).toLowerCase();return l.filter(function(s){return String(s.album).replace(/^Album \d+:\s*/,'').toLowerCase()===k}).length}
function albumCount(){var a={};songList().forEach(function(s){a[s.album]=1});return Object.keys(a).length||((D.music||{}).albums||[]).length}
var SCLS={'Live on Spotify':'ok','Ready for Suno':'ok','Needs one more pass':'amb'};
function songsHtml(){var l=songList(),names=[],by={};
  if(!l.length)return '<div class="sec"><span class="stitle">Songs</span></div><div class="card"><div class="empty">No songs listed yet.</div></div>';
  l.forEach(function(s){if(!by[s.album]){by[s.album]=[];names.push(s.album)}by[s.album].push(s)});
  if(songOpen===null){songOpen={};if(D.songs_open_album)songOpen[D.songs_open_album]=1}
  names.sort(function(a,b){return (/^Parked/.test(a)?1:0)-(/^Parked/.test(b)?1:0)});
  return '<div class="sec"><span class="stitle">Songs</span><small>'+l.length+'</small></div><div class="card"><div class="body">'+names.map(function(nm,i){var r=by[nm],o=!!songOpen[nm];
    return '<button class="pday alb" data-album="'+i+'" aria-expanded="'+o+'"><div class="grow"><b>'+esc(clean(nm))+'</b><em>'+plural(r.length,'song')+'</em></div><i></i></button>'+(o?'<div class="pdb">'+r.slice(0,songAll[nm]||r.length<=5?r.length:5).map(function(s){var sc=s.score!=null&&s.score!==''&&!isNaN(+s.score);
      return '<div class="li"><div class="grow"><h3>'+esc(s.title)+'</h3><div class="small sst '+(SCLS[s.status]||'')+'">'+esc(s.status||'')+'</div></div>'+(sc?'<b class="big">'+(+s.score)+'<small>/ 100</small></b>':'')+(s.link?'<a class="btn ghost" style="min-height:44px;padding:0 12px" href="'+esc(s.link)+'">Open</a>':'')+'</div>'}).join('')+(r.length>5?'<button class="btn ghost full" style="margin-top:8px" data-songall="'+i+'">'+(songAll[nm]?'Show fewer':'Show all '+r.length)+'</button>':'')+'</div>':'')}).join('')+'</div></div>'}

function vLib(){
  var m=D.music||{},av=D.ai_videos||[],nsongs=songCount(),nal=albumCount(),nrn=(D.ready_not_posted||[]).filter(mine).length;
  var names=songList().map(function(s){return s.album}).filter(function(x,i,a){return a.indexOf(x)===i}).sort(function(a,b){return (/^Parked/.test(a)?1:0)-(/^Parked/.test(b)?1:0)});
  var h='<section class="hero"><div class="eye">Library</div><h1>Videos made, <em>music ready</em></h1><div class="mini"><div><b>'+((D.clips||[]).filter(function(x){return mine(x)&&hasVideo(x)}).length)+'</b><span>playable clips</span></div><div><b>'+nal+'</b><span>albums</span></div><div><b>'+nsongs+'</b><span>songs</span></div></div></section>';

  var clips=(D.clips||[]).filter(function(x){return mine(x)&&x.video_url});
  if(clips.length){
    h+='<div class="sec"><span class="stitle">Storm clips</span><small>'+clips.length+' clips</small></div><div class="gal-grid">'+
      clips.map(function(c){return vTile(c,brand(c.brand).name+(c.seconds?' · '+c.seconds+' s':'')+(c.ai?' · AI':''))}).join('')+'</div>';
  }

  if(filt!=='gs'){
    if(av.length){
      h+='<div class="sec"><span class="stitle">AI videos</span><small>'+av.length+'</small></div><div class="card"><div class="body">'+av.map(function(v){return '<div class="li">'+(v.cover?thumb(v.cover,'th'):'')+'<div class="grow"><h3>'+esc(v.title)+'</h3><div class="small muted">AI clip'+(v.seconds?' · '+esc(v.seconds)+' s':'')+'</div></div></div>'}).join('')+'</div></div>';
    }
    if((m.albums||[]).length){
      h+='<div class="sec"><span class="stitle">Albums</span><small>'+m.albums.length+'</small></div>'+(m.albums||[]).map(function(a){return '<div class="card"><div class="body"><h2>'+esc(a.name)+'</h2><div class="muted small">'+albumSongs(a)+' songs · '+esc(a.status)+'</div><div class="small" style="margin-top:8px"><b>Next:</b> '+esc(a.next)+'</div></div></div>'}).join('');
    }
    h+=songsHtml();
  }
  if(filt==='gs'){
    h+='<div class="card"><div class="body"><div class="small muted">'+plural(nsongs,'song')+' and albums are under Granite Thunder. <button type="button" class="lkb" data-brand="rr">Show Granite Thunder</button></div></div></div>';
  }

  h+='<div class="onward"><span>Next</span><button class="play2" data-go="stats">Growth →</button></div>';
  view.innerHTML=h;
  view.querySelectorAll('[data-album]').forEach(function(b){b.onclick=function(){var nm=names[+b.getAttribute('data-album')];songOpen[nm]=!songOpen[nm];keepY(vLib)}});
  view.querySelectorAll('[data-songall]').forEach(function(b){b.onclick=function(){var nm=names[+b.getAttribute('data-songall')];songAll[nm]=!songAll[nm];keepY(vLib)}});
}

/* ---------- GROWTH / STATS ---------- */
var faceAll=false;
function isNum(v){return v!==null&&v!==''&&v!==undefined&&!isNaN(+v)}
function median(a){a=a.slice().sort(function(x,y){return x-y});var k=a.length;return k?(k%2?a[(k-1)/2]:(a[k/2-1]+a[k/2])/2):null}
function f1(v){return isNum(v)?String(Math.round(+v*10)/10):'–'}
function faceCard(){var f=D.face_test,hd='<div class="sec"><span class="stitle">Faces vs no faces test</span></div>';
  if(!f||typeof f!=='object'||!Array.isArray(f.rows)||!f.rows.length)return '';
  if(filt!=='all'&&filt!==(f.brand||'rr'))return '';
  var stn={'not started':'Not started','running':'Running','finished':'Finished'},st=stn[f.state]?f.state:'not started',rows=f.rows.filter(function(r){return r&&typeof r==='object'});
  var vd=f.verdict||(st==='not started'?'Starts when all 12 clips pass checks.':'Running.');
  var h=hd+'<div class="card"><div class="body"><div class="fst"><span class="fstate s-'+st.replace(' ','-')+'">'+stn[st]+'</span></div><div class="fverd">'+esc(clean(vd))+'</div><div class="fexp">Six face clips vs six back-view clips over two weeks to measure which gets more reach.</div>';
  if(faceAll)h+='<table class="ft"><thead><tr><th>Day</th><th>Arm</th><th>Reach</th><th>3s</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><th>Day '+esc(r.day)+'</th><td class="l">'+(r.arm==='face'?'Faces':'No faces')+'</td><td>'+(isNum(r.reach)?n(+r.reach):'–')+'</td><td>'+(isNum(r.hold_3s_pct)?f1(r.hold_3s_pct)+'%':'–')+'</td></tr>'}).join('')+'</tbody></table>';
  return h+'<button class="btn ghost full fbtn" id="faceAll">'+(faceAll?'Hide clips':'See '+rows.length+' planned clips')+'</button></div></div>'}

function buildHeatmapHtml(){
  var DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  var WINDOWS=[
    {id:'late',lbl:'Late Viral',sub:'11 PM–1 AM',kind:'viral',match:function(m){return m>=1380||m<60}},
    {id:'morn',lbl:'Morning',sub:'7 AM–10:30 AM',kind:'std',match:function(m){return m>=420&&m<630}},
    {id:'mid',lbl:'Midday Viral',sub:'10:30 AM–1 PM',kind:'viral',match:function(m){return m>=630&&m<=780}},
    {id:'aft',lbl:'Afternoon',sub:'1 PM–6 PM',kind:'std',match:function(m){return m>780&&m<1080}},
    {id:'dead',lbl:'Dead Zone',sub:'6 PM–9 PM',kind:'dead',match:function(m){return m>=1080&&m<1260}},
    {id:'off',lbl:'Off-hours',sub:'9–11 PM, 1–7 AM',kind:'std',match:function(){return true}} /* everything left over, so no logged post is dropped */
  ];
  /* Collect real hourly metrics from performance_ledger or timestamped posted items (ZERO invented numbers!) */
  var buckets={},hasHourly=false,maxAvg=1,placed=0;
  var ledger=Array.isArray(D.performance_ledger)?D.performance_ledger:(D.performance_ledger&&Array.isArray(D.performance_ledger.entries)?D.performance_ledger.entries:[]);
  var srcRows=ledger.filter(mine).concat((D.posted||[]).filter(function(p){return mine(p)&&(p.posted_at||p.time)&&isNum(p.views)}));
  srcRows.forEach(function(r){
    var ts=r.posted_at||(r.date&&r.time?r.date+'T'+r.time:'');
    var mins=parseSydMinutes(ts);
    if(mins==null||!isNum(r.views))return;
    var dtStr=String(r.date||ts.slice(0,10));
    var jsDay=new Date(dtStr+'T12:00:00').getDay();
    if(isNaN(jsDay))return;
    var monIdx=(jsDay+6)%7;
    for(var wi=0;wi<WINDOWS.length;wi++){
      if(WINDOWS[wi].match(mins)){
        var key=wi+'-'+monIdx;
        buckets[key]=buckets[key]||{sum:0,cnt:0};
        buckets[key].sum+=+r.views;buckets[key].cnt++;placed++;
        hasHourly=true;
        break;
      }
    }
  });
  if(hasHourly){
    Object.keys(buckets).forEach(function(k){var avg=buckets[k].sum/buckets[k].cnt;if(avg>maxAvg)maxAvg=avg});
  }
  /* Real day-of-week totals strictly from real D.posted records */
  var dv=[0,0,0,0,0,0,0],dc=[0,0,0,0,0,0,0];
  (D.posted||[]).filter(mine).forEach(function(p){
    if(!p.date)return;
    var jsDay=new Date(p.date+'T12:00:00').getDay();
    if(isNaN(jsDay))return;
    var monIdx=(jsDay+6)%7;
    dc[monIdx]++;dv[monIdx]+=(+p.views||0);
  });
  var hasLedger=ledger.filter(mine).length>0;
  var banner=hasLedger
    ?'<div class="hm-banner"><div><b>Live API metrics active</b> — cells show real average views per Sydney window from your performance ledger.</div></div>'
    :'<div class="hm-banner"><div><b>Awaiting first live API pull</b> (<code>performance_ledger.json</code>) — showing locked Sydney viral windows, 6–9 PM dead zone'+(hasHourly?', and all '+placed+' logged posts that have both a time and a view count':'')+'. No invented numbers.'+(hasHourly?' Each cell shows average views, then how many posts (p).':'')+'</div></div>';
  var tbl='<div class="hm-scroll"><table class="hm-table" aria-label="Best-time Sydney viral heatmap"><thead><tr><th class="hm-row-lbl">SYD Window</th>'+DAYS.map(function(d){return '<th scope="col">'+d+'</th>'}).join('')+'</tr></thead><tbody>'+
    WINDOWS.map(function(w,wi){
      return '<tr><th scope="row" class="hm-row-lbl">'+esc(w.lbl)+'<small>'+esc(w.sub)+'</small></th>'+DAYS.map(function(d,di){
        var b=buckets[wi+'-'+di];
        if(hasHourly&&b){
          var avg=Math.round(b.sum/b.cnt),alpha=+(0.18+(avg/maxAvg)*0.72).toFixed(2);
          var rgb=w.kind==='dead'?[255,130,104]:w.kind==='viral'?[141,245,181]:[168,200,216],bg='rgba('+rgb.join(',')+','+alpha+')';
          var lum=rgb.reduce(function(t,c,i){c=(c*alpha+[11,15,18][i]*(1-alpha))/255;return t+[0.2126,0.7152,0.0722][i]*(c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4))},0),fg=lum>0.18?'#000000':'#ffffff';
          return '<td class="hm-cell '+(w.kind==='dead'?'is-dead':w.kind==='viral'?'is-viral':'is-std')+'" data-posts="'+b.cnt+'" style="background:'+bg+';color:'+fg+'" title="'+esc(d+' '+w.sub+': '+n(avg)+' avg views ('+b.cnt+' posts)')+'">'+n(avg)+'<small>'+b.cnt+'p</small></td>';
        }
        var cls=w.kind==='viral'?'is-viral':w.kind==='dead'?'is-dead':'';
        var txt=w.kind==='viral'?'★':w.kind==='dead'?'⊘':'–';
        return '<td class="hm-cell '+cls+'" title="'+esc(d+' '+w.sub+(w.kind==='viral'?' — Locked viral slot':w.kind==='dead'?' — Dead zone, do not post':' — Off-peak'))+'">'+txt+'</td>';
      }).join('')+'</tr>';
    }).join('')+'</tbody></table></div>';
  var legend='<div class="hm-legend"><span><i class="hm-sw viral"></i>Locked viral slot (11 PM–1 AM / 10:30 AM–1 PM SYD)</span><span><i class="hm-sw dead"></i>Dead zone — avoid (6–9 PM SYD)</span><span><i class="hm-sw std"></i>Off-peak</span></div>';
  var dayStrip='<div class="small muted" style="margin-top:12px;font-weight:600">Real posted history by day (all logged posts)</div><div class="hm-daystrip">'+DAYS.map(function(d,i){
    return '<div class="hm-day-box"><b>'+d+'</b><span class="hm-day-v">'+(dv[i]?n(dv[i]):'–')+'</span><span class="hm-day-p">'+dc[i]+'p</span></div>';
  }).join('')+'</div>';
  return '<div class="sec"><span class="stitle">Best-time viral heatmap</span><small>SYD time · $0/mo</small></div><div class="card"><div class="body">'+banner+tbl+legend+dayStrip+'</div></div>';
}

function vStats(){
  var st=D.stats||{},rows=(st.by_account||[]).filter(mine),cm=(D.comments_inbox||[]).filter(mine);
  var top=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views});
  var g=D.growth||{},wkp=weekPosts(),wv=weekViews();
  var fo=D.followers||{},fs=0,hasF=false;brandsIn().forEach(function(b){var f=fo[b.id];if(f){hasF=true;Object.keys(f).forEach(function(k){fs+=+f[k]||0})}});
  var h='<section class="hero"><div class="eye">Growth coach</div><h1>What\'s working, <em>and what\'s next</em></h1><div class="mini"><div><b>'+(wv==null?(top[0]?n(top[0].views):'–'):n(wv))+'</b><span>'+(wv==null?(top[0]?'best post views':'views, none yet'):'views this week')+'</span></div><div><b>'+wkp.length+'</b><span>posted this week</span></div><div><b>'+(hasF?n(fs):(D.posted||[]).filter(mine).length)+'</b><span>'+(hasF?'followers':'total posts')+'</span></div></div></section>';

  var win=g.winner||{},wp=top[0],wc=win.cover||(wp&&wp.cover);
  if(wp||win.title)h+='<div class="sec"><span class="stitle">Your winner</span></div><div class="card"><div class="body"><div class="win">'+(wc?thumb(wc):'')+'<div class="grow">'+bpill((wp||win).brand||'gs')+'<h3 style="margin:6px 0 4px">'+esc(win.title||wp.title)+'</h3><div class="small"><b>'+n(win.views||(wp&&wp.views))+' views.</b> '+esc(win.why||'Breakdown updates Mondays.')+'</div></div></div></div></div>';

  h+='<div class="two-col"><div>'+buildHeatmapHtml();
  h+=faceCard()+'</div><div>';

  h+='<div class="sec"><span class="stitle">Views by account</span></div><div class="card"><div class="body">'+((D.brands||[]).filter(function(b){return filt==='all'||b.id===filt}).map(function(b){return '<div style="margin-bottom:12px">'+bpill(b.id)+(rows.some(function(x){return x.brand===b.id})?'<div class="tiles">'+PL.map(function(p){var r=rows.filter(function(x){return x.brand===b.id&&x.platform===p})[0];return '<div class="tile"><span class="pf '+p+'">'+PA[p]+'</span><b>'+n(r&&r.views_7d)+'</b></div>'}).join('')+'</div>':'<div class="small muted" style="margin-top:6px">'+plural((D.posted||[]).filter(function(p){return p.brand===b.id}).length,'post')+' out, no 7-day views yet</div>')+'</div>'}).join(''))+'</div></div>';

  var pc={};(D.posted||[]).filter(mine).forEach(function(p){(p.platforms||[]).forEach(function(x){pc[x]=(pc[x]||0)+1})});var pmx=Math.max.apply(null,PL.map(function(x){return pc[x]||0}).concat([1]));
  h+='<div class="sec"><span class="stitle">Posts by platform</span><small>all time</small></div><div class="card"><div class="body">'+PL.map(function(x){return '<div class="bar"><span>'+PN[x]+'</span><span class="tr"><i style="width:'+((pc[x]||0)/pmx*100)+'%"></i></span><b>'+(pc[x]||0)+'</b></div>'}).join('')+'</div></div>';

  h+='<div class="sec"><span class="stitle">Comments waiting</span><small>'+cm.length+'</small></div><div class="card"><div class="body">'+(cm.map(function(c){return '<div class="li"><div class="grow">'+bpill(c.brand)+' <span class="pf '+c.platform+'">'+PA[c.platform]+'</span><h3 style="margin-top:6px">'+esc(c.who)+'</h3><div class="small">'+esc(c.text)+'</div>'+(c.suggested_reply?'<button class="btn ghost" style="min-height:44px;margin-top:6px;padding:0 12px" data-copy="'+esc(c.suggested_reply)+'">Copy reply</button>':'')+'</div></div>'}).join('')||'<div class="empty">No comments waiting.</div>')+'</div></div>';
  h+='</div></div><div class="onward"><span>Next</span><button class="play2" data-go="today">Today →</button></div>';
  view.innerHTML=h;
  var fa=$('faceAll');if(fa)fa.onclick=function(){faceAll=!faceAll;keepY(vStats)};
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Reply copied')}});
}

/* ---------- DESIGN OPTIONS & ACCOUNTS SHEETS ---------- */
var THEMES={
  carbon:{n:'Carbon + Lime',v:{bg:'#11161a',deep:'#0b0f12',panel:'#182026',panel2:'#212c34',acc:'#e2f25c',acc2:'#7df0d2'}},
  lagoon:{n:'Lagoon + Lime',v:{bg:'#0f5260',deep:'#09333c',panel:'#146070',panel2:'#1a7284',acc:'#e2f25c',acc2:'#7df0d2'}},
  teal:{n:'Deep Teal + Mint',v:{bg:'#0b3640',deep:'#07242b',panel:'#104652',panel2:'#165867',acc:'#8df5b5',acc2:'#a8d8ff'}},
  graphite:{n:'Graphite + Sky',v:{bg:'#1d2228',deep:'#13171b',panel:'#262d35',panel2:'#303943',acc:'#6ab8ff',acc2:'#7df0d2'}}
};
function applyTheme(k){
  var t=THEMES[k]||THEMES.carbon,r=document.documentElement.style;
  Object.keys(t.v).forEach(function(x){r.setProperty('--'+x,t.v[x])});
  var sz=S('textsize','normal');r.setProperty('--fs',sz==='large'?'18px':'16px');
  var rad=S('radius','round');r.setProperty('--r',rad==='soft'?'12px':'20px');
  var m=document.querySelector('meta[name=theme-color]');if(m)m.content=t.v.bg;
}
applyTheme(S('theme','carbon'));

function designSheet(){
  var c=S('theme','carbon'),sz=S('textsize','normal'),rad=S('radius','round');
  var h='<div class="grab"></div><h2>Design options</h2><div class="muted small" style="margin:4px 0 12px">Matches My Progress dark cards. Saved on this device.</div>';
  h+='<div class="small" style="font-weight:700;color:var(--acc);margin-bottom:6px">COLOUR THEME</div><div class="themes">'+
    Object.keys(THEMES).map(function(k){var v=THEMES[k].v;return '<button class="'+(k===c?'on':'')+'" data-theme="'+k+'"><i><b style="background:'+v.bg+'"></b><b style="background:'+v.panel2+'"></b><b style="background:'+v.acc+'"></b><b style="background:'+v.acc2+'"></b></i>'+THEMES[k].n+'</button>'}).join('')+'</div>';
  h+='<div class="small" style="font-weight:700;color:var(--acc);margin:10px 0 6px">TEXT SIZE</div><div class="themes">'+
    '<button class="'+(sz==='normal'?'on':'')+'" data-sz="normal">Normal (16px)</button><button class="'+(sz==='large'?'on':'')+'" data-sz="large">Large (18px)</button></div>';
  h+='<div class="small" style="font-weight:700;color:var(--acc);margin:10px 0 6px">CARD CORNERS</div><div class="themes">'+
    '<button class="'+(rad==='round'?'on':'')+'" data-rad="round">Round (20px)</button><button class="'+(rad==='soft'?'on':'')+'" data-rad="soft">Soft (12px)</button></div>';
  h+='<button class="btn full" id="closeD" style="margin-top:8px">Done</button>';
  $('sheet').innerHTML=h;$('ovl').hidden=false;
  $('closeD').onclick=function(){$('ovl').hidden=true};
  $('sheet').querySelectorAll('[data-theme]').forEach(function(b){b.onclick=function(){W('theme',b.getAttribute('data-theme'));applyTheme(b.getAttribute('data-theme'));designSheet()}});
  $('sheet').querySelectorAll('[data-sz]').forEach(function(b){b.onclick=function(){W('textsize',b.getAttribute('data-sz'));applyTheme(S('theme','carbon'));designSheet()}});
  $('sheet').querySelectorAll('[data-rad]').forEach(function(b){b.onclick=function(){W('radius',b.getAttribute('data-rad'));applyTheme(S('theme','carbon'));designSheet()}});
}

function accounts(){
  var b=D.brands||[],max=D.max_brands||6,h='<div class="grab"></div><h2>Your accounts</h2><div class="muted small" style="margin:4px 0 12px">'+b.length+' of '+max+' brands set up.</div>';
  h+=b.map(function(x){return '<div class="acc"><div><span class="pill" style="background:'+esc(x.colour)+'">'+esc(x.name)+'</span><div class="small muted" style="margin-top:4px">'+esc(x.kind||'')+'</div></div>'+PL.map(function(p){var hd=(x.accounts||{})[p];return '<span class="pf '+p+(hd?'':' off')+'" title="'+esc(hd||'not set up')+'">'+PA[p]+'</span>'}).join('')+'</div>'}).join('');
  if(outside())h+='<h3 style="margin-top:16px">Passcode</h3><div class="small muted" style="margin-top:4px">'+(S('pass','')?'Saved on this device. Approve and Bin are active.':'Needed once on this device for Approve and Bin.')+'</div><button class="btn ghost full" type="button" data-pass style="margin-top:8px">'+(S('pass','')?'Change passcode':'Type passcode')+'</button>';
  h+='<button class="btn ghost full" type="button" id="openDesignFromAcc" style="margin-top:10px">Design options</button>';
  h+='<button class="btn full" id="closeS" style="margin-top:10px">Close</button>';
  $('sheet').innerHTML=h;$('ovl').hidden=false;
  $('closeS').onclick=function(){$('ovl').hidden=true};
  $('openDesignFromAcc').onclick=designSheet;
}

$('ovl').onclick=function(e){if(e.target===$('ovl'))$('ovl').hidden=true};
$('accBtn').onclick=accounts;
$('designBtn').onclick=designSheet;
$('homeLogo').onclick=function(){location.hash='today'};

/* ---------- SHELL & NAVIGATION ---------- */
var ICON={today:'<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',approve:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M10 9.5v5l4-2.5z"/>',calendar:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',library:'<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',stats:'<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'};
var TABS=[['today','Today',vToday],['approve','Approve',vApprove],['calendar','Calendar',vCal],['library','Library',vLib],['stats','Growth',vStats]];
var SIDE=[
  ['today','Today',[]],
  ['approve','Approve',[]],
  ['calendar','Calendar',[['30-day plan','30-day plan'],['Posted log','Posted log'],['Made, never','Made, never posted']]],
  ['library','Library',[['AI videos','AI videos'],['Storm clips','Storm clips'],['Albums','Albums'],['Songs','Songs']]],
  ['stats','Growth',[['Best days','Best days to post'],['Faces vs','Faces test'],['Views by','Views by account'],['Posts by platform','Platforms'],['Comments','Comments']]]
];
var SUB='',JT=0,JY=-1e9;
function cur(){var h=location.hash.slice(1);return TABS.some(function(t){return t[0]===h})?h:'today'}
function secOf(k){return k?[].filter.call(view.querySelectorAll('.sec:not(.dup)'),function(e){return e.textContent.trim().indexOf(k)===0})[0]:null}
function jump(t,k){
  var f=function(){
    var e=secOf(k),of=filt;
    if(!e&&k&&of!=='all'){filt='all';render();e=secOf(k);if(e){W('brand',filt);toast('Showing all accounts')}else{filt=of;render()}}
    if(e){var h=document.querySelector('.hd').offsetHeight;JY=Math.min(document.documentElement.scrollHeight-innerHeight,Math.max(0,e.getBoundingClientRect().top+scrollY-h-14));scrollTo(0,JY)}
    else scrollTo(0,0);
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
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-jump]');if(b){var p=b.getAttribute('data-jump').split('|');jump(p[0],p[1])}});

function side(){
  var el=$('side');
  if(!el){el=document.createElement('nav');el.id='side';el.setAttribute('aria-label','pages');document.body.appendChild(el);
    el.onclick=function(e){var b=e.target.closest('[data-side]');if(!b)return;var v=b.getAttribute('data-side');
      if(v==='acc'){accounts();return}if(v==='design'){designSheet();return}
      var p=v.split('|');jump(p[0],p[1]||'')}}
  var c=cur(),w=waiting().length;
  el.innerHTML='<div class="sb"><span class="logo"><svg viewBox="0 0 24 24"><path d="M5 17V7l7 5-7 5zM13 17V7l7 5-7 5z"/></svg></span><b>Social Manager</b></div>'+
    SIDE.map(function(g){
      var a=g[0]===c;
      function bt(k,l,cl,ic){
        var on=a&&SUB===k;
        return '<button data-side="'+g[0]+'|'+k+'" class="'+cl+(on?' on':'')+'"'+(on?' aria-current="page"':'')+'>'+ic+l+(g[0]==='approve'&&!k&&w?'<em>'+w+'</em>':'')+'</button>';
      }
      return '<div class="grp'+(a?' act':'')+'">'+bt('',g[1],'mn','<svg viewBox="0 0 24 24">'+ICON[g[0]]+'</svg>')+g[2].map(function(x){return bt(x[0],x[1],'sbp','')}).join('')+'</div>';
    }).join('')+
    '<div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--line)"><button data-side="design"><svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>Design options</button><button data-side="acc"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5"/></svg>Accounts &amp; Passcode</button></div>';
}

function render(){
  view.setAttribute('data-tab',cur());
  if(D)side();if(!D)return;
  drawBanner();
  var c=cur(),wq=waiting().length,tk=openTasks().length,nc=newCounts();
  $('tabbar').innerHTML=TABS.map(function(t){var bd=t[0]==='approve'&&wq?wq:t[0]==='today'&&tk?tk:0,nn=t[0]==='approve'?nc.approve:t[0]==='today'?nc.today:0;
    return '<button class="'+(t[0]===c?'on" aria-current="page':'')+'" data-t="'+t[0]+'"><svg viewBox="0 0 24 24">'+ICON[t[0]]+'</svg>'+t[1]+(nn?'<span class="bd">'+nn+'</span>':bd?'<span class="bd">'+bd+'</span>':'')+'</button>'}).join('');
  $('tabbar').querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-t')}});
  $('seg').innerHTML=[['all','All']].concat((D.brands||[]).map(function(b){return [b.id,b.name]})).map(function(x){return '<button class="'+(x[0]===filt?'on" aria-current="true':'')+'" data-b="'+x[0]+'">'+esc(x[1])+'</button>'}).join('');
  $('seg').querySelectorAll('[data-b]').forEach(function(b){b.onclick=function(){filt=b.getAttribute('data-b');W('brand',filt);render()}});
  TABS.filter(function(t){return t[0]===c})[0][2]();
  if(render.last!==c){view.classList.remove('enter');void view.offsetWidth;view.classList.add('enter');render.last=c}
  var sp=$('splash');if(sp&&!sp.classList.contains('out')){sp.classList.add('out');setTimeout(function(){sp.remove()},450)}
  view.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-go')}});
}

$('nextBtn').onclick=function(){var go=waiting().length?'approve':'calendar';if(cur()!==go){location.hash=go;return}
  var c=[].slice.call(view.querySelectorAll(go==='approve'?'.card.aq':'.sec')).filter(function(e){return e.getBoundingClientRect().top>180})[0];
  if(c)scrollTo({top:c.getBoundingClientRect().top+scrollY-110,behavior:'smooth'});else scrollTo({top:0,behavior:'smooth'})};
window.addEventListener('hashchange',function(){SUB='';$('ovl').hidden=true;commitSeen();render();scrollTo(0,0)});
if(window.matchMedia){var mqMob=window.matchMedia('(max-width:700px)');var syncDrawers=function(e){if(!e.matches)document.querySelectorAll('[data-mob-drawer]').forEach(function(d){d.open=true})};if(mqMob.addEventListener)mqMob.addEventListener('change',syncDrawers)}

function plain(j){return JSON.parse(JSON.stringify(j).replace(/Waiting for Antigravity to book it/g,'Waiting to be booked').replace(/Antigravity handles the release steps/g,'Release steps are being handled').replace(/Antigravity fills this in each day from[^"]*/g,'No view numbers have come in yet.'))}
var JOINED=['aq-04','aq-05','aq-07'];
function norm(j){
  if(j.brands&&!Array.isArray(j.brands)){var cols={granite_storms:'#2C5A6E',redgum_revival:'#8A3B22',granite_thunder:'#8A3B22'},ids={granite_storms:'gs',redgum_revival:'rr',granite_thunder:'rr'};
    j.brands=Object.keys(j.brands).map(function(k){var b=j.brands[k],acc={};(b.platforms||[]).forEach(function(p){acc[pk(p)]=b.handle});return {id:ids[k]||k,name:b.name||k.replace(/_/g,' ').replace(/\b./g,function(c){return c.toUpperCase()}),colour:b.colour||cols[k]||'#2C5A6E',accounts:b.accounts||acc,rules:b.rules||[]}})}
  var bmap={'Granite Storms':'gs','Redgum Revival':'rr','Granite Thunder':'rr','gt':'rr'};
  ['do_this_now','approve_queue','schedule','posted','comments_inbox','ready_not_posted','plan','clips'].forEach(function(k){if(j[k]&&!Array.isArray(j[k]))j[k]=[];(j[k]||[]).forEach(function(x){if(!x)return;if(bmap[x.brand])x.brand=bmap[x.brand];if(x.preview_url&&!x.video_url)x.video_url=x.preview_url;if(x.thumb_url&&!x.cover)x.cover=x.thumb_url;if(x.platforms)x.platforms=x.platforms.map(pk)})});
  ['approve_queue','do_this_now','tips','comments_inbox','ready_not_posted','posted','schedule','ai_videos','plan','clips'].forEach(function(k){(j[k]||[]).forEach(function(x){if(!x)return;['title','caption','why','text','note_from_ryan','qc','song'].forEach(function(f){if(typeof x[f]==='string')x[f]=clean(x[f])})})});
  (j.brands||[]).forEach(function(b){if(typeof b.name==='string')b.name=clean(b.name);b.rules=(b.rules||[]).map(clean);if(b.accounts_note)b.accounts_note=clean(b.accounts_note);Object.keys(b.accounts||{}).forEach(function(k){b.accounts[k]=clean(b.accounts[k])})});
  var m=j.music||{};if(m.artist)m.artist=clean(m.artist);
  if(j.songs&&!Array.isArray(j.songs))j.songs=[];if(j.face_test&&typeof j.face_test!=='object')j.face_test=null;
  j.joined_hidden=(j.approve_queue||[]).filter(function(a){return a&&JOINED.indexOf(a.id)>=0});
  j.approve_queue=(j.approve_queue||[]).filter(function(a){return a&&JOINED.indexOf(a.id)<0});
  return j}
function pk(p){p=String(p).toLowerCase();return p.indexOf('face')>=0?'facebook':p.indexOf('insta')>=0?'instagram':p.indexOf('tik')>=0?'tiktok':p.indexOf('you')>=0?'youtube':p==='x'||p.indexOf('twitter')>=0?'x':p}

var OFF=false;
function ageTxt(ms){
  if(!isFinite(ms))return '';
  var m=Math.max(0,Math.round((Date.now()-ms)/6e4));
  if(m<1)return 'Updated just now';
  if(m<60)return 'Updated '+m+' min ago';
  var h=Math.round(m/60);
  if(h<24)return 'Updated '+h+(h===1?' hr ago':' hrs ago');
  var d=Math.round(m/1440);
  return 'Updated '+d+(d===1?' day ago':' days ago');
}
function updTxt(){
  var ut=parseUpdated(D&&D.updated_at);
  if(OFF){
    if(isFinite(ut))return 'Offline · '+ageTxt(ut).replace(/^Updated /,'list ');
    var t=S('synced',0);
    return t?'Offline · saved '+ago(t):'Offline · saved copy';
  }
  if(isFinite(ut))return ageTxt(ut);
  var t2=S('synced',0);
  return t2?'Updated '+ago(t2):'Updating…';
}
function load(cb){fetch('social_state.json?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){OFF=false;W('synced',Date.now());D=norm(plain(j));W('cache',j);render();if(S('pending',0)&&D.write_url&&!needPass())sendDecisions();if(cb)cb(true)}).catch(function(){OFF=true;if(!D){var c=S('cache',null);if(c)D=norm(plain(c))}if(cb)cb(false);if(D)render();else view.innerHTML='<div class="card"><div class="empty">Couldn\'t load data yet. Pull down to refresh.</div></div>'})}

function alertList(j){var l=[];if(Array.isArray(j))l=j;else if(j&&typeof j==='object'){if(Array.isArray(j.alerts))l=j.alerts;else{if(j.id)l.push(j);if(Array.isArray(j.history))l=l.concat(j.history)}}
  var seen={},out=[];l.forEach(function(a){if(a&&a.id!=null&&!seen[a.id]){seen[a.id]=1;out.push(a)}});
  out.sort(function(a,b){return String(b.at||'').localeCompare(String(a.at||''))});return out}
function showNotice(a){var t=clean(a.title||'Social Manager'),b=clean(a.short||a.text||'');
  W('banner',{id:a.id,title:t,short:b,at:a.at||''});drawBanner();refreshNew()}
function drawBanner(){var b=S('banner',null),el=$('banner');if(!el)return;if(!b||S('banner_off','')===b.id||cur()!=='today'){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;el.innerHTML='<div class="bn-t"><b>'+esc(b.title)+'</b><span>'+esc(b.short)+'</span></div><button class="bn-x" id="bnX" aria-label="Dismiss">✕</button>';
  $('bnX').onclick=function(){W('banner_off',b.id);drawBanner();refreshNew()}}
function checkAlerts(cb){fetch('alerts.json?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  var l=alertList(j),first=S('alerts_seen',null)===null,seen=S('alerts_seen',[]);
  var was=JSON.stringify(ALERTS);ALERTS=l.slice(0,20);W('alerts_cache',ALERTS);if(JSON.stringify(ALERTS)!==was&&D&&cur()==='today'&&!document.querySelector('#deck'))render();
  var fresh=l.filter(function(a){return seen.indexOf(String(a.id))<0&&!a.quiet});
  if(first&&fresh.length>1)fresh=fresh.slice(0,1);
  fresh.slice().reverse().forEach(showNotice);
  l.forEach(function(a){if(seen.indexOf(String(a.id))<0)seen.push(String(a.id))});W('alerts_seen',seen.slice(-200));if(cb)cb(fresh.length)}).catch(function(){if(cb)cb(0)})}

if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(function(){})}
window.addEventListener('online',function(){load();checkAlerts()});
drawBanner();$('banner').onclick=function(e){if(e.target.id!=='bnX')location.hash='approve'};
load();checkAlerts();setInterval(load,5*60*1000);setInterval(checkAlerts,15*60*1000);

(function(){var y0=null,pt=$('ptr'),go=false;
  document.addEventListener('touchstart',function(e){y0=(scrollY<=0&&$('ovl').hidden)?e.touches[0].clientY:null;go=false},{passive:true});
  document.addEventListener('touchmove',function(e){if(y0==null)return;var dy=e.touches[0].clientY-y0;go=dy>80;pt.textContent=go?'Let go to refresh':'Pull to refresh';pt.className=dy>20?'show':''},{passive:true});
  document.addEventListener('touchend',function(){if(y0==null)return;y0=null;if(go){pt.textContent='Refreshing…';load(function(ok){pt.className='';toast(ok?'Up to date':'Offline · saved copy');checkAlerts()})}else pt.className=''},{passive:true});
})();
document.addEventListener('visibilitychange',function(){if(document.hidden)commitSeen();else{load();checkAlerts()}});
window.addEventListener('pagehide',commitSeen);
})();
